import mongoose, { Document } from 'mongoose';

export interface IOpportunityApplication extends Document {
  opportunity: mongoose.Types.ObjectId;
  applicant: mongoose.Types.ObjectId;
  status: 'pending' | 'accepted' | 'rejected' | 'withdrawn' | 'referred';
  coverLetter?: string;
  personalStatement?: string;
  resume?: string;
  additionalDocuments?: string[];
  skillsMatched?: string[];
  applicationDate: Date;
  reviewedBy?: mongoose.Types.ObjectId;
  reviewDate?: Date;
  reviewNotes?: string;
  referralCode?: string;
  referralDate?: Date;
}

const opportunityApplicationSchema = new mongoose.Schema({
  opportunity: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Opportunity', 
    required: true 
  },
  applicant: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'rejected', 'withdrawn', 'referred'],
    default: 'pending'
  },
  coverLetter: String,
  personalStatement: String,
  resume: String,
  additionalDocuments: [String],
  skillsMatched: [String],
  applicationDate: { type: Date, default: Date.now },
  reviewedBy: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User' 
  },
  reviewDate: Date,
  reviewNotes: String,
  referralCode: String,
  referralDate: Date
}, { timestamps: true });

// Compound index to prevent duplicate applications
opportunityApplicationSchema.index({ opportunity: 1, applicant: 1 }, { unique: true });

export default mongoose.model<IOpportunityApplication>('OpportunityApplication', opportunityApplicationSchema);