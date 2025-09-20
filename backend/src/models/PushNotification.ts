import mongoose, { Document } from 'mongoose';

export interface IPushNotification extends Document {
  user: mongoose.Types.ObjectId;
  deviceToken: string;
  platform: 'ios' | 'android' | 'web';
  isActive: boolean;
  lastUsed: Date;
}

const pushNotificationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  deviceToken: { type: String, required: true },
  platform: { 
    type: String, 
    enum: ['ios', 'android', 'web'],
    required: true 
  },
  isActive: { type: Boolean, default: true },
  lastUsed: { type: Date, default: Date.now }
}, { timestamps: true });

pushNotificationSchema.index({ user: 1, deviceToken: 1 }, { unique: true });

export default mongoose.model<IPushNotification>('PushNotification', pushNotificationSchema);