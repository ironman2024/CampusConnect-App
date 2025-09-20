import Badge, { IBadge } from '../models/Badge';
import UserAchievement, { IUserAchievement } from '../models/UserAchievement';
import Alumni, { IAlumni } from '../models/Alumni';
import User, { IUser } from '../models/User';
import MentorshipSession from '../models/MentorshipSession';
import JobOpportunity from '../models/JobOpportunity';
import Donation from '../models/Donation';

export interface BadgeDefinition {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: 'mentorship' | 'networking' | 'career' | 'community' | 'leadership';
  criteria: {
    type: 'count' | 'threshold' | 'streak' | 'percentage';
    metric: string;
    value: number;
    timeframe?: 'daily' | 'weekly' | 'monthly' | 'yearly' | 'all-time';
  };
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  points: number;
}

export class GamificationEngineService {
  private static badges: BadgeDefinition[] = [
    {
      id: 'top_mentor',
      name: 'Top Mentor',
      description: 'Completed 50+ mentorship sessions with 4.5+ rating',
      icon: '🏆',
      category: 'mentorship',
      criteria: { type: 'count', metric: 'mentorship_sessions', value: 50 },
      rarity: 'epic',
      points: 500
    },
    {
      id: 'job_creator',
      name: 'Job Creator',
      description: 'Posted 10+ job opportunities',
      icon: '💼',
      category: 'career',
      criteria: { type: 'count', metric: 'job_posts', value: 10 },
      rarity: 'rare',
      points: 300
    },
    {
      id: 'donor_star',
      name: 'Donor Star',
      description: 'Donated $1000+ to alumni initiatives',
      icon: '⭐',
      category: 'community',
      criteria: { type: 'threshold', metric: 'total_donations', value: 1000 },
      rarity: 'legendary',
      points: 1000
    },
    {
      id: 'connector',
      name: 'Super Connector',
      description: 'Made 100+ successful connections',
      icon: '🤝',
      category: 'networking',
      criteria: { type: 'count', metric: 'successful_connections', value: 100 },
      rarity: 'epic',
      points: 400
    },
    {
      id: 'early_adopter',
      name: 'Early Adopter',
      description: 'Among first 100 users to join',
      icon: '🚀',
      category: 'community',
      criteria: { type: 'threshold', metric: 'user_rank', value: 100 },
      rarity: 'rare',
      points: 200
    }
  ];

  static async checkAndAwardBadges(userId: string): Promise<IBadge[]> {
    const user = await Alumni.findById(userId);
    if (!user) return [];

    const existingBadges = await UserAchievement.find({ user: userId }).populate('badges.badge');
    const existingBadgeIds = existingBadges.flatMap(ua => ua.badges.map(b => b.badge.toString()));

    const newBadges: IBadge[] = [];

    for (const badgeDefinition of this.badges) {
      if (existingBadgeIds.includes(badgeDefinition.id)) continue;

      const qualifies = await this.checkBadgeCriteria(userId, badgeDefinition);
      if (qualifies) {
        const badge = await this.awardBadge(userId, badgeDefinition);
        newBadges.push(badge);
      }
    }

    return newBadges;
  }

  private static async checkBadgeCriteria(userId: string, badge: BadgeDefinition): Promise<boolean> {
    const { criteria } = badge;

    switch (criteria.metric) {
      case 'mentorship_sessions':
        const sessionCount = await MentorshipSession.countDocuments({ 
          mentor: userId, 
          status: 'completed' 
        });
        return sessionCount >= criteria.value;

      case 'job_posts':
        const jobCount = await JobOpportunity.countDocuments({ postedBy: userId });
        return jobCount >= criteria.value;

      case 'total_donations':
        const donations = await Donation.aggregate([
          { $match: { donor: userId } },
          { $group: { _id: null, total: { $sum: '$amount' } } }
        ]);
        const totalDonated = donations[0]?.total || 0;
        return totalDonated >= criteria.value;

      case 'successful_connections':
        const Connection = require('../models/Connection');
        const connectionCount = await Connection.countDocuments({
          $or: [{ requester: userId }, { recipient: userId }],
          status: 'accepted'
        });
        return connectionCount >= criteria.value;

      case 'user_rank':
        const userRank = await Alumni.countDocuments({
          createdAt: { $lt: new Date() }
        });
        return userRank <= criteria.value;

      default:
        return false;
    }
  }

  private static async awardBadge(userId: string, badgeDefinition: BadgeDefinition): Promise<IBadge> {
    // Create badge if it doesn't exist
    let badge = await Badge.findOne({ badgeId: badgeDefinition.id });
    if (!badge) {
      badge = await Badge.create({
        badgeId: badgeDefinition.id,
        name: badgeDefinition.name,
        description: badgeDefinition.description,
        icon: badgeDefinition.icon,
        category: badgeDefinition.category,
        rarity: badgeDefinition.rarity,
        points: badgeDefinition.points
      });
    }

    // Award to user
    let userAchievement = await UserAchievement.findOne({ user: userId });
    if (!userAchievement) {
      userAchievement = await UserAchievement.create({
        user: userId,
        badges: [{
          badge: badge._id,
          earnedAt: new Date()
        }],
        totalPoints: badgeDefinition.points
      });
    } else {
      userAchievement.badges.push({
        badge: badge._id,
        earnedAt: new Date()
      });
      userAchievement.totalPoints += badgeDefinition.points;
      await userAchievement.save();
    }

    return badge;
  }

  static async getUserBadges(userId: string): Promise<{
    badges: IBadge[];
    totalPoints: number;
    rank: number;
  }> {
    const achievements = await UserAchievement.find({ user: userId }).populate('badges.badge');
    const badges = achievements.flatMap(a => a.badges.map(b => b.badge as unknown as IBadge));
    const totalPoints = achievements.reduce((sum, a) => sum + a.totalPoints, 0);

    // Calculate user rank based on total points from achievements
    const allUsers = await UserAchievement.find().select('totalPoints');
    const higherRankedUsers = allUsers.filter(u => u.totalPoints > totalPoints).length;
    const rank = higherRankedUsers + 1;

    return { badges, totalPoints, rank };
  }

  static async getLeaderboard(limit: number = 50): Promise<Array<{
    userId: string;
    name: string;
    points: number;
    badges: number;
    rank: number;
  }>> {
    const topAchievements = await UserAchievement.find()
      .populate({
        path: 'user',
        populate: {
          path: 'userId',
          model: 'User',
          select: 'name'
        }
      })
      .sort({ totalPoints: -1 })
      .limit(limit);

    const leaderboard = topAchievements.map((achievement, index) => {
      const alumni = achievement.user as any;
      const user = alumni.userId as any;
      return {
        userId: alumni._id.toString(),
        name: user?.name || alumni.name || 'Unknown User',
        points: achievement.totalPoints,
        badges: achievement.badges.length,
        rank: index + 1
      };
    });

    return leaderboard;
  }

  static async getBadgeProgress(userId: string): Promise<Array<{
    badge: BadgeDefinition;
    progress: number;
    completed: boolean;
  }>> {
    const existingBadges = await UserAchievement.find({ user: userId }).populate('badges.badge');
    const existingBadgeIds = existingBadges.flatMap(ua => ua.badges.map(b => b.badge.toString()));

    const progress = await Promise.all(
      this.badges.map(async (badge) => {
        const completed = existingBadgeIds.includes(badge.id);
        let progressValue = 0;

        if (!completed) {
          progressValue = await this.calculateProgress(userId, badge);
        }

        return {
          badge,
          progress: completed ? 100 : Math.min(progressValue, 99),
          completed
        };
      })
    );

    return progress;
  }

  private static async calculateProgress(userId: string, badge: BadgeDefinition): Promise<number> {
    const { criteria } = badge;
    let currentValue = 0;

    switch (criteria.metric) {
      case 'mentorship_sessions':
        currentValue = await MentorshipSession.countDocuments({ 
          mentor: userId, 
          status: 'completed' 
        });
        break;
      case 'job_posts':
        currentValue = await JobOpportunity.countDocuments({ postedBy: userId });
        break;
      case 'total_donations':
        const donations = await Donation.aggregate([
          { $match: { donor: userId } },
          { $group: { _id: null, total: { $sum: '$amount' } } }
        ]);
        currentValue = donations[0]?.total || 0;
        break;
    }

    return Math.min((currentValue / criteria.value) * 100, 99);
  }
}