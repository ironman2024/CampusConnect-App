import mongoose, { Document } from 'mongoose';

export interface IFundraisingCampaign extends Document {
  title: string;
  description: string;
  pitch: string;
  goalAmount: number;
  currentAmount: number;
  startDate: Date;
  endDate: Date;
  category: 'tech' | 'social' | 'education' | 'health' | 'environment' | 'other';
  status: 'draft' | 'active' | 'completed' | 'cancelled';
  createdBy: mongoose.Types.ObjectId;
  image?: string;
  donorCount: number;
  projectType: 'research' | 'project';
  teamSize: number;
  fundingStage: 'idea' | 'prototype' | 'mvp' | 'scaling';
  milestones: {
    amount: number;
    description: string;
    achieved: boolean;
    achievedAt?: Date;
  }[];
}

const fundraisingCampaignSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  pitch: { type: String, required: true },
  goalAmount: { type: Number, required: true, min: 0 },
  currentAmount: { type: Number, default: 0, min: 0 },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  category: { 
    type: String, 
    enum: ['tech', 'social', 'education', 'health', 'environment', 'other'],
    required: true 
  },
  status: { 
    type: String, 
    enum: ['draft', 'active', 'completed', 'cancelled'],
    default: 'draft'
  },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  image: String,
  donorCount: { type: Number, default: 0 },
  projectType: {
    type: String,
    enum: ['research', 'project'],
    required: true
  },
  teamSize: { type: Number, default: 1 },
  fundingStage: {
    type: String,
    enum: ['idea', 'prototype', 'mvp', 'scaling'],
    default: 'idea'
  },
  milestones: [{
    amount: { type: Number, required: true },
    description: { type: String, required: true },
    achieved: { type: Boolean, default: false },
    achievedAt: Date
  }]
}, { timestamps: true });

fundraisingCampaignSchema.index({ status: 1, endDate: 1 });
fundraisingCampaignSchema.index({ category: 1 });

export default mongoose.model<IFundraisingCampaign>('FundraisingCampaign', fundraisingCampaignSchema);