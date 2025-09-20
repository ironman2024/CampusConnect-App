import mongoose, { Document, Schema } from 'mongoose';

export interface IOnboardingProgress extends Document {
  userId: mongoose.Types.ObjectId;
  currentStep: number;
  completedSteps: string[];
  profileCompleteness: number;
  mentorCreditsEarned: number;
  socialLoginUsed: boolean;
  activationJourneyStarted: boolean;
  lastNudgeDate?: Date;
  onboardingStartDate: Date;
  onboardingCompletedDate?: Date;
  gamificationPoints: number;
  unlockedFeatures: string[];
}

const onboardingProgressSchema = new Schema<IOnboardingProgress>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  currentStep: { type: Number, default: 1 },
  completedSteps: [{ type: String }],
  profileCompleteness: { type: Number, default: 0, min: 0, max: 100 },
  mentorCreditsEarned: { type: Number, default: 0 },
  socialLoginUsed: { type: Boolean, default: false },
  activationJourneyStarted: { type: Boolean, default: false },
  lastNudgeDate: Date,
  onboardingStartDate: { type: Date, default: Date.now },
  onboardingCompletedDate: Date,
  gamificationPoints: { type: Number, default: 0 },
  unlockedFeatures: [{ type: String }]
}, { timestamps: true });

export default mongoose.model<IOnboardingProgress>('OnboardingProgress', onboardingProgressSchema);