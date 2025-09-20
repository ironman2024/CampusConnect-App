import mongoose, { Document, Schema } from 'mongoose';

export interface IEngagementScore extends Document {
  alumniId: mongoose.Types.ObjectId;
  score: number;
  factors: {
    eventAttendance: number;
    mentorshipParticipation: number;
    donationFrequency: number;
    profileCompleteness: number;
    networkActivity: number;
  };
  lastCalculated: Date;
}

const EngagementScoreSchema = new Schema<IEngagementScore>({
  alumniId: { type: Schema.Types.ObjectId, ref: 'Alumni', required: true, unique: true },
  score: { type: Number, required: true, min: 0, max: 100 },
  factors: {
    eventAttendance: { type: Number, default: 0 },
    mentorshipParticipation: { type: Number, default: 0 },
    donationFrequency: { type: Number, default: 0 },
    profileCompleteness: { type: Number, default: 0 },
    networkActivity: { type: Number, default: 0 }
  },
  lastCalculated: { type: Date, default: Date.now }
}, { timestamps: true });

export default mongoose.model<IEngagementScore>('EngagementScore', EngagementScoreSchema);