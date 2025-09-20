import mongoose, { Document } from 'mongoose';

export interface IRecurringEvent extends Document {
  title: string;
  description: string;
  recurrencePattern: {
    type: 'daily' | 'weekly' | 'monthly' | 'yearly';
    interval: number;
    daysOfWeek?: number[];
    dayOfMonth?: number;
    endDate?: Date;
    occurrences?: number;
  };
  eventTemplate: {
    duration: number;
    location: string;
    maxAttendees?: number;
    category: string;
  };
  createdBy: mongoose.Types.ObjectId;
  isActive: boolean;
  generatedEvents: mongoose.Types.ObjectId[];
}

const recurringEventSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  recurrencePattern: {
    type: { type: String, enum: ['daily', 'weekly', 'monthly', 'yearly'], required: true },
    interval: { type: Number, required: true, min: 1 },
    daysOfWeek: [{ type: Number, min: 0, max: 6 }],
    dayOfMonth: { type: Number, min: 1, max: 31 },
    endDate: Date,
    occurrences: { type: Number, min: 1 }
  },
  eventTemplate: {
    duration: { type: Number, required: true },
    location: { type: String, required: true },
    maxAttendees: Number,
    category: { type: String, required: true }
  },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  isActive: { type: Boolean, default: true },
  generatedEvents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Event' }]
}, { timestamps: true });

export default mongoose.model<IRecurringEvent>('RecurringEvent', recurringEventSchema);