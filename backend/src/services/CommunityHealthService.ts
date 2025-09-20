import CommunityHealth from '../models/CommunityHealth';
import User from '../models/User';
import Post from '../models/Post';
import EventAttendance from '../models/EventAttendance';
import MentorshipSession from '../models/MentorshipSession';

export class CommunityHealthService {
  static async calculateHealthScore(institutionId: string, period: 'daily' | 'weekly' | 'monthly') {
    const dateRange = this.getDateRange(period);
    const metrics = await this.gatherMetrics(institutionId, dateRange);
    const healthScore = this.computeHealthScore(metrics);
    const trends = await this.calculateTrends(institutionId, period);

    const healthRecord = new CommunityHealth({
      institutionId,
      period,
      date: new Date(),
      metrics,
      healthScore,
      trends
    });

    await healthRecord.save();
    return healthRecord;
  }

  private static async gatherMetrics(institutionId: string, dateRange: { start: Date; end: Date }) {
    const [activeUsers, postEngagement, eventAttendance, mentorshipSessions, npsScore] = await Promise.all([
      this.getActiveUsers(institutionId, dateRange),
      this.getPostEngagement(institutionId, dateRange),
      this.getEventAttendance(institutionId, dateRange),
      this.getMentorshipSessions(institutionId, dateRange),
      this.getNPSScore(institutionId, dateRange)
    ]);

    const repeatAttendees = await this.getRepeatAttendees(institutionId, dateRange);
    const newMentorships = await this.getNewMentorships(institutionId, dateRange);
    const communityGrowth = await this.getCommunityGrowth(institutionId, dateRange);

    return {
      activeUsers,
      postEngagement,
      eventAttendance,
      mentorshipSessions,
      npsScore,
      repeatAttendees,
      newMentorships,
      communityGrowth
    };
  }

  private static async getActiveUsers(institutionId: string, dateRange: any): Promise<number> {
    return await User.countDocuments({
      institutionId,
      lastLoginAt: { $gte: dateRange.start, $lte: dateRange.end }
    });
  }

  private static async getPostEngagement(institutionId: string, dateRange: any): Promise<number> {
    const posts = await Post.find({
      institutionId,
      createdAt: { $gte: dateRange.start, $lte: dateRange.end }
    });

    const totalEngagement = posts.reduce((sum, post) => 
      sum + (post.likes?.length || 0) + (post.comments?.length || 0), 0);
    
    return posts.length > 0 ? totalEngagement / posts.length : 0;
  }

  private static async getEventAttendance(institutionId: string, dateRange: any): Promise<number> {
    return await EventAttendance.countDocuments({
      createdAt: { $gte: dateRange.start, $lte: dateRange.end }
    });
  }

  private static async getMentorshipSessions(institutionId: string, dateRange: any): Promise<number> {
    return await MentorshipSession.countDocuments({
      scheduledDate: { $gte: dateRange.start, $lte: dateRange.end },
      status: 'completed'
    });
  }

  private static async getNPSScore(institutionId: string, dateRange: any): Promise<number> {
    // Simplified NPS calculation from mentorship ratings
    const sessions = await MentorshipSession.find({
      scheduledDate: { $gte: dateRange.start, $lte: dateRange.end },
      'feedback.rating': { $exists: true }
    });

    if (sessions.length === 0) return 0;

    const ratings = sessions.map(s => (s.feedback as any)?.mentorFeedback?.rating || (s.feedback as any)?.menteeFeedback?.rating || 0);
    const avgRating = ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length;
    
    // Convert 1-5 rating to NPS-like score
    return ((avgRating - 3) / 2) * 100;
  }

  private static async getRepeatAttendees(institutionId: string, dateRange: any): Promise<number> {
    const attendees = await EventAttendance.aggregate([
      { $match: { createdAt: { $gte: dateRange.start, $lte: dateRange.end } } },
      { $group: { _id: '$attendee', count: { $sum: 1 } } },
      { $match: { count: { $gt: 1 } } }
    ]);

    return attendees.length;
  }

  private static async getNewMentorships(institutionId: string, dateRange: any): Promise<number> {
    return await MentorshipSession.countDocuments({
      createdAt: { $gte: dateRange.start, $lte: dateRange.end }
    });
  }

  private static async getCommunityGrowth(institutionId: string, dateRange: any): Promise<number> {
    return await User.countDocuments({
      institutionId,
      createdAt: { $gte: dateRange.start, $lte: dateRange.end }
    });
  }

  private static computeHealthScore(metrics: any): number {
    const weights = {
      activeUsers: 0.25,
      postEngagement: 0.20,
      eventAttendance: 0.15,
      mentorshipSessions: 0.15,
      npsScore: 0.15,
      repeatAttendees: 0.10
    };

    // Normalize metrics to 0-100 scale
    const normalizedMetrics = {
      activeUsers: Math.min(metrics.activeUsers / 10, 100),
      postEngagement: Math.min(metrics.postEngagement * 10, 100),
      eventAttendance: Math.min(metrics.eventAttendance / 5, 100),
      mentorshipSessions: Math.min(metrics.mentorshipSessions / 3, 100),
      npsScore: Math.max(0, metrics.npsScore + 50), // Convert -100 to 100 range to 0-150
      repeatAttendees: Math.min(metrics.repeatAttendees / 2, 100)
    };

    return Object.entries(weights).reduce((score, [metric, weight]) => 
      score + (normalizedMetrics[metric as keyof typeof normalizedMetrics] * weight), 0);
  }

  private static async calculateTrends(institutionId: string, period: string) {
    const previousPeriod = await CommunityHealth.findOne({
      institutionId,
      period,
      date: { $lt: new Date() }
    }).sort({ date: -1 });

    if (!previousPeriod) {
      return { engagement: 'stable', participation: 'stable', satisfaction: 'stable' };
    }

    // Compare current vs previous metrics (simplified)
    return {
      engagement: 'up', // Would calculate actual trend
      participation: 'stable',
      satisfaction: 'up'
    };
  }

  private static getDateRange(period: string) {
    const end = new Date();
    const start = new Date();

    switch (period) {
      case 'daily':
        start.setDate(end.getDate() - 1);
        break;
      case 'weekly':
        start.setDate(end.getDate() - 7);
        break;
      case 'monthly':
        start.setMonth(end.getMonth() - 1);
        break;
    }

    return { start, end };
  }
}