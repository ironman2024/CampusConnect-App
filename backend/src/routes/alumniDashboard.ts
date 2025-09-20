import express from 'express';
import auth from '../middleware/auth';
import { requireAdmin } from '../middleware/roleAuth';
import {
  getAlumniDashboardData,
  uploadAlumniCSV,
  getAllAlumniForDashboard,
  updateAlumniRecord,
  deleteAlumniRecord,
  upload,
  getAlumniNetworkingData,
  trackMentorshipOpportunities,
  getAlumniEvents,
  trackDonations,
  sendAlumniCommunication
} from '../controllers/alumniDashboardController';

const router = express.Router();

// All routes require admin authentication
router.use(auth, requireAdmin);

// Get dashboard overview data
router.get('/overview', getAlumniDashboardData);

// Get all alumni with filtering and pagination
router.get('/alumni', getAllAlumniForDashboard);

// Upload CSV file for bulk alumni import
router.post('/upload-csv', upload.single('csvFile'), uploadAlumniCSV);

// Update alumni record
router.put('/alumni/:id', updateAlumniRecord);

// Delete alumni record
router.delete('/alumni/:id', deleteAlumniRecord);

// Alumni engagement and networking
router.get('/networking', getAlumniNetworkingData);
router.get('/mentorship', trackMentorshipOpportunities);
router.get('/events', getAlumniEvents);
router.get('/donations', trackDonations);
router.post('/communication', sendAlumniCommunication);

export default router;