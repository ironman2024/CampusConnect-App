import mongoose, { Document, Schema } from 'mongoose';

export interface ILeaderboard extends Document {
  institutionId: mongoose.Types.ObjectId;
  type: 'mentorship' | 'engagement' | 'events' | 'donations' | 'overall';
  period: 'weekly' | 'monthly' | 'yearly' | 'all_time';
  rankings: Array<{
    userId: mongoose.Types.ObjectId;
    score: number;
    rank: number;
    badge?: string;
    achievement?: string;
  }>;
  lastUpdated: Date;
}

const leaderboardSchema = new Schema<ILeaderboard>({
  institutionId: { type: Schema.Types.ObjectId, ref: 'Institution', required: true },
  type: { type: String, enum: ['mentorship', 'engagement', 'events', 'donations', 'overall'], required: true },
  period: { type: String, enum: ['weekly', 'monthly', 'yearly', 'all_time'], required: true },
  rankings: [{
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    score: { type: Number, required: true },
    rank: { type: Number, required: true },
    badge: String,
    achievement: String
  }],
  lastUpdated: { type: Date, default: Date.now }
}, { timestamps: true });

export default mongoose.model<ILeaderboard>('Leaderboard', leaderboardSchema);