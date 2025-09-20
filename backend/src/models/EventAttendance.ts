import mongoose, { Document } from 'mongoose';

export interface IEventAttendance extends Document {
  event: mongoose.Types.ObjectId;
  attendee: mongoose.Types.ObjectId;
  status: 'registered' | 'attended' | 'no_show' | 'cancelled';
  registeredAt: Date;
  attendedAt?: Date;
  feedback?: {
    rating: number;
    comment: string;
  };
}

const eventAttendanceSchema = new mongoose.Schema({
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  attendee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { 
    type: String, 
    enum: ['registered', 'attended', 'no_show', 'cancelled'],
    default: 'registered'
  },
  registeredAt: { type: Date, default: Date.now },
  attendedAt: Date,
  feedback: {
    rating: { type: Number, min: 1, max: 5 },
    comment: String
  }
}, { timestamps: true });

eventAttendanceSchema.index({ event: 1, attendee: 1 }, { unique: true });
eventAttendanceSchema.index({ attendee: 1 });

export default mongoose.model<IEventAttendance>('EventAttendance', eventAttendanceSchema);