import User from '../models/User';
import OnboardingProgress from '../models/OnboardingProgress';
import emailService from './emailService';
import PushNotificationService from './PushNotificationService';

export class OnboardingService {
  private static readonly ONBOARDING_STEPS = [
    'basic_info',
    'role_selection', 
    'skills_basic',
    'profile_photo',
    'bio_interests',
    'social_links',
    'experience_education',
    'mentorship_preferences'
  ];

  static async initializeOnboarding(userId: string, socialLogin = false) {
    const progress = new OnboardingProgress({
      userId,
      socialLoginUsed: socialLogin,
      gamificationPoints: socialLogin ? 50 : 0,
      unlockedFeatures: socialLogin ? ['quick_start'] : []
    });
    
    await progress.save();
    
    if (socialLogin) {
      await this.awardPoints(userId, 50, 'social_login_bonus');
    }
    
    return progress;
  }

  static async updateStep(userId: string, stepName: string, data: any) {
    const progress = await OnboardingProgress.findOne({ userId });
    if (!progress) throw new Error('Onboarding not initialized');

    if (!progress.completedSteps.includes(stepName)) {
      progress.completedSteps.push(stepName);
      progress.currentStep = Math.min(progress.currentStep + 1, this.ONBOARDING_STEPS.length);
      
      // Award points for step completion
      await this.awardPoints(userId, 25, `step_${stepName}`);
      
      // Update profile completeness
      progress.profileCompleteness = this.calculateCompleteness(progress.completedSteps);
      
      // Check for mentor credits unlock
      if (progress.profileCompleteness >= 60 && progress.mentorCreditsEarned === 0) {
        progress.mentorCreditsEarned = 3;
        await this.awardPoints(userId, 100, 'mentor_credits_unlocked');
        progress.unlockedFeatures.push('mentor_access');
      }
    }

    await progress.save();
    await this.updateUserProfile(userId, stepName, data);
    
    return progress;
  }

  private static calculateCompleteness(completedSteps: string[]): number {
    return Math.round((completedSteps.length / this.ONBOARDING_STEPS.length) * 100);
  }

  private static async updateUserProfile(userId: string, stepName: string, data: any) {
    const updateData: any = {};
    
    switch (stepName) {
      case 'basic_info':
        if (data.name) updateData.name = data.name;
        if (data.department) updateData.department = data.department;
        if (data.yearOfGraduation) updateData.yearOfGraduation = data.yearOfGraduation;
        break;
      case 'skills_basic':
        if (data.skills) updateData.skills = data.skills;
        break;
      case 'profile_photo':
        if (data.avatar) updateData.avatar = data.avatar;
        break;
      case 'bio_interests':
        if (data.bio) updateData.bio = data.bio;
        break;
      case 'social_links':
        if (data.linkedin) updateData.linkedin = data.linkedin;
        if (data.github) updateData.github = data.github;
        break;
    }

    if (Object.keys(updateData).length > 0) {
      await User.findByIdAndUpdate(userId, updateData);
    }
  }

  static async awardPoints(userId: string, points: number, reason: string) {
    await OnboardingProgress.findOneAndUpdate(
      { userId },
      { $inc: { gamificationPoints: points } }
    );
  }

  static async startActivationJourney(userId: string) {
    const user = await User.findById(userId);
    const progress = await OnboardingProgress.findOne({ userId });
    
    if (!user || !progress) return;

    progress.activationJourneyStarted = true;
    await progress.save();

    // Send welcome email with mentor suggestions
    await emailService.sendWelcomeEmail(user.email, user.name);
    
    // Schedule follow-up notifications
    setTimeout(() => this.sendNudgeNotification(userId), 24 * 60 * 60 * 1000); // 24 hours
  }

  private static async sendNudgeNotification(userId: string) {
    const progress = await OnboardingProgress.findOne({ userId });
    if (!progress || progress.profileCompleteness >= 80) return;

    const user = await User.findById(userId);
    if (!user) return;

    // Send push notification and email nudge
    await PushNotificationService.sendNotificationToUser(userId, {
      title: 'Complete your profile to unlock mentors!',
      body: `You're ${progress.profileCompleteness}% done. Finish to earn 3 mentor credits!`,
      data: { type: 'onboarding_nudge' }
    });
    
    await emailService.sendOnboardingNudge(user.email, user.name, progress.profileCompleteness);

    progress.lastNudgeDate = new Date();
    await progress.save();
  }

  static async getProgress(userId: string) {
    return await OnboardingProgress.findOne({ userId });
  }

  static async getMentorSuggestions(userId: string) {
    const user = await User.findById(userId);
    if (!user) return [];

    const userSkills = user.skills.map(s => s.name);
    
    return await User.find({
      role: 'alumni',
      mentorshipAvailability: true,
      'areasOfExpertise.name': { $in: userSkills }
    }).limit(3).select('name avatar areasOfExpertise mentorRating');
  }
}