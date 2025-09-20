import mongoose, { Document, Schema, model } from 'mongoose';

export interface IEvent extends Document {
  title: string;
  description: string;
  organizer: mongoose.Types.ObjectId;
  date: Date;
  location: string;
  type: 'hackathon' | 'workshop' | 'seminar' | 'competition';
  capacity: number;
  status: 'upcoming' | 'ongoing' | 'completed';
  isTeamEvent: boolean;
  teamSize: number;
  requiredSkills: string[];
  registrations: Array<{
    teamName?: string;
    leader: mongoose.Types.ObjectId;
    members: mongoose.Types.ObjectId[];
    memberData?: Array<{ name: string; email: string; }>;
    memberEmails?: string[];
    registeredAt: Date;
    attendanceStatus?: 'registered' | 'attended' | 'no_show';
    checkInTime?: Date;
  }>;
  feedbackEnabled: boolean;
  mediaEnabled: boolean;
  recurringEventId?: mongoose.Types.ObjectId;
}

const eventSchema = new Schema<IEvent>({
  title: { type: String, required: true },
  description: { type: String, required: true },
  organizer: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: Date, required: true },
  location: { type: String, required: true },
  type: {
    type: String,
    enum: ['hackathon', 'workshop', 'seminar', 'competition'],
    required: true
  },
  capacity: { type: Number, required: true },
  status: {
    type: String,
    enum: ['upcoming', 'ongoing', 'completed'],
    default: 'upcoming'
  },
  isTeamEvent: { type: Boolean, default: false },
  teamSize: { type: Number, default: 1 },
  requiredSkills: [String],
  registrations: [{
    teamName: String,
    leader: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    members: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    memberData: [{ name: String, email: String }],
    memberEmails: [String],
    registeredAt: { type: Date, default: Date.now },
    attendanceStatus: { type: String, enum: ['registered', 'attended', 'no_show'], default: 'registered' },
    checkInTime: Date
  }],
  feedbackEnabled: { type: Boolean, default: true },
  mediaEnabled: { type: Boolean, default: true },
  recurringEventId: { type: Schema.Types.ObjectId, ref: 'RecurringEvent' }
}, { timestamps: true });

export default model<IEvent>('Event', eventSchema);