import express from 'express';
import mlController from '../controllers/mlController';
import { authenticateToken } from '../middleware/auth';

const router = express.Router();

router.post('/analyze-profile', authenticateToken, mlController.analyzeProfile);
router.get('/personalized-feed', authenticateToken, mlController.getPersonalizedFeed);
router.get('/donation-prospects', authenticateToken, mlController.getDonationProspects);
router.get('/event-predictions/:eventId', authenticateToken, mlController.predictEventAttendance);
router.get('/engagement-insights', authenticateToken, mlController.getEngagementInsights);
router.get('/optimal-timing', authenticateToken, mlController.getOptimalEventTiming);

export default router;