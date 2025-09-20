import mongoose, { Document } from 'mongoose';

export interface IEventMedia extends Document {
  event: mongoose.Types.ObjectId;
  uploader: mongoose.Types.ObjectId;
  type: 'photo' | 'video';
  url: string;
  caption?: string;
  isApproved: boolean;
  approvedBy?: mongoose.Types.ObjectId;
  metadata: {
    filename: string;
    size: number;
    mimeType: string;
  };
}

const eventMediaSchema = new mongoose.Schema({
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  uploader: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['photo', 'video'], required: true },
  url: { type: String, required: true },
  caption: String,
  isApproved: { type: Boolean, default: false },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  metadata: {
    filename: { type: String, required: true },
    size: { type: Number, required: true },
    mimeType: { type: String, required: true }
  }
}, { timestamps: true });

eventMediaSchema.index({ event: 1, isApproved: 1 });

export default mongoose.model<IEventMedia>('EventMedia', eventMediaSchema);