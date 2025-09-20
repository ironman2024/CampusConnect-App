import mongoose, { Document } from 'mongoose';

export interface IDonation extends Document {
  donor: mongoose.Types.ObjectId;
  campaign: mongoose.Types.ObjectId;
  amount: number;
  currency: string;
  paymentMethod: 'stripe' | 'paypal' | 'bank_transfer' | 'razorpay';
  paymentId: string;
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  isAnonymous: boolean;
  message?: string;
  donorInfo?: {
    name: string;
    email: string;
  };
  processedAt?: Date;
}

const donationSchema = new mongoose.Schema({
  donor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  campaign: { type: mongoose.Schema.Types.ObjectId, ref: 'FundraisingCampaign', required: true },
  amount: { type: Number, required: true, min: 0 },
  currency: { type: String, default: 'USD' },
  paymentMethod: { 
    type: String, 
    enum: ['stripe', 'paypal', 'bank_transfer', 'razorpay'],
    required: true 
  },
  paymentId: { type: String, required: true },
  status: { 
    type: String, 
    enum: ['pending', 'completed', 'failed', 'refunded'],
    default: 'pending'
  },
  isAnonymous: { type: Boolean, default: false },
  message: String,
  donorInfo: {
    name: String,
    email: String
  },
  processedAt: Date
}, { timestamps: true });

donationSchema.index({ campaign: 1, status: 1 });
donationSchema.index({ donor: 1 });
donationSchema.index({ paymentId: 1 }, { unique: true });

export default mongoose.model<IDonation>('Donation', donationSchema);