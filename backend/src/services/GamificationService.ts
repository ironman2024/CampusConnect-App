import Leaderboard from '../models/Leaderboard';
import User from '../models/User';
import Badge from '../models/Badge';
import UserAchievement from '../models/UserAchievement';

export class GamificationService {
  static async updateLeaderboards(institutionId: string) {
    const leaderboardTypes = ['mentorship', 'engagement', 'events', 'donations', 'overall'];
    const periods = ['weekly', 'monthly', 'yearly', 'all_time'];

    for (const type of leaderboardTypes) {
      for (const period of periods) {
        await this.calculateLeaderboard(institutionId, type, period);
      }
    }
  }

  static async calculateLeaderboard(institutionId: string, type: string, period: string) {
    const dateRange = this.getDateRange(period);
    const users = await this.getUserScores(institutionId, type, dateRange);
    
    const rankings = users
      .sort((a, b) => b.score - a.score)
      .map((user, index) => ({
        userId: user.userId,
        score: user.score,
        rank: index + 1,
        badge: this.getBadgeForRank(index + 1, type),
        achievement: this.getAchievementForRank(index + 1, type, period)
      }));

    await Leaderboard.findOneAndUpdate(
      { institutionId, type, period },
      { rankings, lastUpdated: new Date() },
      { upsert: true }
    );

    // Award badges to top performers
    await this.awardTopPerformerBadges(rankings.slice(0, 3), type, period);

    return rankings;
  }

  private static async getUserScores(institutionId: string, type: string, dateRange: any) {
    const users = await User.find({ institutionId }).select('_id mentorshipStats');
    
    const scores = await Promise.all(users.map(async (user) => {
      let score = 0;
      
      switch (type) {
        case 'mentorship':
          score = await this.calculateMentorshipScore(user._id, dateRange);
          break;
        case 'engagement':
          score = await this.calculateEngagementScore(user._id, dateRange);
          break;
        case 'events':
          score = await this.calculateEventScore(user._id, dateRange);
          break;
        case 'donations':
          score = await this.calculateDonationScore(user._id, dateRange);
          break;
        case 'overall':
          score = await this.calculateOverallScore(user._id, dateRange);
          break;
      }
      
      return { userId: user._id, score };
    }));

    return scores.filter(s => s.score > 0);
  }

  private static async calculateMentorshipScore(userId: string, dateRange: any): Promise<number> {
    const MentorshipSession = require('../models/MentorshipSession').default;
    const sessions = await MentorshipSession.find({
      $or: [{ mentor: userId }, { mentee: userId }],
      scheduledDate: { $gte: dateRange.start, $lte: dateRange.end },
      status: 'completed'
    });

    let score = sessions.length * 10; // Base points per session
    
    // Bonus for high ratings
    sessions.forEach((session: any) => {
      if (session.feedback?.rating >= 4) score += 5;
      if (session.feedback?.rating === 5) score += 5;
    });

    return score;
  }

  private static async calculateEngagementScore(userId: string, dateRange: any): Promise<number> {
    const Post = require('../models/Post').default;
    const Message = require('../models/Message').default;
    
    const [posts, messages] = await Promise.all([
      Post.countDocuments({
        author: userId,
        createdAt: { $gte: dateRange.start, $lte: dateRange.end }
      }),
      Message.countDocuments({
        sender: userId,
        createdAt: { $gte: dateRange.start, $lte: dateRange.end }
      })
    ]);

    return posts * 15 + messages * 2;
  }

  private static async calculateEventScore(userId: string, dateRange: any): Promise<number> {
    const EventAttendance = require('../models/EventAttendance').default;
    const attendance = await EventAttendance.countDocuments({
      attendee: userId,
      createdAt: { $gte: dateRange.start, $lte: dateRange.end }
    });

    return attendance * 20;
  }

  private static async calculateDonationScore(userId: string, dateRange: any): Promise<number> {
    const Donation = require('../models/Donation').default;
    const donations = await Donation.find({
      donor: userId,
      date: { $gte: dateRange.start, $lte: dateRange.end }
    });

    return donations.reduce((sum: number, donation: any) => sum + donation.amount, 0);
  }

  private static async calculateOverallScore(userId: string, dateRange: any): Promise<number> {
    const [mentorship, engagement, events, donations] = await Promise.all([
      this.calculateMentorshipScore(userId, dateRange),
      this.calculateEngagementScore(userId, dateRange),
      this.calculateEventScore(userId, dateRange),
      this.calculateDonationScore(userId, dateRange)
    ]);

    return mentorship + engagement + events + (donations / 10); // Scale donations
  }

  private static getBadgeForRank(rank: number, type: string): string | undefined {
    if (rank === 1) return `${type}_champion`;
    if (rank === 2) return `${type}_expert`;
    if (rank === 3) return `${type}_achiever`;
    return undefined;
  }

  private static getAchievementForRank(rank: number, type: string, period: string): string | undefined {
    if (rank === 1) return `Top ${type} contributor - ${period}`;
    if (rank <= 3) return `Top 3 ${type} performer - ${period}`;
    if (rank <= 10) return `Top 10 ${type} member - ${period}`;
    return undefined;
  }

  private static async awardTopPerformerBadges(topUsers: any[], type: string, period: string) {
    for (const user of topUsers) {
      if (user.badge) {
        await this.awardBadge(user.userId, user.badge, user.achievement);
      }
    }
  }

  private static async awardBadge(userId: string, badgeType: string, description: string) {
    const existingBadge = await UserAchievement.findOne({
      userId,
      type: 'badge',
      title: badgeType
    });

    if (!existingBadge) {
      await UserAchievement.create({
        userId,
        type: 'badge',
        title: badgeType,
        description,
        earnedAt: new Date()
      });

      // Update user badges array
      await User.findByIdAndUpdate(userId, {
        $addToSet: { badges: badgeType }
      });
    }
  }

  private static getDateRange(period: string) {
    const end = new Date();
    const start = new Date();

    switch (period) {
      case 'weekly':
        start.setDate(end.getDate() - 7);
        break;
      case 'monthly':
        start.setMonth(end.getMonth() - 1);
        break;
      case 'yearly':
        start.setFullYear(end.getFullYear() - 1);
        break;
      case 'all_time':
        start.setFullYear(2020); // Platform start
        break;
    }

    return { start, end };
  }
}