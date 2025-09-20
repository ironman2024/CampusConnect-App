import express from 'express';
import auth from '../middleware/auth';
import {
  updateEngagementScores,
  getEngagementAnalytics,
  getCareerOutcomes,
  getDonationAnalytics,
  getGeographicAnalytics,
  getProgramROI
} from '../controllers/analyticsController';

const router = express.Router();

router.post('/engagement/update', auth, updateEngagementScores);
router.get('/engagement', auth, getEngagementAnalytics);
router.get('/career-outcomes', auth, getCareerOutcomes);
router.get('/donations', auth, getDonationAnalytics);
router.get('/geographic', auth, getGeographicAnalytics);
router.get('/roi', auth, getProgramROI);

export default router;