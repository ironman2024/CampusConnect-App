import mongoose, { Document, Schema } from 'mongoose';

export interface IContentSeed extends Document {
  institutionId: mongoose.Types.ObjectId;
  type: 'announcement' | 'discussion' | 'poll' | 'event_reminder';
  title: string;
  content: string;
  scheduledDate: Date;
  status: 'scheduled' | 'published' | 'cancelled';
  targetAudience: string[];
  createdBy: mongoose.Types.ObjectId;
  publishedAt?: Date;
  engagement: {
    views: number;
    likes: number;
    comments: number;
    shares: number;
  };
}

const contentSeedSchema = new Schema<IContentSeed>({
  institutionId: { type: Schema.Types.ObjectId, ref: 'Institution', required: true },
  type: { type: String, enum: ['announcement', 'discussion', 'poll', 'event_reminder'], required: true },
  title: { type: String, required: true },
  content: { type: String, required: true },
  scheduledDate: { type: Date, required: true },
  status: { type: String, enum: ['scheduled', 'published', 'cancelled'], default: 'scheduled' },
  targetAudience: [{ type: String }],
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  publishedAt: Date,
  engagement: {
    views: { type: Number, default: 0 },
    likes: { type: Number, default: 0 },
    comments: { type: Number, default: 0 },
    shares: { type: Number, default: 0 }
  }
}, { timestamps: true });

export default mongoose.model<IContentSeed>('ContentSeed', contentSeedSchema);