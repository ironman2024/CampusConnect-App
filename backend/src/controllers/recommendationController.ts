import { Request, Response } from 'express';
import { RecommendationService } from '../services/RecommendationService';
import { ModelMetrics } from '../models/RecommendationModels';

interface AuthRequest extends Request {
  user?: {
    id: string;
    _id: string;
    role: string;
  };
}

const recommendationService = new RecommendationService();

export class RecommendationController {
  
  /**
   * Get personalized mentor recommendations
   */
  async getRecommendations(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ message: 'User not authenticated' });
      }

      const {
        limit = 10,
        algorithm = 'hybrid',
        diversityWeight = 0.2,
        excludeRequested = true
      } = req.query;

      const options = {
        limit: parseInt(limit as string),
        algorithm: algorithm as 'hybrid' | 'content' | 'collaborative' | 'popularity',
        diversityWeight: parseFloat(diversityWeight as string),
        excludeRequested: excludeRequested === 'true'
      };

      const recommendations = await recommendationService.getRecommendations(userId, options);

      res.json({
        success: true,
        data: recommendations,
        meta: {
          count: recommendations.length,
          algorithm: options.algorithm,
          timestamp: new Date().toISOString()
        }
      });
    } catch (error: any) {
      console.error('Error getting recommendations:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get recommendations',
        error: error.message
      });
    }
  }

  /**
   * Record user feedback on recommendations
   */
  async recordFeedback(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ message: 'User not authenticated' });
      }

      const { mentorId, action, value } = req.body;

      if (!mentorId || !action) {
        return res.status(400).json({
          success: false,
          message: 'mentorId and action are required'
        });
      }

      if (!['click', 'request', 'ignore', 'rate'].includes(action)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid action. Must be one of: click, request, ignore, rate'
        });
      }

      if (action === 'rate' && (!value || value < 1 || value > 5)) {
        return res.status(400).json({
          success: false,
          message: 'Rating value must be between 1 and 5'
        });
      }

      await recommendationService.recordFeedback(userId, mentorId, action, value);

      res.json({
        success: true,
        message: 'Feedback recorded successfully'
      });
    } catch (error: any) {
      console.error('Error recording feedback:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to record feedback',
        error: error.message
      });
    }
  }

  /**
   * Get explanation for why a mentor was recommended
   */
  async getExplanation(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      const { mentorId } = req.params;

      if (!userId) {
        return res.status(401).json({ message: 'User not authenticated' });
      }

      if (!mentorId) {
        return res.status(400).json({
          success: false,
          message: 'mentorId is required'
        });
      }

      const explanations = await recommendationService.getRecommendationExplanation(userId, mentorId);

      res.json({
        success: true,
        data: {
          mentorId,
          explanations
        }
      });
    } catch (error: any) {
      console.error('Error getting explanation:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get explanation',
        error: error.message
      });
    }
  }

  /**
   * Get recommendation analytics (admin only)
   */
  async getAnalytics(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      const userRole = req.user?.role;

      if (!userId || userRole !== 'admin') {
        return res.status(403).json({ message: 'Admin access required' });
      }

      const {
        startDate,
        endDate,
        algorithm
      } = req.query;

      // Build query for metrics
      const query: any = {};
      
      if (startDate && endDate) {
        query['testPeriod.startDate'] = { $gte: new Date(startDate as string) };
        query['testPeriod.endDate'] = { $lte: new Date(endDate as string) };
      }

      if (algorithm) {
        query.algorithm = algorithm;
      }

      const metrics = await ModelMetrics.find(query)
        .sort({ createdAt: -1 })
        .limit(50);

      // Calculate aggregate metrics
      const aggregateMetrics = this.calculateAggregateMetrics(metrics);

      res.json({
        success: true,
        data: {
          metrics,
          aggregate: aggregateMetrics,
          meta: {
            count: metrics.length,
            period: { startDate, endDate },
            algorithm
          }
        }
      });
    } catch (error: any) {
      console.error('Error getting analytics:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get analytics',
        error: error.message
      });
    }
  }

  /**
   * Trigger model retraining (admin only)
   */
  async triggerRetraining(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      const userRole = req.user?.role;

      if (!userId || userRole !== 'admin') {
        return res.status(403).json({ message: 'Admin access required' });
      }

      // In a real implementation, this would trigger a background job
      // For now, we'll just return a success message
      res.json({
        success: true,
        message: 'Model retraining triggered successfully',
        jobId: `retrain_${Date.now()}`,
        estimatedTime: '30-60 minutes'
      });
    } catch (error: any) {
      console.error('Error triggering retraining:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to trigger retraining',
        error: error.message
      });
    }
  }

  /**
   * Get recommendation performance metrics
   */
  async getPerformanceMetrics(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ message: 'User not authenticated' });
      }

      // Get latest metrics for each algorithm
      const algorithms = ['hybrid', 'content', 'collaborative', 'popularity'];
      const latestMetrics = await Promise.all(
        algorithms.map(async (algorithm) => {
          const metric = await ModelMetrics.findOne({ algorithm })
            .sort({ createdAt: -1 });
          return { algorithm, ...metric?.toObject() };
        })
      );

      res.json({
        success: true,
        data: latestMetrics.filter(m => m._id), // Filter out null results
        timestamp: new Date().toISOString()
      });
    } catch (error: any) {
      console.error('Error getting performance metrics:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get performance metrics',
        error: error.message
      });
    }
  }

  /**
   * Get user's recommendation history
   */
  async getRecommendationHistory(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ message: 'User not authenticated' });
      }

      const { limit = 10, page = 1 } = req.query;
      const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

      const history = await recommendationService.getUserRecommendationHistory(
        userId,
        parseInt(limit as string),
        skip
      );

      res.json({
        success: true,
        data: history,
        meta: {
          page: parseInt(page as string),
          limit: parseInt(limit as string)
        }
      });
    } catch (error: any) {
      console.error('Error getting recommendation history:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get recommendation history',
        error: error.message
      });
    }
  }

  /**
   * Calculate aggregate metrics from individual metric records
   */
  private calculateAggregateMetrics(metrics: any[]): any {
    if (metrics.length === 0) {
      return {
        avgPrecision: 0,
        avgRecall: 0,
        avgNdcg: 0,
        avgDiversity: 0,
        avgCoverage: 0,
        avgConversionRate: 0
      };
    }

    const totals = metrics.reduce((acc, metric) => {
      acc.precision += metric.metrics.precision_at_k?.get('5') || 0;
      acc.recall += metric.metrics.recall_at_k?.get('5') || 0;
      acc.ndcg += metric.metrics.ndcg_at_k?.get('5') || 0;
      acc.diversity += metric.metrics.diversity || 0;
      acc.coverage += metric.metrics.coverage || 0;
      acc.conversionRate += metric.metrics.conversion_rate || 0;
      return acc;
    }, {
      precision: 0,
      recall: 0,
      ndcg: 0,
      diversity: 0,
      coverage: 0,
      conversionRate: 0
    });

    const count = metrics.length;
    return {
      avgPrecision: totals.precision / count,
      avgRecall: totals.recall / count,
      avgNdcg: totals.ndcg / count,
      avgDiversity: totals.diversity / count,
      avgCoverage: totals.coverage / count,
      avgConversionRate: totals.conversionRate / count,
      sampleSize: count
    };
  }
}

export default new RecommendationController();