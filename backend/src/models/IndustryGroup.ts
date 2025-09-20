import mongoose, { Document, Schema } from 'mongoose';

export interface IIndustryGroup extends Document {
  name: string;
  industry: string;
  description: string;
  members: mongoose.Types.ObjectId[];
  moderators: mongoose.Types.ObjectId[];
  isActive: boolean;
  createdAt: Date;
}

const IndustryGroupSchema = new Schema<IIndustryGroup>({
  name: { type: String, required: true },
  industry: { type: String, required: true },
  description: String,
  members: [{ type: Schema.Types.ObjectId, ref: 'Alumni' }],
  moderators: [{ type: Schema.Types.ObjectId, ref: 'Alumni' }],
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

export default mongoose.model<IIndustryGroup>('IndustryGroup', IndustryGroupSchema);