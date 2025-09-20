import { Response } from 'express';
import { AuthRequest } from '../types/auth';
import { OnboardingService } from '../services/OnboardingService';

class OnboardingController {
  async getProgress(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ message: 'Authentication required' });
      }

      const progress = await OnboardingService.getProgress(userId);
      const mentorSuggestions = await OnboardingService.getMentorSuggestions(userId);

      res.json({
        progress,
        mentorSuggestions,
        nextSteps: this.getNextSteps(progress?.completedSteps || [])
      });
    } catch (error: any) {
      res.status(500).json({ message: 'Failed to get progress', error: error.message });
    }
  }

  async updateStep(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      const { stepName, data } = req.body;

      if (!userId) {
        return res.status(401).json({ message: 'Authentication required' });
      }

      const progress = await OnboardingService.updateStep(userId, stepName, data);
      
      res.json({
        message: 'Step updated successfully',
        progress,
        pointsEarned: 25,
        unlockedFeatures: progress.unlockedFeatures
      });
    } catch (error: any) {
      res.status(500).json({ message: 'Failed to update step', error: error.message });
    }
  }

  async startActivation(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ message: 'Authentication required' });
      }

      await OnboardingService.startActivationJourney(userId);
      
      res.json({ message: 'Activation journey started' });
    } catch (error: any) {
      res.status(500).json({ message: 'Failed to start activation', error: error.message });
    }
  }

  private getNextSteps(completedSteps: string[]) {
    const allSteps = ['basic_info', 'role_selection', 'skills_basic', 'profile_photo', 'bio_interests', 'social_links', 'experience_education', 'mentorship_preferences'];
    return allSteps.filter(step => !completedSteps.includes(step)).slice(0, 2);
  }
}

export default new OnboardingController();