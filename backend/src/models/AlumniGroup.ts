import mongoose, { Document } from 'mongoose';

export interface IAlumniGroup extends Document {
  name: string;
  description: string;
  type: 'graduation_year' | 'department' | 'industry' | 'location';
  criteria: {
    graduationYear?: number;
    department?: string;
    industry?: string;
    location?: string;
  };
  members: mongoose.Types.ObjectId[];
  admins: mongoose.Types.ObjectId[];
  memberCount: number;
  isActive: boolean;
  settings: {
    allowMentorshipRequests: boolean;
    allowJobPosts: boolean;
    allowEvents: boolean;
    requireApproval: boolean;
  };
  stats: {
    totalThreads: number;
    totalOpportunities: number;
    totalEvents: number;
    totalMentorships: number;
  };
}

export interface IGroupThread extends Document {
  group: mongoose.Types.ObjectId;
  title: string;
  content: string;
  author: mongoose.Types.ObjectId;
  category: 'jobs' | 'mentorship' | 'events' | 'advice' | 'startups' | 'general';
  tags: string[];
  replies: mongoose.Types.ObjectId[];
  upvotes: number;
  isPinned: boolean;
  isResolved: boolean;
}

export interface IGroupOpportunity extends Document {
  group: mongoose.Types.ObjectId;
  title: string;
  description: string;
  type: 'job' | 'internship' | 'startup' | 'research';
  company: string;
  location: string;
  requirements: string[];
  postedBy: mongoose.Types.ObjectId;
  applicants: mongoose.Types.ObjectId[];
  isActive: boolean;
  expiresAt: Date;
}

export interface IGroupEvent extends Document {
  group: mongoose.Types.ObjectId;
  title: string;
  description: string;
  type: 'virtual' | 'in-person' | 'hybrid';
  date: Date;
  location?: string;
  meetingLink?: string;
  organizer: mongoose.Types.ObjectId;
  attendees: mongoose.Types.ObjectId[];
  maxAttendees?: number;
  isActive: boolean;
}

export interface IMentorshipRequest extends Document {
  group: mongoose.Types.ObjectId;
  mentee: mongoose.Types.ObjectId;
  title: string;
  description: string;
  skillsNeeded: string[];
  preferredMentorProfile: string;
  status: 'open' | 'matched' | 'closed';
  mentor?: mongoose.Types.ObjectId;
  responses: {
    mentor: mongoose.Types.ObjectId;
    message: string;
    createdAt: Date;
  }[];
}

const alumniGroupSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, required: true },
  type: { 
    type: String, 
    enum: ['graduation_year', 'department', 'industry', 'location'],
    required: true 
  },
  criteria: {
    graduationYear: Number,
    department: String,
    industry: String,
    location: String
  },
  members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  admins: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  memberCount: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
  settings: {
    allowMentorshipRequests: { type: Boolean, default: true },
    allowJobPosts: { type: Boolean, default: true },
    allowEvents: { type: Boolean, default: true },
    requireApproval: { type: Boolean, default: false }
  },
  stats: {
    totalThreads: { type: Number, default: 0 },
    totalOpportunities: { type: Number, default: 0 },
    totalEvents: { type: Number, default: 0 },
    totalMentorships: { type: Number, default: 0 }
  }
}, { timestamps: true });

const groupThreadSchema = new mongoose.Schema({
  group: { type: mongoose.Schema.Types.ObjectId, ref: 'AlumniGroup', required: true },
  title: { type: String, required: true },
  content: { type: String, required: true },
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  category: { 
    type: String, 
    enum: ['jobs', 'mentorship', 'events', 'advice', 'startups', 'general'],
    default: 'general'
  },
  tags: [String],
  replies: [{ type: mongoose.Schema.Types.ObjectId, ref: 'ThreadReply' }],
  upvotes: { type: Number, default: 0 },
  isPinned: { type: Boolean, default: false },
  isResolved: { type: Boolean, default: false }
}, { timestamps: true });

const groupOpportunitySchema = new mongoose.Schema({
  group: { type: mongoose.Schema.Types.ObjectId, ref: 'AlumniGroup', required: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  type: { 
    type: String, 
    enum: ['job', 'internship', 'startup', 'research'],
    required: true 
  },
  company: { type: String, required: true },
  location: { type: String, required: true },
  requirements: [String],
  postedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  applicants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  isActive: { type: Boolean, default: true },
  expiresAt: { type: Date, required: true }
}, { timestamps: true });

const groupEventSchema = new mongoose.Schema({
  group: { type: mongoose.Schema.Types.ObjectId, ref: 'AlumniGroup', required: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  type: { 
    type: String, 
    enum: ['virtual', 'in-person', 'hybrid'],
    required: true 
  },
  date: { type: Date, required: true },
  location: String,
  meetingLink: String,
  organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  attendees: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  maxAttendees: Number,
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

const mentorshipRequestSchema = new mongoose.Schema({
  group: { type: mongoose.Schema.Types.ObjectId, ref: 'AlumniGroup', required: true },
  mentee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  skillsNeeded: [String],
  preferredMentorProfile: String,
  status: { 
    type: String, 
    enum: ['open', 'matched', 'closed'],
    default: 'open'
  },
  mentor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  responses: [{
    mentor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    message: String,
    createdAt: { type: Date, default: Date.now }
  }]
}, { timestamps: true });

export const AlumniGroup = mongoose.models.AlumniGroup || mongoose.model<IAlumniGroup>('AlumniGroup', alumniGroupSchema);
export const GroupThread = mongoose.models.GroupThread || mongoose.model<IGroupThread>('GroupThread', groupThreadSchema);
export const GroupOpportunity = mongoose.models.GroupOpportunity || mongoose.model<IGroupOpportunity>('GroupOpportunity', groupOpportunitySchema);
export const GroupEvent = mongoose.models.GroupEvent || mongoose.model<IGroupEvent>('GroupEvent', groupEventSchema);
export const MentorshipRequest = mongoose.models.MentorshipRequest || mongoose.model<IMentorshipRequest>('MentorshipRequest', mentorshipRequestSchema);

export default AlumniGroup;