import mongoose, { Document, Schema } from 'mongoose';

// Recommendation Log for tracking recommendations and feedback
export interface IRecommendationLog extends Document {
  userId: mongoose.Types.ObjectId;
  recommendedMentors: {
    mentorId: mongoose.Types.ObjectId;
    score: number;
    algorithm: string;
    rank: number;
  }[];
  algorithm: string;
  context: {
    searchQuery?: string;
    filters?: object;
    timestamp: Date;
  };
  feedback: {
    clicked: mongoose.Types.ObjectId[];
    requested: mongoose.Types.ObjectId[];
    ignored: mongoose.Types.ObjectId[];
    rated: {
      mentorId: mongoose.Types.ObjectId;
      rating: number;
      timestamp: Date;
    }[];
  };
  sessionId: string;
}

const RecommendationLogSchema = new Schema<IRecommendationLog>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  recommendedMentors: [{
    mentorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    score: { type: Number, required: true },
    algorithm: { type: String, required: true },
    rank: { type: Number, required: true }
  }],
  algorithm: { type: String, required: true },
  context: {
    searchQuery: String,
    filters: Schema.Types.Mixed,
    timestamp: { type: Date, default: Date.now }
  },
  feedback: {
    clicked: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    requested: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    ignored: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    rated: [{
      mentorId: { type: Schema.Types.ObjectId, ref: 'User' },
      rating: { type: Number, min: 1, max: 5 },
      timestamp: { type: Date, default: Date.now }
    }]
  },
  sessionId: { type: String, required: true }
}, { timestamps: true });

// User Interaction tracking for behavioral analysis
export interface IUserInteraction extends Document {
  userId: mongoose.Types.ObjectId;
  targetId: mongoose.Types.ObjectId;
  interactionType: 'view' | 'click' | 'request' | 'rate' | 'message' | 'session_complete';
  context: {
    source?: string;
    duration?: number;
    metadata?: object;
  };
  value?: number; // For ratings or other numerical feedback
}

const UserInteractionSchema = new Schema<IUserInteraction>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  targetId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  interactionType: { 
    type: String, 
    enum: ['view', 'click', 'request', 'rate', 'message', 'session_complete'],
    required: true 
  },
  context: {
    source: String,
    duration: Number,
    metadata: Schema.Types.Mixed
  },
  value: Number
}, { timestamps: true });

// Feature Store for caching computed features
export interface IFeatureStore extends Document {
  userId: mongoose.Types.ObjectId;
  userType: 'student' | 'mentor';
  features: {
    profile: {
      department_encoded: number[];
      skills_embedding: number[];
      interests_tfidf: number[];
      experience_years: number;
      role_encoded: number[];
    };
    behavioral: {
      avg_rating_given: number;
      interaction_frequency: number;
      response_time_avg: number;
      success_rate: number;
      mentorship_count: number;
    };
    contextual: {
      current_load: number;
      availability_score: number;
      recent_activity: number;
      peer_similarity: number[];
    };
  };
  lastUpdated: Date;
  version: string;
}

const FeatureStoreSchema = new Schema<IFeatureStore>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  userType: { type: String, enum: ['student', 'mentor'], required: true },
  features: {
    profile: {
      department_encoded: [Number],
      skills_embedding: [Number],
      interests_tfidf: [Number],
      experience_years: { type: Number, default: 0 },
      role_encoded: [Number]
    },
    behavioral: {
      avg_rating_given: { type: Number, default: 0 },
      interaction_frequency: { type: Number, default: 0 },
      response_time_avg: { type: Number, default: 0 },
      success_rate: { type: Number, default: 0 },
      mentorship_count: { type: Number, default: 0 }
    },
    contextual: {
      current_load: { type: Number, default: 0 },
      availability_score: { type: Number, default: 1 },
      recent_activity: { type: Number, default: 0 },
      peer_similarity: [Number]
    }
  },
  lastUpdated: { type: Date, default: Date.now },
  version: { type: String, default: '1.0' }
}, { timestamps: true });

// Model Performance Metrics
export interface IModelMetrics extends Document {
  modelVersion: string;
  algorithm: string;
  metrics: {
    precision_at_k: { [k: string]: number };
    recall_at_k: { [k: string]: number };
    ndcg_at_k: { [k: string]: number };
    diversity: number;
    coverage: number;
    novelty: number;
    conversion_rate: number;
  };
  testPeriod: {
    startDate: Date;
    endDate: Date;
  };
  sampleSize: number;
}

const ModelMetricsSchema = new Schema<IModelMetrics>({
  modelVersion: { type: String, required: true },
  algorithm: { type: String, required: true },
  metrics: {
    precision_at_k: { type: Map, of: Number },
    recall_at_k: { type: Map, of: Number },
    ndcg_at_k: { type: Map, of: Number },
    diversity: { type: Number, required: true },
    coverage: { type: Number, required: true },
    novelty: { type: Number, required: true },
    conversion_rate: { type: Number, required: true }
  },
  testPeriod: {
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true }
  },
  sampleSize: { type: Number, required: true }
}, { timestamps: true });

// Recommendation Explanation
export interface IRecommendationExplanation extends Document {
  userId: mongoose.Types.ObjectId;
  mentorId: mongoose.Types.ObjectId;
  explanations: {
    type: 'skill_match' | 'department_match' | 'goal_alignment' | 'peer_recommendation' | 'high_rating';
    reason: string;
    confidence: number;
    evidence: string[];
  }[];
  generatedAt: Date;
}

const RecommendationExplanationSchema = new Schema<IRecommendationExplanation>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  mentorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  explanations: [{
    type: { 
      type: String, 
      enum: ['skill_match', 'department_match', 'goal_alignment', 'peer_recommendation', 'high_rating'],
      required: true 
    },
    reason: { type: String, required: true },
    confidence: { type: Number, min: 0, max: 1, required: true },
    evidence: [String]
  }],
  generatedAt: { type: Date, default: Date.now }
}, { timestamps: true });

// Indexes for performance
RecommendationLogSchema.index({ userId: 1, createdAt: -1 });
RecommendationLogSchema.index({ sessionId: 1 });
UserInteractionSchema.index({ userId: 1, targetId: 1, interactionType: 1 });
UserInteractionSchema.index({ createdAt: -1 });
FeatureStoreSchema.index({ userId: 1, userType: 1 });
FeatureStoreSchema.index({ lastUpdated: -1 });
ModelMetricsSchema.index({ modelVersion: 1, algorithm: 1 });
RecommendationExplanationSchema.index({ userId: 1, mentorId: 1 });

export const RecommendationLog = mongoose.model<IRecommendationLog>('RecommendationLog', RecommendationLogSchema);
export const UserInteraction = mongoose.model<IUserInteraction>('UserInteraction', UserInteractionSchema);
export const FeatureStore = mongoose.model<IFeatureStore>('FeatureStore', FeatureStoreSchema);
export const ModelMetrics = mongoose.model<IModelMetrics>('ModelMetrics', ModelMetricsSchema);
export const RecommendationExplanation = mongoose.model<IRecommendationExplanation>('RecommendationExplanation', RecommendationExplanationSchema);