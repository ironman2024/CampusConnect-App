import mongoose, { Document, Schema } from 'mongoose';

export interface IMentorshipMatch extends Document {
  mentor: mongoose.Types.ObjectId;
  mentee: mongoose.Types.ObjectId;
  program: mongoose.Types.ObjectId;
  status: 'pending' | 'active' | 'completed' | 'cancelled';
  matchScore: number;
  startDate: Date;
  endDate?: Date;
  sessions: {
    date: Date;
    duration: number;
    notes?: string;
    mentorFeedback?: string;
    menteeFeedback?: string;
    rating?: number;
  }[];
  overallProgress: number;
}

const MentorshipMatchSchema = new Schema<IMentorshipMatch>({
  mentor: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  mentee: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  program: { type: Schema.Types.ObjectId, ref: 'MentorshipProgram', required: true },
  status: { type: String, enum: ['pending', 'active', 'completed', 'cancelled'], default: 'pending' },
  matchScore: { type: Number, required: true },
  startDate: { type: Date, default: Date.now },
  endDate: Date,
  sessions: [{
    date: Date,
    duration: Number,
    notes: String,
    mentorFeedback: String,
    menteeFeedback: String,
    rating: { type: Number, min: 1, max: 5 }
  }],
  overallProgress: { type: Number, default: 0, min: 0, max: 100 }
}, { timestamps: true });

export default mongoose.model<IMentorshipMatch>('MentorshipMatch', MentorshipMatchSchema);