import mongoose, { Document } from 'mongoose';

export interface INetworkingGroup extends Document {
  name: string;
  type: 'industry' | 'location' | 'interest' | 'graduation_year' | 'default_class';
  criteria: {
    industry?: string;
    location?: { city: string; country: string; radius?: number };
    interests?: string[];
    graduationYear?: number;
    department?: string;
  };
  members: mongoose.Types.ObjectId[];
  admins: mongoose.Types.ObjectId[];
  description: string;
  isActive: boolean;
  memberCount: number;
  isDefault: boolean;
  memberDirectory: {
    user: mongoose.Types.ObjectId;
    name: string;
    graduationYear: number;
    department: string;
    currentRole?: string;
    currentCompany?: string;
    skills: string[];
    socialLinks: {
      linkedin?: string;
      github?: string;
      twitter?: string;
      portfolio?: string;
      whatsapp?: string;
      additionalLinks?: {
        researchProfile?: string;
        personalWebsite?: string;
        behance?: string;
        dribbble?: string;
        medium?: string;
        youtube?: string;
      };
    };
    joinedAt: Date;
    lastUpdated: Date;
  }[];
}

const networkingGroupSchema = new mongoose.Schema({
  name: { type: String, required: true },
  type: { 
    type: String, 
    enum: ['industry', 'location', 'interest', 'graduation_year', 'default_class'],
    required: true 
  },
  criteria: {
    industry: String,
    location: {
      city: String,
      country: String,
      radius: { type: Number, default: 50 }
    },
    interests: [String],
    graduationYear: Number,
    department: String
  },
  members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  admins: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  description: { type: String, required: true },
  isActive: { type: Boolean, default: true },
  memberCount: { type: Number, default: 0 },
  isDefault: { type: Boolean, default: false },
  memberDirectory: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    name: String,
    graduationYear: Number,
    department: String,
    currentRole: String,
    currentCompany: String,
    skills: [String],
    socialLinks: {
      linkedin: String,
      github: String,
      twitter: String,
      portfolio: String,
      whatsapp: String,
      additionalLinks: {
        researchProfile: String,
        personalWebsite: String,
        behance: String,
        dribbble: String,
        medium: String,
        youtube: String
      }
    },
    joinedAt: { type: Date, default: Date.now },
    lastUpdated: { type: Date, default: Date.now }
  }]
}, { timestamps: true });

networkingGroupSchema.index({ type: 1, 'criteria.industry': 1 });
networkingGroupSchema.index({ 'criteria.location.city': 1, 'criteria.location.country': 1 });

export default mongoose.model<INetworkingGroup>('NetworkingGroup', networkingGroupSchema);