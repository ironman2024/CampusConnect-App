import mongoose, { Document, Schema } from 'mongoose';

export interface IJobOpportunity extends Document {
  title: string;
  company: string;
  location: string;
  type: 'full-time' | 'part-time' | 'contract' | 'internship';
  description: string;
  requirements: string[];
  postedBy: mongoose.Types.ObjectId;
  industry: string;
  salaryRange?: string;
  applicationUrl?: string;
  isActive: boolean;
  expiresAt: Date;
}

const JobOpportunitySchema = new Schema<IJobOpportunity>({
  title: { type: String, required: true },
  company: { type: String, required: true },
  location: { type: String, required: true },
  type: { type: String, enum: ['full-time', 'part-time', 'contract', 'internship'], required: true },
  description: { type: String, required: true },
  requirements: [String],
  postedBy: { type: Schema.Types.ObjectId, ref: 'Alumni', required: true },
  industry: { type: String, required: true },
  salaryRange: String,
  applicationUrl: String,
  isActive: { type: Boolean, default: true },
  expiresAt: { type: Date, required: true }
}, { timestamps: true });

export default mongoose.model<IJobOpportunity>('JobOpportunity', JobOpportunitySchema);