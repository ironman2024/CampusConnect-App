import User from '../models/User';
import EngagementMetrics from '../models/EngagementMetrics';
import EventAttendance from '../models/EventAttendance';
import Event from '../models/Event';
import Message from '../models/Message';
import BulkMessage from '../models/BulkMessage';
import Donation from '../models/Donation';
import Connection from '../models/Connection';

class AdminAnalyticsService {
  // Get alumni engagement overview
  async getAlumniEngagementOverview(startDate?: Date, endDate?: Date) {
    const dateFilter: any = {};
    if (startDate || endDate) {
      dateFilter.createdAt = {};
      if (startDate) dateFilter.createdAt.$gte = startDate;
      if (endDate) dateFilter.createdAt.$lte = endDate;
    }

    const totalAlumni = await User.countDocuments({ userType: 'alumni' });
    const activeAlumni = await User.countDocuments({ 
      userType: 'alumni', 
      lastLogin: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
    });

    const engagementStats = await EngagementMetrics.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: null,
          avgEngagementScore: { $avg: '$engagementScore' },
          totalLogins: { $sum: '$metrics.loginCount' },
          totalMessages: { $sum: '$metrics.messagesSent' },
          totalConnections: { $sum: '$metrics.connectionsCreated' }
        }
      }
    ]);

    return {
      totalAlumni,
      activeAlumni,
      engagementRate: (activeAlumni / totalAlumni) * 100,
      ...engagementStats[0]
    };
  }

  // Get event attendance analytics
  async getEventAttendanceAnalytics(eventId?: string) {
    const matchFilter: any = {};
    if (eventId) matchFilter.event = eventId;

    const attendanceStats = await EventAttendance.aggregate([
      { $match: matchFilter },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const eventStats = await Event.aggregate([
      {
        $lookup: {
          from: 'eventattendances',
          localField: '_id',
          foreignField: 'event',
          as: 'attendances'
        }
      },
      {
        $project: {
          title: 1,
          date: 1,
          registeredCount: { $size: '$attendances' },
          attendedCount: {
            $size: {
              $filter: {
                input: '$attendances',
                cond: { $eq: ['$$this.status', 'attended'] }
              }
            }
          }
        }
      },
      { $sort: { date: -1 } },
      { $limit: 10 }
    ]);

    return { attendanceStats, recentEvents: eventStats };
  }

  // Get communication metrics
  async getCommunicationMetrics(startDate?: Date, endDate?: Date) {
    const dateFilter: any = {};
    if (startDate || endDate) {
      dateFilter.createdAt = {};
      if (startDate) dateFilter.createdAt.$gte = startDate;
      if (endDate) dateFilter.createdAt.$lte = endDate;
    }

    const messageStats = await Message.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    const bulkMessageStats = await BulkMessage.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 },
          totalRecipients: { $sum: '$deliveryStats.totalRecipients' },
          totalDelivered: { $sum: '$deliveryStats.delivered' }
        }
      }
    ]);

    return { messageStats, bulkMessageStats };
  }

  // Get alumni database insights
  async getAlumniDatabaseInsights() {
    const graduationYearStats = await User.aggregate([
      { $match: { userType: 'alumni' } },
      {
        $group: {
          _id: '$graduationYear',
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: -1 } }
    ]);

    const industryStats = await User.aggregate([
      { $match: { userType: 'alumni', industry: { $exists: true, $ne: null } } },
      {
        $group: {
          _id: '$industry',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    const locationStats = await User.aggregate([
      { $match: { userType: 'alumni', location: { $exists: true, $ne: null } } },
      {
        $group: {
          _id: '$location',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    return { graduationYearStats, industryStats, locationStats };
  }

  // Get top engaged alumni
  async getTopEngagedAlumni(limit = 10) {
    return EngagementMetrics.aggregate([
      {
        $group: {
          _id: '$user',
          avgEngagementScore: { $avg: '$engagementScore' },
          totalLogins: { $sum: '$metrics.loginCount' },
          totalMessages: { $sum: '$metrics.messagesSent' }
        }
      },
      { $sort: { avgEngagementScore: -1 } },
      { $limit: limit },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user'
        }
      },
      { $unwind: '$user' },
      {
        $project: {
          name: '$user.name',
          email: '$user.email',
          graduationYear: '$user.graduationYear',
          industry: '$user.industry',
          avgEngagementScore: 1,
          totalLogins: 1,
          totalMessages: 1
        }
      }
    ]);
  }

  // Update engagement metrics
  async updateEngagementMetrics(userId: string, metricType: string, increment = 1) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const update: any = { $inc: {} };
    update.$inc[`metrics.${metricType}`] = increment;

    await EngagementMetrics.findOneAndUpdate(
      { user: userId, date: today },
      update,
      { upsert: true, new: true }
    );

    // Calculate engagement score
    await this.calculateEngagementScore(userId, today);
  }

  // Calculate engagement score
  private async calculateEngagementScore(userId: string, date: Date) {
    const metrics = await EngagementMetrics.findOne({ user: userId, date });
    if (!metrics) return;

    const score = 
      metrics.metrics.loginCount * 5 +
      metrics.metrics.messagesSent * 3 +
      metrics.metrics.eventsAttended * 10 +
      metrics.metrics.donationsMade * 15 +
      metrics.metrics.connectionsCreated * 8 +
      metrics.metrics.profileViews * 2 +
      metrics.metrics.forumPosts * 5;

    metrics.engagementScore = Math.min(score, 100);
    await metrics.save();
  }

  // Generate comprehensive report
  async generateComprehensiveReport(startDate?: Date, endDate?: Date) {
    const [
      engagementOverview,
      eventAnalytics,
      communicationMetrics,
      databaseInsights,
      topEngaged
    ] = await Promise.all([
      this.getAlumniEngagementOverview(startDate, endDate),
      this.getEventAttendanceAnalytics(),
      this.getCommunicationMetrics(startDate, endDate),
      this.getAlumniDatabaseInsights(),
      this.getTopEngagedAlumni()
    ]);

    return {
      engagementOverview,
      eventAnalytics,
      communicationMetrics,
      databaseInsights,
      topEngaged,
      generatedAt: new Date()
    };
  }
}

export default new AdminAnalyticsService();