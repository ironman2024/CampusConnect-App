import mongoose, { Document, Schema } from 'mongoose';

export interface ICareerOutcome extends Document {
  alumniId: mongoose.Types.ObjectId;
  graduationYear: number;
  firstJobTitle?: string;
  firstJobSalary?: number;
  currentJobTitle?: string;
  currentSalary?: number;
  careerProgression: {
    year: number;
    title: string;
    company: string;
    salary?: number;
  }[];
  employmentStatus: 'employed' | 'unemployed' | 'self-employed' | 'student';
  timeToFirstJob?: number; // days
}

const CareerOutcomeSchema = new Schema<ICareerOutcome>({
  alumniId: { type: Schema.Types.ObjectId, ref: 'Alumni', required: true, unique: true },
  graduationYear: { type: Number, required: true },
  firstJobTitle: String,
  firstJobSalary: Number,
  currentJobTitle: String,
  currentSalary: Number,
  careerProgression: [{
    year: Number,
    title: String,
    company: String,
    salary: Number
  }],
  employmentStatus: { 
    type: String, 
    enum: ['employed', 'unemployed', 'self-employed', 'student'],
    default: 'employed'
  },
  timeToFirstJob: Number
}, { timestamps: true });

export default mongoose.model<ICareerOutcome>('CareerOutcome', CareerOutcomeSchema);