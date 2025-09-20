import mongoose, { Document, Schema } from 'mongoose';

export interface IMentorshipProgram extends Document {
  name: string;
  description: string;
  duration: number; // weeks
  maxMentees: number;
  skills: string[];
  isActive: boolean;
  enrolledMentees: mongoose.Types.ObjectId[];
  mentor: mongoose.Types.ObjectId;
}

const MentorshipProgramSchema = new Schema<IMentorshipProgram>({
  name: { type: String, required: true },
  description: { type: String, required: true },
  duration: { type: Number, required: true },
  maxMentees: { type: Number, default: 5 },
  skills: [String],
  isActive: { type: Boolean, default: true },
  enrolledMentees: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  mentor: { type: Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

export default mongoose.model<IMentorshipProgram>('MentorshipProgram', MentorshipProgramSchema);