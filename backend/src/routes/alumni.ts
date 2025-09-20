import express from 'express';
import auth from '../middleware/auth';
import {
  getAlumniDirectory,
  getAlumniEvents,
  getAlumniStats,
  getFeaturedAlumni,
  getTopHiringCompanies,
  registerForEvent,
  unregisterFromEvent,
  getEventAttendees,
  createAlumniEvent
} from '../controllers/alumniController';

const router = express.Router();

router.get('/directory', auth, getAlumniDirectory);
router.get('/featured', auth, getFeaturedAlumni);
router.get('/companies/top', auth, getTopHiringCompanies);
router.get('/events', auth, getAlumniEvents);
router.post('/events', auth, createAlumniEvent);
router.get('/stats', auth, getAlumniStats);
router.post('/events/:eventId/register', auth, registerForEvent);
router.delete('/events/:eventId/register', auth, unregisterFromEvent);
router.get('/events/:eventId/attendees', auth, getEventAttendees);

export default router;