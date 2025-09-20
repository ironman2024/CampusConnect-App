import express from 'express';
import onboardingController from '../controllers/onboardingController';
import { authenticateToken } from '../middleware/auth';

const router = express.Router();

router.get('/progress', authenticateToken, onboardingController.getProgress);
router.post('/step', authenticateToken, onboardingController.updateStep);
router.post('/start-activation', authenticateToken, onboardingController.startActivation);

export default router;