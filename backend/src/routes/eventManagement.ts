import express from 'express';
import auth from '../middleware/auth';
import {
  createAlumniEvent,
  getAlumniEvents,
  registerForEvent,
  markAttendance,
  getEventAnalytics,
  getUpcomingEvents,
  sendEventReminders
} from '../controllers/eventManagementController';

const router = express.Router();

// Get upcoming events for dashboard
router.get('/upcoming', auth, getUpcomingEvents);

// Get all alumni events
router.get('/', auth, getAlumniEvents);

// Create alumni event
router.post('/', auth, createAlumniEvent);

// Register for event
router.post('/:eventId/register', auth, registerForEvent);

// Mark attendance
router.put('/:eventId/attendance/:attendeeId', auth, markAttendance);

// Get event analytics
router.get('/:eventId/analytics', auth, getEventAnalytics);

// Send event reminders
router.post('/:eventId/reminders', auth, sendEventReminders);

export default router;