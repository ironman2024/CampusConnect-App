import mongoose, { Document, Schema } from 'mongoose';

export interface IUserProfile extends Document {
  userId: mongoose.Types.ObjectId;
  communicationStyle: {
    formality: number; // 0-1 (casual to formal)
    responseTime: number; // avg hours
    preferredMedium: 'chat' | 'email' | 'video' | 'phone';
    verbosity: number; // 0-1 (concise to detailed)
  };
  availabilityPattern: {
    timezone: string;
    weekdayHours: number[];
    weekendHours: number[];
    preferredDays: string[];
    responseRate: number;
  };
  engagementScore: {
    communityActivity: number; // 0-100
    eventAttendance: number;
    mentorshipHistory: number;
    donationHistory: number;
    overallScore: number;
  };
  careerTrajectory: {
    currentLevel: 'entry' | 'mid' | 'senior' | 'executive';
    growthRate: number;
    industryInfluence: number;
    networkSize: number;
  };
  personalityTraits: {
    openness: number;
    conscientiousness: number;
    extraversion: number;
    agreeableness: number;
    neuroticism: number;
  };
  lastAnalyzed: Date;
}

const userProfileSchema = new Schema<IUserProfile>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  communicationStyle: {
    formality: { type: Number, default: 0.5 },
    responseTime: { type: Number, default: 24 },
    preferredMedium: { type: String, enum: ['chat', 'email', 'video', 'phone'], default: 'email' },
    verbosity: { type: Number, default: 0.5 }
  },
  availabilityPattern: {
    timezone: { type: String, default: 'UTC' },
    weekdayHours: [{ type: Number }],
    weekendHours: [{ type: Number }],
    preferredDays: [{ type: String }],
    responseRate: { type: Number, default: 0.8 }
  },
  engagementScore: {
    communityActivity: { type: Number, default: 0 },
    eventAttendance: { type: Number, default: 0 },
    mentorshipHistory: { type: Number, default: 0 },
    donationHistory: { type: Number, default: 0 },
    overallScore: { type: Number, default: 0 }
  },
  careerTrajectory: {
    currentLevel: { type: String, enum: ['entry', 'mid', 'senior', 'executive'], default: 'entry' },
    growthRate: { type: Number, default: 0 },
    industryInfluence: { type: Number, default: 0 },
    networkSize: { type: Number, default: 0 }
  },
  personalityTraits: {
    openness: { type: Number, default: 0.5 },
    conscientiousness: { type: Number, default: 0.5 },
    extraversion: { type: Number, default: 0.5 },
    agreeableness: { type: Number, default: 0.5 },
    neuroticism: { type: Number, default: 0.5 }
  },
  lastAnalyzed: { type: Date, default: Date.now }
}, { timestamps: true });

export default mongoose.model<IUserProfile>('UserProfile', userProfileSchema);