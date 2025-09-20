import express from 'express';
import multer from 'multer';
import path from 'path';
import auth from '../middleware/auth';
import EnhancedEventService from '../services/EnhancedEventService';
import EventFeedback from '../models/EventFeedback';
import EventMedia from '../models/EventMedia';
import RecurringEvent from '../models/RecurringEvent';

const router = express.Router();

// Configure multer for media uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/events/');
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1E9)}${path.extname(file.originalname)}`);
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|mp4|mov|avi/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only images and videos are allowed'));
    }
  }
});

// Submit event feedback
router.post('/:eventId/feedback', auth, async (req: any, res) => {
  try {
    const feedback = await EnhancedEventService.submitFeedback(
      req.params.eventId,
      req.user._id,
      req.body
    );
    res.status(201).json(feedback);
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
});

// Get event feedback summary
router.get('/:eventId/feedback/summary', auth, async (req: any, res) => {
  try {
    const summary = await EnhancedEventService.getFeedbackSummary(req.params.eventId);
    res.json(summary);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Get event feedbacks
router.get('/:eventId/feedback', auth, async (req: any, res) => {
  try {
    const feedbacks = await EventFeedback.find({ event: req.params.eventId })
      .populate('attendee', 'name avatar')
      .sort({ createdAt: -1 });
    res.json(feedbacks);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Check in attendee
router.post('/:eventId/checkin', auth, async (req: any, res) => {
  try {
    const { attendeeId } = req.body;
    const registration = await EnhancedEventService.checkInAttendee(
      req.params.eventId,
      attendeeId || req.user._id
    );
    res.json(registration);
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
});

// Get attendance statistics
router.get('/:eventId/attendance', auth, async (req: any, res) => {
  try {
    const stats = await EnhancedEventService.getAttendanceStats(req.params.eventId);
    res.json(stats);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Upload event media
router.post('/:eventId/media', auth, upload.single('media'), async (req: any, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const mediaData = {
      type: req.file.mimetype.startsWith('image/') ? 'photo' : 'video',
      url: `/uploads/events/${req.file.filename}`,
      caption: req.body.caption,
      metadata: {
        filename: req.file.filename,
        size: req.file.size,
        mimeType: req.file.mimetype
      }
    };

    const media = await EnhancedEventService.uploadMedia(
      req.params.eventId,
      req.user._id,
      mediaData
    );

    res.status(201).json(media);
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
});

// Get event media
router.get('/:eventId/media', async (req, res) => {
  try {
    const { includeUnapproved } = req.query;
    const media = await EnhancedEventService.getEventMedia(
      req.params.eventId,
      includeUnapproved !== 'true'
    );
    res.json(media);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Approve media (admin only)
router.put('/media/:mediaId/approve', auth, async (req: any, res) => {
  try {
    if (req.user.userType !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }

    const media = await EnhancedEventService.approveMedia(req.params.mediaId, req.user._id);
    res.json(media);
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
});

// Create recurring event
router.post('/recurring', auth, async (req: any, res) => {
  try {
    const recurringEvent = await EnhancedEventService.createRecurringEvent(req.body, req.user._id);
    res.status(201).json(recurringEvent);
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
});

// Get recurring events
router.get('/recurring', auth, async (req: any, res) => {
  try {
    const recurringEvents = await RecurringEvent.find({ createdBy: req.user._id })
      .populate('generatedEvents', 'title date status')
      .sort({ createdAt: -1 });
    res.json(recurringEvents);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Send feedback reminder
router.post('/:eventId/feedback/reminder', auth, async (req: any, res) => {
  try {
    await EnhancedEventService.sendFeedbackReminder(req.params.eventId);
    res.json({ message: 'Feedback reminders sent' });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

export default router;