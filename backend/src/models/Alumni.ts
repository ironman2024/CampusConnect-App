import mongoose, { Document, Schema } from 'mongoose';

export interface IAlumni extends Document {
  userId: mongoose.Types.ObjectId;
  name?: string;
  gamificationPoints?: number;
  graduationYear: number;
  degree: string;
  department: string;
  currentCompany?: string;
  currentPosition?: string;
  industry?: string;
  location?: string;
  linkedinProfile?: string;
  achievements: string[];
  mentorshipAvailable: boolean;
  donationHistory: {
    amount: number;
    date: Date;
    purpose: string;
  }[];
  eventAttendance: {
    eventId: mongoose.Types.ObjectId;
    attended: boolean;
    feedback?: string;
  }[];
  careerMilestones: {
    title: string;
    company: string;
    date: Date;
    description?: string;
  }[];
  professionalAchievements: {
    title: string;
    description: string;
    date: Date;
    category: string;
    url?: string;
    isHighlighted: boolean;
  }[];
  industryGroups: mongoose.Types.ObjectId[];
  isActive: boolean;
  lastUpdated: Date;
  // Enhanced search fields
  skills: string[];
  workExperience: number;
  salaryRange?: string;
  // Privacy settings
  profileVisibility: 'public' | 'alumni-only' | 'private';
  contactVisibility: {
    email: boolean;
    phone: boolean;
    linkedin: boolean;
    address: boolean;
  };
  // Verification
  isVerified: boolean;
  verificationDate?: Date;
  verificationDocuments: {
    type: 'degree' | 'employment' | 'id';
    url: string;
    status: 'pending' | 'approved' | 'rejected';
    uploadDate: Date;
  }[];
  // Additional contact info
  phone?: string;
  address?: {
    street: string;
    city: string;
    state: string;
    country: string;
    zipCode: string;
  };
}

const AlumniSchema = new Schema<IAlumni>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  name: String,
  gamificationPoints: { type: Number, default: 0 },
  graduationYear: { type: Number, required: true },
  degree: { type: String, required: true },
  department: { type: String, required: true },
  currentCompany: String,
  currentPosition: String,
  industry: String,
  location: String,
  linkedinProfile: String,
  achievements: [String],
  mentorshipAvailable: { type: Boolean, default: false },
  donationHistory: [{
    amount: Number,
    date: Date,
    purpose: String
  }],
  eventAttendance: [{
    eventId: { type: Schema.Types.ObjectId, ref: 'Event' },
    attended: Boolean,
    feedback: String
  }],
  careerMilestones: [{
    title: String,
    company: String,
    date: Date,
    description: String,
    type: { type: String, enum: ['promotion', 'job_change', 'award', 'certification', 'startup', 'other'], default: 'other' },
    isPublic: { type: Boolean, default: true },
    linkedinUrl: String
  }],
  professionalAchievements: [{
    title: String,
    description: String,
    date: Date,
    category: { type: String, enum: ['award', 'publication', 'patent', 'speaking', 'leadership', 'other'] },
    url: String,
    isHighlighted: { type: Boolean, default: false }
  }],
  industryGroups: [{ type: Schema.Types.ObjectId, ref: 'IndustryGroup' }],
  isActive: { type: Boolean, default: true },
  lastUpdated: { type: Date, default: Date.now },
  // Enhanced search fields
  skills: [String],
  workExperience: { type: Number, default: 0 },
  salaryRange: String,
  // Privacy settings
  profileVisibility: { type: String, enum: ['public', 'alumni-only', 'private'], default: 'alumni-only' },
  contactVisibility: {
    email: { type: Boolean, default: false },
    phone: { type: Boolean, default: false },
    linkedin: { type: Boolean, default: true },
    address: { type: Boolean, default: false }
  },
  // Verification
  isVerified: { type: Boolean, default: false },
  verificationDate: Date,
  verificationDocuments: [{
    type: { type: String, enum: ['degree', 'employment', 'id'] },
    url: String,
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    uploadDate: { type: Date, default: Date.now }
  }],
  // Additional contact info
  phone: String,
  address: {
    street: String,
    city: String,
    state: String,
    country: String,
    zipCode: String
  }
}, { timestamps: true });

// Index for enhanced search
AlumniSchema.index({ 
  graduationYear: 1, 
  department: 1, 
  industry: 1, 
  location: 1, 
  skills: 1,
  profileVisibility: 1,
  isVerified: 1,
  'careerMilestones.type': 1,
  'professionalAchievements.category': 1
});

export default mongoose.model<IAlumni>('Alumni', AlumniSchema);