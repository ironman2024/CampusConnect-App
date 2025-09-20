import mongoose, { Document, Schema } from 'mongoose';

export interface IIntegration extends Document {
  institutionId: mongoose.Types.ObjectId;
  type: 'sis' | 'crm' | 'payment' | 'linkedin';
  provider: string;
  config: {
    apiKey?: string;
    apiSecret?: string;
    endpoint?: string;
    webhookUrl?: string;
    fieldMappings?: Record<string, string>;
  };
  status: 'active' | 'inactive' | 'error';
  lastSync?: Date;
  syncFrequency: number; // minutes
  errorLog?: string[];
}

const integrationSchema = new Schema<IIntegration>({
  institutionId: { type: Schema.Types.ObjectId, ref: 'Institution', required: true },
  type: { type: String, enum: ['sis', 'crm', 'payment', 'linkedin'], required: true },
  provider: { type: String, required: true },
  config: {
    apiKey: String,
    apiSecret: String,
    endpoint: String,
    webhookUrl: String,
    fieldMappings: Schema.Types.Mixed
  },
  status: { type: String, enum: ['active', 'inactive', 'error'], default: 'inactive' },
  lastSync: Date,
  syncFrequency: { type: Number, default: 60 },
  errorLog: [String]
}, { timestamps: true });

export default mongoose.model<IIntegration>('Integration', integrationSchema);