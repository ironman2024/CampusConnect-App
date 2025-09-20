import mongoose, { Document, Schema } from 'mongoose';

export interface ICommunication extends Document {
  sender: mongoose.Types.ObjectId;
  recipients: mongoose.Types.ObjectId[];
  subject: string;
  message: string;
  type: 'email' | 'sms' | 'notification';
  sentAt: Date;
  status: 'sent' | 'delivered' | 'failed';
}

const communicationSchema = new Schema<ICommunication>({
  sender: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  recipients: [{ type: Schema.Types.ObjectId, ref: 'User', required: true }],
  subject: { type: String, required: true },
  message: { type: String, required: true },
  type: { type: String, enum: ['email', 'sms', 'notification'], default: 'email' },
  sentAt: { type: Date, default: Date.now },
  status: { type: String, enum: ['sent', 'delivered', 'failed'], default: 'sent' }
}, { timestamps: true });

export default mongoose.model<ICommunication>('Communication', communicationSchema);