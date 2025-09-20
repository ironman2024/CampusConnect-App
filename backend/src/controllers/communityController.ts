import { Response } from 'express';
import { AuthRequest } from '../types/auth';
import { ContentSeedingService } from '../services/ContentSeedingService';
import { ModerationService } from '../services/ModerationService';
import { CommunityHealthService } from '../services/CommunityHealthService';
import { GamificationService } from '../services/GamificationService';

class CommunityController {
  async scheduleContent(req: AuthRequest, res: Response) {
    try {
      const { type, title, content, scheduledDate, targetAudience } = req.body;
      const institutionId = req.user?.institutionId;
      const createdBy = req.user?.id;

      const contentSeed = await ContentSeedingService.scheduleContent({
        institutionId: institutionId!,
        type,
        title,
        content,
        scheduledDate: new Date(scheduledDate),
        targetAudience,
        createdBy: createdBy!
      });

      res.status(201).json({ message: 'Content scheduled', contentSeed });
    } catch (error: any) {
      res.status(500).json({ message: 'Failed to schedule content', error: error.message });
    }
  }

  async flagContent(req: AuthRequest, res: Response) {
    try {
      const { itemType, itemId, reason } = req.body;
      const reportedBy = req.user?.id;

      const moderationItem = await ModerationService.flagContent(itemType, itemId, reason, reportedBy);
      
      res.json({ message: 'Content flagged for review', moderationItem });
    } catch (error: any) {
      res.status(500).json({ message: 'Failed to flag content', error: error.message });
    }
  }

  async getModerationQueue(req: AuthRequest, res: Response) {
    try {
      const { status, priority } = req.query;
      const queue = await ModerationService.getModerationQueue(status as string, priority as string);
      
      res.json({ queue });
    } catch (error: any) {
      res.status(500).json({ message: 'Failed to get moderation queue', error: error.message });
    }
  }

  async reviewContent(req: AuthRequest, res: Response) {
    try {
      const { itemId } = req.params;
      const { action, notes } = req.body;
      const moderatorId = req.user?.id;

      const result = await ModerationService.reviewItem(itemId, moderatorId!, action, notes);
      
      res.json({ message: 'Content reviewed', result });
    } catch (error: any) {
      res.status(500).json({ message: 'Failed to review content', error: error.message });
    }
  }

  async getCommunityHealth(req: AuthRequest, res: Response) {
    try {
      const institutionId = req.user?.institutionId;
      const { period = 'weekly' } = req.query;

      const healthScore = await CommunityHealthService.calculateHealthScore(
        institutionId!,
        period as 'daily' | 'weekly' | 'monthly'
      );
      
      res.json({ healthScore });
    } catch (error: any) {
      res.status(500).json({ message: 'Failed to get community health', error: error.message });
    }
  }

  async getLeaderboards(req: AuthRequest, res: Response) {
    try {
      const institutionId = req.user?.institutionId;
      await GamificationService.updateLeaderboards(institutionId!);
      
      const leaderboards = await require('../models/Leaderboard').default.find({ institutionId })
        .populate('rankings.userId', 'name avatar')
        .sort({ type: 1, period: 1 });
      
      res.json({ leaderboards });
    } catch (error: any) {
      res.status(500).json({ message: 'Failed to get leaderboards', error: error.message });
    }
  }
}

export default new CommunityController();