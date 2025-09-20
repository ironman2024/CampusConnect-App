import express from 'express';
import auth from '../middleware/auth';
import AdminAnalyticsService from '../services/AdminAnalyticsService';
import User from '../models/User';
import Event from '../models/Event';
import EventAttendance from '../models/EventAttendance';

const router = express.Router();

// Middleware to check admin access
const adminAuth = (req: any, res: any, next: any) => {
  if (req.user.userType !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  next();
};

// Get dashboard overview
router.get('/dashboard', auth, adminAuth, async (req: any, res) => {
  try {
    const { startDate, endDate } = req.query;
    const report = await AdminAnalyticsService.generateComprehensiveReport(
      startDate ? new Date(startDate as string) : undefined,
      endDate ? new Date(endDate as string) : undefined
    );
    res.json(report);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Get alumni engagement analytics
router.get('/analytics/engagement', auth, adminAuth, async (req: any, res) => {
  try {
    const { startDate, endDate } = req.query;
    const analytics = await AdminAnalyticsService.getAlumniEngagementOverview(
      startDate ? new Date(startDate as string) : undefined,
      endDate ? new Date(endDate as string) : undefined
    );
    res.json(analytics);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Get event attendance analytics
router.get('/analytics/events', auth, adminAuth, async (req: any, res) => {
  try {
    const { eventId } = req.query;
    const analytics = await AdminAnalyticsService.getEventAttendanceAnalytics(eventId as string);
    res.json(analytics);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Get communication metrics
router.get('/analytics/communication', auth, adminAuth, async (req: any, res) => {
  try {
    const { startDate, endDate } = req.query;
    const metrics = await AdminAnalyticsService.getCommunicationMetrics(
      startDate ? new Date(startDate as string) : undefined,
      endDate ? new Date(endDate as string) : undefined
    );
    res.json(metrics);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Get alumni database insights
router.get('/analytics/database', auth, adminAuth, async (req: any, res) => {
  try {
    const insights = await AdminAnalyticsService.getAlumniDatabaseInsights();
    res.json(insights);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Get top engaged alumni
router.get('/analytics/top-engaged', auth, adminAuth, async (req: any, res) => {
  try {
    const { limit = 10 } = req.query;
    const topEngaged = await AdminAnalyticsService.getTopEngagedAlumni(parseInt(limit as string));
    res.json(topEngaged);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Alumni database management
router.get('/alumni', auth, adminAuth, async (req: any, res) => {
  try {
    const { page = 1, limit = 20, search, graduationYear, industry } = req.query;
    const query: any = { userType: 'alumni' };
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }
    if (graduationYear) query.graduationYear = graduationYear;
    if (industry) query.industry = industry;

    const alumni = await User.find(query)
      .select('name email graduationYear industry location lastLogin createdAt')
      .sort({ createdAt: -1 })
      .skip((parseInt(page as string) - 1) * parseInt(limit as string))
      .limit(parseInt(limit as string));

    const total = await User.countDocuments(query);

    res.json({ alumni, total, page: parseInt(page as string), limit: parseInt(limit as string) });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Update alumni profile
router.put('/alumni/:alumniId', auth, adminAuth, async (req: any, res) => {
  try {
    const alumni = await User.findByIdAndUpdate(
      req.params.alumniId,
      req.body,
      { new: true, runValidators: true }
    );
    res.json(alumni);
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
});

// Mark event attendance
router.post('/events/:eventId/attendance', auth, adminAuth, async (req: any, res) => {
  try {
    const { attendeeId, status } = req.body;
    
    const attendance = await EventAttendance.findOneAndUpdate(
      { event: req.params.eventId, attendee: attendeeId },
      { 
        status,
        attendedAt: status === 'attended' ? new Date() : undefined
      },
      { new: true, upsert: true }
    );

    // Update engagement metrics
    if (status === 'attended') {
      await AdminAnalyticsService.updateEngagementMetrics(attendeeId, 'eventsAttended');
    }

    res.json(attendance);
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
});

export default router;