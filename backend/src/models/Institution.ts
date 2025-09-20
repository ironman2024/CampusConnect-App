import mongoose, { Document, Schema } from 'mongoose';

export interface IInstitution extends Document {
  name: string;
  code: string;
  domain: string;
  logo?: string;
  primaryColor: string;
  secondaryColor: string;
  isActive: boolean;
  settings: {
    allowPublicProfiles: boolean;
    requireVerification: boolean;
    customFields: { name: string; type: string; required: boolean }[];
  };
}

const InstitutionSchema = new Schema<IInstitution>({
  name: { type: String, required: true },
  code: { type: String, required: true, unique: true },
  domain: { type: String, required: true },
  logo: String,
  primaryColor: { type: String, default: '#1976d2' },
  secondaryColor: { type: String, default: '#dc004e' },
  isActive: { type: Boolean, default: true },
  settings: {
    allowPublicProfiles: { type: Boolean, default: true },
    requireVerification: { type: Boolean, default: false },
    customFields: [{ name: String, type: String, required: Boolean }]
  }
}, { timestamps: true });

export default mongoose.model<IInstitution>('Institution', InstitutionSchema);