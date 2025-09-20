import mongoose, { Document, Schema } from 'mongoose';

export interface IDataConsent extends Document {
  userId: mongoose.Types.ObjectId;
  consentType: 'marketing' | 'analytics' | 'data_processing' | 'data_sharing';
  granted: boolean;
  grantedAt?: Date;
  revokedAt?: Date;
  ipAddress: string;
  userAgent: string;
}

const DataConsentSchema = new Schema<IDataConsent>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  consentType: { 
    type: String, 
    enum: ['marketing', 'analytics', 'data_processing', 'data_sharing'],
    required: true 
  },
  granted: { type: Boolean, required: true },
  grantedAt: Date,
  revokedAt: Date,
  ipAddress: { type: String, required: true },
  userAgent: { type: String, required: true }
}, { timestamps: true });

export default mongoose.model<IDataConsent>('DataConsent', DataConsentSchema);