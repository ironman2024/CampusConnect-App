import mongoose, { Document, Schema } from 'mongoose';

export interface IModerationQueue extends Document {
  itemType: 'post' | 'user' | 'mentor_application' | 'comment';
  itemId: mongoose.Types.ObjectId;
  reportedBy?: mongoose.Types.ObjectId;
  reason: string;
  status: 'pending' | 'approved' | 'rejected' | 'flagged';
  moderatorId?: mongoose.Types.ObjectId;
  moderatorNotes?: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  autoFlagged: boolean;
  reviewedAt?: Date;
}

const moderationQueueSchema = new Schema<IModerationQueue>({
  itemType: { type: String, enum: ['post', 'user', 'mentor_application', 'comment'], required: true },
  itemId: { type: Schema.Types.ObjectId, required: true },
  reportedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  reason: { type: String, required: true },
  status: { type: String, enum: ['pending', 'approved', 'rejected', 'flagged'], default: 'pending' },
  moderatorId: { type: Schema.Types.ObjectId, ref: 'User' },
  moderatorNotes: String,
  priority: { type: String, enum: ['low', 'medium', 'high', 'urgent'], default: 'medium' },
  autoFlagged: { type: Boolean, default: false },
  reviewedAt: Date
}, { timestamps: true });

export default mongoose.model<IModerationQueue>('ModerationQueue', moderationQueueSchema);