import mongoose, { Document } from 'mongoose';

export interface IBulkMessage extends Document {
  title: string;
  content: string;
  type: 'announcement' | 'newsletter' | 'event_notification' | 'system_update';
  sender: mongoose.Types.ObjectId;
  recipients: {
    channels?: mongoose.Types.ObjectId[];
    users?: mongoose.Types.ObjectId[];
    criteria?: {
      userType?: string[];
      graduationYear?: number[];
      department?: string[];
      industry?: string[];
      location?: string[];
    };
  };
  status: 'draft' | 'scheduled' | 'sent' | 'failed';
  scheduledAt?: Date;
  sentAt?: Date;
  deliveryStats: {
    totalRecipients: number;
    delivered: number;
    failed: number;
    opened: number;
  };
  createdAt: Date;
}

const bulkMessageSchema = new mongoose.Schema({
  title: { type: String, required: true },
  content: { type: String, required: true },
  type: { 
    type: String, 
    enum: ['announcement', 'newsletter', 'event_notification', 'system_update'],
    required: true 
  },
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  recipients: {
    channels: [{ type: mongoose.Schema.Types.ObjectId, ref: 'AlumniChannel' }],
    users: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    criteria: {
      userType: [String],
      graduationYear: [Number],
      department: [String],
      industry: [String],
      location: [String]
    }
  },
  status: { 
    type: String, 
    enum: ['draft', 'scheduled', 'sent', 'failed'],
    default: 'draft'
  },
  scheduledAt: Date,
  sentAt: Date,
  deliveryStats: {
    totalRecipients: { type: Number, default: 0 },
    delivered: { type: Number, default: 0 },
    failed: { type: Number, default: 0 },
    opened: { type: Number, default: 0 }
  }
}, { timestamps: true });

export default mongoose.model<IBulkMessage>('BulkMessage', bulkMessageSchema);