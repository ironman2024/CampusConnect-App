import mongoose, { Schema, Document } from 'mongoose';

export interface IConnection extends Document {
  requester: mongoose.Types.ObjectId;
  recipient: mongoose.Types.ObjectId;
  connectionType: 'learn' | 'collaborate' | 'hire' | 'trade';
  commitment: string;
  status: 'pending' | 'accepted' | 'declined' | 'fulfilled';
  aiCompatibilityScore: number;
  mutualValue: {
    theyCanOffer: string[];
    youCanOffer: string[];
  };
  timeCommitment: string;
  createdAt: Date;
  acceptedAt?: Date;
  fulfilledAt?: Date;
}

const ConnectionSchema = new Schema({
  requester: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  recipient: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  connectionType: { 
    type: String, 
    enum: ['learn', 'collaborate', 'hire', 'trade'],
    required: true 
  },
  commitment: { type: String, required: true },
  status: { 
    type: String, 
    enum: ['pending', 'accepted', 'declined', 'fulfilled'],
    default: 'pending' 
  },
  aiCompatibilityScore: { type: Number, default: 0 },
  mutualValue: {
    theyCanOffer: [String],
    youCanOffer: [String]
  },
  timeCommitment: { type: String, default: '30 mins' },
  createdAt: { type: Date, default: Date.now },
  acceptedAt: Date,
  fulfilledAt: Date
});

ConnectionSchema.index({ requester: 1, recipient: 1 }, { unique: true });

export default mongoose.model<IConnection>('Connection', ConnectionSchema);