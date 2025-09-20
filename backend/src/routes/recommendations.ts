import express from 'express';
import recommendationController from '../controllers/recommendationController';
import { authenticateToken } from '../middleware/auth';
import { requireRole } from '../middleware/roleAuth';

const router = express.Router();

// Apply authentication middleware to all routes
router.use(authenticateToken);

/**
 * @route GET /api/recommendations/mentors
 * @desc Get personalized mentor recommendations
 * @access Private (Students, Faculty)
 * @query {number} limit - Number of recommendations to return (default: 10)
 * @query {string} algorithm - Algorithm to use: hybrid, content, collaborative, popularity (default: hybrid)
 * @query {number} diversityWeight - Weight for diversity in recommendations (0-1, default: 0.2)
 * @query {boolean} excludeRequested - Exclude already requested mentors (default: true)
 */
router.get('/mentors', recommendationController.getRecommendations);

/**
 * @route POST /api/recommendations/feedback
 * @desc Record user feedback on recommendations
 * @access Private (Students, Faculty)
 * @body {string} mentorId - ID of the mentor
 * @body {string} action - Action taken: click, request, ignore, rate
 * @body {number} value - Rating value (1-5, required for 'rate' action)
 */
router.post('/feedback', recommendationController.recordFeedback);

/**
 * @route GET /api/recommendations/explain/:mentorId
 * @desc Get explanation for why a mentor was recommended
 * @access Private (Students, Faculty)
 * @param {string} mentorId - ID of the mentor
 */
router.get('/explain/:mentorId', recommendationController.getExplanation);

/**
 * @route GET /api/recommendations/history
 * @desc Get user's recommendation history
 * @access Private (Students, Faculty)
 * @query {number} limit - Number of records to return (default: 10)
 * @query {number} page - Page number for pagination (default: 1)
 */
router.get('/history', recommendationController.getRecommendationHistory);

/**
 * @route GET /api/recommendations/performance
 * @desc Get recommendation system performance metrics
 * @access Private (All authenticated users)
 */
router.get('/performance', recommendationController.getPerformanceMetrics);

/**
 * @route GET /api/recommendations/analytics
 * @desc Get detailed recommendation analytics
 * @access Private (Admin only)
 * @query {string} startDate - Start date for analytics period
 * @query {string} endDate - End date for analytics period
 * @query {string} algorithm - Filter by algorithm
 */
router.get('/analytics', requireRole(['admin']), recommendationController.getAnalytics);

/**
 * @route POST /api/recommendations/retrain
 * @desc Trigger model retraining
 * @access Private (Admin only)
 */
router.post('/retrain', requireRole(['admin']), recommendationController.triggerRetraining);

export default router;