import { Response } from 'express';
import { AuthRequest } from '../types/auth';
import { MLAnalysisService } from '../services/MLAnalysisService';
import { EnhancedMatchingService } from '../services/EnhancedMatchingService';
import { PredictiveAnalyticsService } from '../services/PredictiveAnalyticsService';
import UserProfile from '../models/UserProfile';

class MLController {
  async analyzeProfile(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ message: 'Authentication required' });
      }

      const [commStyle, availability, engagement] = await Promise.all([
        MLAnalysisService.analyzeCommunicationStyle(userId),
        MLAnalysisService.analyzeAvailabilityPattern(userId),
        MLAnalysisService.calculateEngagementScore(userId)
      ]);

      await UserProfile.findOneAndUpdate(
        { userId },
        {
          communicationStyle: commStyle,
          availabilityPattern: availability,
          engagementScore: engagement,
          lastAnalyzed: new Date()
        },
        { upsert: true }
      );

      res.json({
        message: 'Profile analyzed successfully',
        analysis: { commStyle, availability, engagement }
      });
    } catch (error: any) {
      res.status(500).json({ message: 'Analysis failed', error: error.message });
    }
  }

  async getPersonalizedFeed(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ message: 'Authentication required' });
      }

      const recommendations = await EnhancedMatchingService.generatePersonalizedRecommendations(userId);
      
      res.json({
        feed: {
          recommendedMentors: recommendations.mentors,
          upcomingEvents: recommendations.events,
          jobOpportunities: recommendations.jobs,
          generatedAt: new Date()
        }
      });
    } catch (error: any) {
      res.status(500).json({ message: 'Failed to generate feed', error: error.message });
    }
  }

  async getDonationProspects(req: AuthRequest, res: Response) {
    try {
      const institutionId = req.user?.institutionId;
      if (!institutionId) {
        return res.status(400).json({ message: 'Institution ID required' });
      }

      const threshold = parseFloat(req.query.threshold as string) || 0.7;
      const prospects = await PredictiveAnalyticsService.identifyDonationProspects(institutionId, threshold);

      res.json({
        prospects: prospects.slice(0, 50), // Limit results
        totalCount: prospects.length,
        threshold
      });
    } catch (error: any) {
      res.status(500).json({ message: 'Failed to get prospects', error: error.message });
    }
  }

  async predictEventAttendance(req: AuthRequest, res: Response) {
    try {
      const { eventId } = req.params;
      const threshold = parseFloat(req.query.threshold as string) || 0.5;

      const predictions = await PredictiveAnalyticsService.predictEventAttendees(eventId, threshold);

      res.json({
        predictions: predictions.slice(0, 100),
        expectedAttendees: predictions.length,
        threshold
      });
    } catch (error: any) {
      res.status(500).json({ message: 'Prediction failed', error: error.message });
    }
  }

  async getEngagementInsights(req: AuthRequest, res: Response) {
    try {
      const institutionId = req.user?.institutionId;
      if (!institutionId) {
        return res.status(400).json({ message: 'Institution ID required' });
      }

      const insights = await PredictiveAnalyticsService.generateEngagementInsights(institutionId);
      
      res.json({ insights });
    } catch (error: any) {
      res.status(500).json({ message: 'Failed to generate insights', error: error.message });
    }
  }

  async getOptimalEventTiming(req: AuthRequest, res: Response) {
    try {
      const institutionId = req.user?.institutionId;
      if (!institutionId) {
        return res.status(400).json({ message: 'Institution ID required' });
      }

      const timing = await PredictiveAnalyticsService.recommendOptimalEventTiming(institutionId);
      
      res.json({ timing });
    } catch (error: any) {
      res.status(500).json({ message: 'Failed to get timing', error: error.message });
    }
  }
}

export default new MLController();