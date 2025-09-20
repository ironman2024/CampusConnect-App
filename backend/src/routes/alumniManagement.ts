import express from 'express';
import auth from '../middleware/auth';
import {
  getAllAlumni,
  getAlumniStats,
  updateAlumniData,
  sendCommunication,
  trackEngagement,
  getEngagementReport,
  importAlumniData,
  getAlumniByGraduationYear
} from '../controllers/alumniManagementController';

const router = express.Router();

// Get all alumni with filtering
router.get('/', auth, getAllAlumni);

// Get alumni statistics
router.get('/stats', auth, getAlumniStats);

// Get alumni by graduation year
router.get('/graduation-year/:year', auth, getAlumniByGraduationYear);

// Get engagement report
router.get('/engagement-report', auth, getEngagementReport);

// Update alumni data
router.put('/:alumniId', auth, updateAlumniData);

// Send communication to alumni
router.post('/communication', auth, sendCommunication);

// Track alumni engagement
router.post('/track-engagement', auth, trackEngagement);

// Import alumni data
router.post('/import', auth, importAlumniData);

export default router;