import mongoose, { Document, Schema } from 'mongoose';

export interface IDataRetention extends Document {
  userId: mongoose.Types.ObjectId;
  dataType: 'profile' | 'academic' | 'engagement' | 'communication';
  retentionPeriod: number; // days
  scheduledDeletion: Date;
  isDeleted: boolean;
  deletedAt?: Date;
}

const DataRetentionSchema = new Schema<IDataRetention>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  dataType: { 
    type: String, 
    enum: ['profile', 'academic', 'engagement', 'communication'],
    required: true 
  },
  retentionPeriod: { type: Number, required: true },
  scheduledDeletion: { type: Date, required: true },
  isDeleted: { type: Boolean, default: false },
  deletedAt: Date
}, { timestamps: true });

export default mongoose.model<IDataRetention>('DataRetention', DataRetentionSchema);