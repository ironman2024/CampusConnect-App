import mongoose, { Document } from 'mongoose';

export interface INetworkingRecommendation extends Document {
  user: mongoose.Types.ObjectId;
  recommendedUser: mongoose.Types.ObjectId;
  score: number;
  reasons: string[];
  type: 'alumni_connection' | 'industry_match' | 'location_match' | 'interest_match';
  status: 'pending' | 'accepted' | 'declined' | 'ignored';
  metadata: {
    commonIndustries?: string[];
    commonInterests?: string[];
    locationDistance?: number;
    mutualConnections?: number;
  };
}

const networkingRecommendationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  recommendedUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  score: { type: Number, required: true, min: 0, max: 100 },
  reasons: [{ type: String, required: true }],
  type: { 
    type: String, 
    enum: ['alumni_connection', 'industry_match', 'location_match', 'interest_match'],
    required: true 
  },
  status: { 
    type: String, 
    enum: ['pending', 'accepted', 'declined', 'ignored'],
    default: 'pending'
  },
  metadata: {
    commonIndustries: [String],
    commonInterests: [String],
    locationDistance: Number,
    mutualConnections: Number
  }
}, { timestamps: true });

networkingRecommendationSchema.index({ user: 1, status: 1 });
networkingRecommendationSchema.index({ score: -1 });

export default mongoose.model<INetworkingRecommendation>('NetworkingRecommendation', networkingRecommendationSchema);