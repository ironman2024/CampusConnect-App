import mongoose, { Document } from 'mongoose';

export interface IAlumniChannel extends Document {
  name: string;
  description: string;
  type: 'graduation_year' | 'department' | 'industry' | 'location' | 'interest' | 'custom';
  criteria: {
    graduationYear?: number;
    department?: string;
    industry?: string;
    location?: string;
    interests?: string[];
    customFilter?: any;
  };
  members: mongoose.Types.ObjectId[];
  admins: mongoose.Types.ObjectId[];
  isActive: boolean;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
}

const alumniChannelSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, required: true },
  type: { 
    type: String, 
    enum: ['graduation_year', 'department', 'industry', 'location', 'interest', 'custom'],
    required: true 
  },
  criteria: {
    graduationYear: Number,
    department: String,
    industry: String,
    location: String,
    interests: [String],
    customFilter: mongoose.Schema.Types.Mixed
  },
  members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  admins: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  isActive: { type: Boolean, default: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

export default mongoose.model<IAlumniChannel>('AlumniChannel', alumniChannelSchema);