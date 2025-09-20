import mongoose, { Document, Schema } from 'mongoose';

export interface IExperience {
  title: string;
  company: string;
  startDate: string;
  endDate: string;
  current: boolean;
  description: string;
}

export interface IEducation {
  degree: string;
  institution: string;
  startDate: string;
  endDate: string;
  current: boolean;
  description: string;
}

export interface IProject {
  title: string;
  description: string;
  technologies: string[];
  url: string;
  startDate: string;
  endDate: string;
}

export interface IPost {
  title: string;
  content: string;
  createdAt: Date;
}

export interface IUserProfile extends Document {
  user: mongoose.Types.ObjectId;
  department: string;
  yearOfGraduation: string;
  experiences: IExperience[];
  education: IEducation[];
  projects: IProject[];
  posts: IPost[];
}

const experienceSchema = new Schema<IExperience>({
  title: { type: String, required: true },
  company: { type: String, required: true },
  startDate: { type: String, required: true },
  endDate: { type: String },
  current: { type: Boolean, default: false },
  description: { type: String }
});

const educationSchema = new Schema<IEducation>({
  degree: { type: String, required: true },
  institution: { type: String, required: true },
  startDate: { type: String, required: true },
  endDate: { type: String },
  current: { type: Boolean, default: false },
  description: { type: String }
});

const projectSchema = new Schema<IProject>({
  title: { type: String, required: true },
  description: { type: String },
  technologies: [{ type: String }],
  url: { type: String },
  startDate: { type: String },
  endDate: { type: String }
});

const postSchema = new Schema<IPost>({
  title: { type: String, required: true },
  content: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

const userProfileSchema = new Schema<IUserProfile>({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  department: { type: String, default: '' },
  yearOfGraduation: { type: String, default: '' },
  experiences: [experienceSchema],
  education: [educationSchema],
  projects: [projectSchema],
  posts: [postSchema]
}, { timestamps: true });

export default mongoose.model<IUserProfile>('UserProfileSetup', userProfileSchema);