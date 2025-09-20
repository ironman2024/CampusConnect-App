import mongoose, { Document, Schema } from 'mongoose';

export interface IAcademicRecord extends Document {
  userId: mongoose.Types.ObjectId;
  institutionId: mongoose.Types.ObjectId;
  studentId: string;
  transcripts: {
    semester: string;
    year: number;
    courses: {
      code: string;
      name: string;
      credits: number;
      grade: string;
      gpa: number;
    }[];
    semesterGPA: number;
  }[];
  certificates: {
    name: string;
    type: 'degree' | 'certificate' | 'diploma';
    dateIssued: Date;
    fileUrl?: string;
    isVerified: boolean;
  }[];
  overallGPA: number;
  graduationDate?: Date;
  honors?: string[];
}

const AcademicRecordSchema = new Schema<IAcademicRecord>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  institutionId: { type: Schema.Types.ObjectId, ref: 'Institution', required: true },
  studentId: { type: String, required: true },
  transcripts: [{
    semester: String,
    year: Number,
    courses: [{
      code: String,
      name: String,
      credits: Number,
      grade: String,
      gpa: Number
    }],
    semesterGPA: Number
  }],
  certificates: [{
    name: String,
    type: { type: String, enum: ['degree', 'certificate', 'diploma'] },
    dateIssued: Date,
    fileUrl: String,
    isVerified: { type: Boolean, default: false }
  }],
  overallGPA: Number,
  graduationDate: Date,
  honors: [String]
}, { timestamps: true });

export default mongoose.model<IAcademicRecord>('AcademicRecord', AcademicRecordSchema);