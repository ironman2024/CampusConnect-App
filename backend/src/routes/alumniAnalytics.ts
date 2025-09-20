import express from 'express';
import { AlumniAnalyticsService } from '../services/AlumniAnalyticsService';
import { GamificationEngineService } from '../services/GamificationEngineService';
import auth from '../middleware/auth';

const router = express.Router();

// Get alumni map data with filters
router.get('/map', auth, async (req: any, res) => {
  try {
    const filters = {
      industry: req.query.industry as string,
      company: req.query.company as string,
      skills: req.query.skills ? (req.query.skills as string).split(',') : undefined,
      hiringOnly: req.query.hiringOnly === 'true'
    };

    const mapData = await AlumniAnalyticsService.getAlumniMapData(filters);
    res.json({ success: true, data: mapData });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as any).message });
  }
});

// Get industry distribution
router.get('/industries', auth, async (req: any, res) => {
  try {
    const distribution = await AlumniAnalyticsService.getIndustryDistribution();
    res.json({ success: true, data: distribution });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as any).message });
  }
});

// Get skill trends
router.get('/skills/trends', auth, async (req: any, res) => {
  try {
    const trends = await AlumniAnalyticsService.getSkillTrends();
    res.json({ success: true, data: trends });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as any).message });
  }
});

// Get predictive insights
router.get('/insights', auth, async (req: any, res) => {
  try {
    const insights = await AlumniAnalyticsService.generatePredictiveInsights();
    res.json({ success: true, data: insights });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as any).message });
  }
});

// Get company distribution
router.get('/companies', auth, async (req: any, res) => {
  try {
    const companies = await AlumniAnalyticsService.getCompanyDistribution();
    res.json({ success: true, data: companies });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as any).message });
  }
});

// Gamification endpoints
router.get('/badges/check', auth, async (req: any, res) => {
  try {
    const newBadges = await GamificationEngineService.checkAndAwardBadges(req.user.id);
    res.json({ success: true, data: newBadges });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as any).message });
  }
});

router.get('/badges/user', auth, async (req: any, res) => {
  try {
    const userBadges = await GamificationEngineService.getUserBadges(req.user.id);
    res.json({ success: true, data: userBadges });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as any).message });
  }
});

router.get('/leaderboard', auth, async (req: any, res) => {
  try {
    const limit = parseInt(req.query.limit as string) || 50;
    const leaderboard = await GamificationEngineService.getLeaderboard(limit);
    res.json({ success: true, data: leaderboard });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as any).message });
  }
});

router.get('/badges/progress', auth, async (req: any, res) => {
  try {
    const progress = await GamificationEngineService.getBadgeProgress(req.user.id);
    res.json({ success: true, data: progress });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as any).message });
  }
});

export default router;