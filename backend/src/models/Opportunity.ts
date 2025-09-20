import mongoose, { Document } from 'mongoose';

export interface IOpportunity extends Document {
  title: string;
  description: string;
  type: 'internship' | 'job' | 'project' | 'research' | 'full-time';
  author: mongoose.Types.ObjectId;
  requirements?: string[];
  skillsRequired?: string[];
  location?: string;
  deadline?: Date;
  isActive: boolean;
  referralAvailable: boolean;
  contactInfo?: string;
  pitchCount?: number;
}

const opportunitySchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  type: {
    type: String,
    enum: ['internship', 'job', 'project', 'research', 'full-time'],
    required: true
  },
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  requirements: [String],
  skillsRequired: [String],
  location: String,
  deadline: Date,
  isActive: { type: Boolean, default: true },
  referralAvailable: { type: Boolean, default: true },
  contactInfo: String,
  pitchCount: { type: Number, default: 0 }
}, { timestamps: true });

export default mongoose.model<IOpportunity>('Opportunity', opportunitySchema);