import mongoose, { Document } from 'mongoose';

export interface IAlumniEvent extends Document {
  title: string;
  description: string;
  eventType: 'networking' | 'workshop' | 'reunion' | 'career' | 'social';
  date: Date;
  location: string;
  isVirtual: boolean;
  maxAttendees?: number;
  registeredAttendees: mongoose.Schema.Types.ObjectId[];
  registrations: Array<{
    userId: mongoose.Schema.Types.ObjectId;
    name: string;
    mobile: string;
    registrationDate: Date;
  }>;
  organizer: mongoose.Schema.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const alumniEventSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  eventType: { 
    type: String, 
    enum: ['networking', 'workshop', 'reunion', 'career', 'social'],
    required: true 
  },
  date: { type: Date, required: true },
  location: { type: String, required: true },
  isVirtual: { type: Boolean, default: false },
  maxAttendees: { type: Number },
  registeredAttendees: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  registrations: [{
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true },
    mobile: { type: String, required: true },
    registrationDate: { type: Date, default: Date.now }
  }],
  organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

export default mongoose.model<IAlumniEvent>('AlumniEvent', alumniEventSchema);