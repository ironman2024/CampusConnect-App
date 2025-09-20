import mongoose, { Document } from 'mongoose';

export interface IEventFeedback extends Document {
  event: mongoose.Types.ObjectId;
  attendee: mongoose.Types.ObjectId;
  rating: number;
  feedback: string;
  categories: {
    content: number;
    organization: number;
    venue: number;
    networking: number;
  };
  wouldRecommend: boolean;
  suggestions: string;
}

const eventFeedbackSchema = new mongoose.Schema({
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  attendee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  feedback: { type: String, required: true },
  categories: {
    content: { type: Number, min: 1, max: 5 },
    organization: { type: Number, min: 1, max: 5 },
    venue: { type: Number, min: 1, max: 5 },
    networking: { type: Number, min: 1, max: 5 }
  },
  wouldRecommend: { type: Boolean, required: true },
  suggestions: String
}, { timestamps: true });

eventFeedbackSchema.index({ event: 1, attendee: 1 }, { unique: true });

export default mongoose.model<IEventFeedback>('EventFeedback', eventFeedbackSchema);