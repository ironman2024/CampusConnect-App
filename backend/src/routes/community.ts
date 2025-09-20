import express from 'express';
import communityController from '../controllers/communityController';
import { authenticateToken } from '../middleware/auth';

const router = express.Router();

// Content seeding
router.post('/schedule-content', authenticateToken, communityController.scheduleContent);

// Moderation
router.post('/flag-content', authenticateToken, communityController.flagContent);
router.get('/moderation-queue', authenticateToken, communityController.getModerationQueue);
router.post('/review/:itemId', authenticateToken, communityController.reviewContent);

// Community health
router.get('/health', authenticateToken, communityController.getCommunityHealth);

// Gamification
router.get('/leaderboards', authenticateToken, communityController.getLeaderboards);

export default router;