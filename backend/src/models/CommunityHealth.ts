import mongoose, { Document, Schema } from 'mongoose';

export interface ICommunityHealth extends Document {
  institutionId: mongoose.Types.ObjectId;
  period: 'daily' | 'weekly' | 'monthly';
  date: Date;
  metrics: {
    activeUsers: number;
    postEngagement: number;
    eventAttendance: number;
    mentorshipSessions: number;
    npsScore: number;
    repeatAttendees: number;
    newMentorships: number;
    communityGrowth: number;
  };
  healthScore: number;
  trends: {
    engagement: 'up' | 'down' | 'stable';
    participation: 'up' | 'down' | 'stable';
    satisfaction: 'up' | 'down' | 'stable';
  };
}

const communityHealthSchema = new Schema<ICommunityHealth>({
  institutionId: { type: Schema.Types.ObjectId, ref: 'Institution', required: true },
  period: { type: String, enum: ['daily', 'weekly', 'monthly'], required: true },
  date: { type: Date, required: true },
  metrics: {
    activeUsers: { type: Number, default: 0 },
    postEngagement: { type: Number, default: 0 },
    eventAttendance: { type: Number, default: 0 },
    mentorshipSessions: { type: Number, default: 0 },
    npsScore: { type: Number, default: 0 },
    repeatAttendees: { type: Number, default: 0 },
    newMentorships: { type: Number, default: 0 },
    communityGrowth: { type: Number, default: 0 }
  },
  healthScore: { type: Number, default: 0 },
  trends: {
    engagement: { type: String, enum: ['up', 'down', 'stable'], default: 'stable' },
    participation: { type: String, enum: ['up', 'down', 'stable'], default: 'stable' },
    satisfaction: { type: String, enum: ['up', 'down', 'stable'], default: 'stable' }
  }
}, { timestamps: true });

export default mongoose.model<ICommunityHealth>('CommunityHealth', communityHealthSchema);