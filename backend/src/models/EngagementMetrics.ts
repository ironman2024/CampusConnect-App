import mongoose, { Document } from 'mongoose';

export interface IEngagementMetrics extends Document {
  user: mongoose.Types.ObjectId;
  date: Date;
  metrics: {
    loginCount: number;
    messagesSent: number;
    eventsAttended: number;
    donationsMade: number;
    connectionsCreated: number;
    profileViews: number;
    forumPosts: number;
  };
  engagementScore: number;
}

const engagementMetricsSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: Date, required: true },
  metrics: {
    loginCount: { type: Number, default: 0 },
    messagesSent: { type: Number, default: 0 },
    eventsAttended: { type: Number, default: 0 },
    donationsMade: { type: Number, default: 0 },
    connectionsCreated: { type: Number, default: 0 },
    profileViews: { type: Number, default: 0 },
    forumPosts: { type: Number, default: 0 }
  },
  engagementScore: { type: Number, default: 0 }
}, { timestamps: true });

engagementMetricsSchema.index({ user: 1, date: 1 }, { unique: true });
engagementMetricsSchema.index({ date: 1 });

export default mongoose.model<IEngagementMetrics>('EngagementMetrics', engagementMetricsSchema);