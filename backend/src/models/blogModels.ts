import mongoose, { Schema, Document } from 'mongoose';

// Blog Post Interface
export interface IBlogPost extends Document {
  title: string;
  content: string;
  author: mongoose.Types.ObjectId;
  category: string;
  company?: string;
  tags: string[];
  comments: number;
  shares: number;
  attachments: Array<{
    name: string;
    type: 'image' | 'document';
    data: string;
    size: number;
  }>;
  isPinned: boolean;
  isApproved: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// DSA Post Interface
export interface IDSAPost extends Document {
  title: string;
  problem: string;
  author: mongoose.Types.ObjectId;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  company?: string;
  tags: string[];
  upvotes: number;
  upvotedBy: mongoose.Types.ObjectId[];
  solutions: number;
  views: number;
  createdAt: Date;
  updatedAt: Date;
}

// Comment Interface
export interface IComment extends Document {
  content: string;
  author: mongoose.Types.ObjectId;
  post: mongoose.Types.ObjectId;
  parentComment?: mongoose.Types.ObjectId;
  replies: mongoose.Types.ObjectId[];
  upvotes: number;
  upvotedBy: mongoose.Types.ObjectId[];
  metadata?: {
    type?: 'comment' | 'solution';
    language?: string;
    timeComplexity?: string;
    spaceComplexity?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

// Blog Post Schema
const blogPostSchema = new Schema<IBlogPost>({
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  content: {
    type: String,
    required: true,
    maxlength: 10000
  },
  author: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  category: {
    type: String,
    required: true,
    enum: ['Interview Experience', 'DSA Problems', 'Career Guidance', 'Open Discussions']
  },
  company: {
    type: String,
    trim: true
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  comments: {
    type: Number,
    default: 0,
    min: 0
  },
  shares: {
    type: Number,
    default: 0,
    min: 0
  },
  attachments: [{
    name: String,
    type: {
      type: String,
      enum: ['image', 'document']
    },
    data: String,
    size: Number
  }],
  isPinned: {
    type: Boolean,
    default: false
  },
  isApproved: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// DSA Post Schema
const dsaPostSchema = new Schema<IDSAPost>({
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  problem: {
    type: String,
    required: true,
    maxlength: 5000
  },
  author: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  difficulty: {
    type: String,
    required: true,
    enum: ['Easy', 'Medium', 'Hard']
  },
  company: {
    type: String,
    trim: true
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  upvotes: {
    type: Number,
    default: 0,
    min: 0
  },
  upvotedBy: [{
    type: Schema.Types.ObjectId,
    ref: 'User'
  }],
  solutions: {
    type: Number,
    default: 0,
    min: 0
  },
  views: {
    type: Number,
    default: 0,
    min: 0
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Comment Schema
const commentSchema = new Schema<IComment>({
  content: {
    type: String,
    required: true,
    maxlength: 2000
  },
  author: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  post: {
    type: Schema.Types.ObjectId,
    required: true,
    refPath: 'onModel'
  },
  parentComment: {
    type: Schema.Types.ObjectId,
    ref: 'Comment'
  },
  replies: [{
    type: Schema.Types.ObjectId,
    ref: 'Comment'
  }],
  upvotes: {
    type: Number,
    default: 0,
    min: 0
  },
  upvotedBy: [{
    type: Schema.Types.ObjectId,
    ref: 'User'
  }],
  metadata: {
    type: {
      type: String,
      enum: ['comment', 'solution'],
      default: 'comment'
    },
    language: String,
    timeComplexity: String,
    spaceComplexity: String
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for better performance
blogPostSchema.index({ category: 1, createdAt: -1 });
blogPostSchema.index({ company: 1, createdAt: -1 });
blogPostSchema.index({ tags: 1 });
blogPostSchema.index({ upvotes: -1 });
blogPostSchema.index({ isPinned: -1, createdAt: -1 });
blogPostSchema.index({ 
  title: 'text', 
  content: 'text', 
  tags: 'text' 
}, {
  weights: {
    title: 10,
    tags: 5,
    content: 1
  }
});

dsaPostSchema.index({ difficulty: 1, createdAt: -1 });
dsaPostSchema.index({ company: 1, createdAt: -1 });
dsaPostSchema.index({ tags: 1 });
dsaPostSchema.index({ upvotes: -1 });
dsaPostSchema.index({ 
  title: 'text', 
  problem: 'text', 
  tags: 'text' 
}, {
  weights: {
    title: 10,
    tags: 5,
    problem: 1
  }
});

commentSchema.index({ post: 1, parentComment: 1, createdAt: -1 });
commentSchema.index({ author: 1, createdAt: -1 });
commentSchema.index({ upvotes: -1 });

// Virtual for comment count on blog posts
blogPostSchema.virtual('commentCount', {
  ref: 'Comment',
  localField: '_id',
  foreignField: 'post',
  count: true
});

// Virtual for solution count on DSA posts
dsaPostSchema.virtual('solutionCount', {
  ref: 'Comment',
  localField: '_id',
  foreignField: 'post',
  count: true,
  match: { 'metadata.type': 'solution' }
});

// Pre-save middleware to update comment count
commentSchema.pre('save', async function(next) {
  if (this.isNew && !this.parentComment) {
    // Only increment for top-level comments
    if (this.metadata?.type === 'solution') {
      await mongoose.model('DSAPost').findByIdAndUpdate(
        this.post,
        { $inc: { solutions: 1 } }
      );
    } else {
      // Try to update both BlogPost and DSAPost (one will succeed)
      await Promise.allSettled([
        mongoose.model('BlogPost').findByIdAndUpdate(
          this.post,
          { $inc: { comments: 1 } }
        ),
        mongoose.model('DSAPost').findByIdAndUpdate(
          this.post,
          { $inc: { comments: 1 } }
        )
      ]);
    }
  }
  next();
});

// Pre-remove middleware to update comment count
commentSchema.pre('deleteOne', { document: true, query: false }, async function(next: any) {
  const comment = this as any;
  if (!comment.parentComment) {
    if (comment.metadata?.type === 'solution') {
      await mongoose.model('DSAPost').findByIdAndUpdate(
        comment.post,
        { $inc: { solutions: -1 } }
      );
    } else {
      await Promise.allSettled([
        mongoose.model('BlogPost').findByIdAndUpdate(
          comment.post,
          { $inc: { comments: -1 } }
        ),
        mongoose.model('DSAPost').findByIdAndUpdate(
          comment.post,
          { $inc: { comments: -1 } }
        )
      ]);
    }
  }
  next();
});

// Methods

dsaPostSchema.methods.toggleUpvote = function(userId: string) {
  const hasUpvoted = this.upvotedBy.includes(userId);
  
  if (hasUpvoted) {
    this.upvotedBy = this.upvotedBy.filter((id: any) => id.toString() !== userId);
    this.upvotes = Math.max(0, this.upvotes - 1);
  } else {
    this.upvotedBy.push(userId);
    this.upvotes += 1;
  }
  
  return !hasUpvoted;
};

commentSchema.methods.toggleVote = function(userId: string, voteType: 'up' | 'down') {
  const hasUpvoted = this.upvotedBy.includes(userId);
  
  if (voteType === 'up') {
    if (hasUpvoted) {
      this.upvotedBy = this.upvotedBy.filter((id: any) => id.toString() !== userId);
      this.upvotes = Math.max(0, this.upvotes - 1);
      return null;
    } else {
      this.upvotedBy.push(userId);
      this.upvotes += 1;
      return 'up';
    }
  }
  
  return null;
};

// Static methods for analytics
blogPostSchema.statics.getTrendingPosts = function(limit = 10) {
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  
  return this.aggregate([
    { $match: { createdAt: { $gte: oneDayAgo } } },
    {
      $addFields: {
        trendingScore: {
          $add: [
            { $multiply: ['$upvotes', 2] },
            '$comments',
            { $multiply: ['$shares', 1.5] }
          ]
        }
      }
    },
    { $sort: { trendingScore: -1 } },
    { $limit: limit },
    {
      $lookup: {
        from: 'users',
        localField: 'author',
        foreignField: '_id',
        as: 'author'
      }
    },
    { $unwind: '$author' }
  ]);
};

dsaPostSchema.statics.getTrendingPosts = function(limit = 10) {
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  
  return this.aggregate([
    { $match: { createdAt: { $gte: oneDayAgo } } },
    {
      $addFields: {
        trendingScore: {
          $add: [
            { $multiply: ['$upvotes', 2] },
            { $multiply: ['$solutions', 3] }
          ]
        }
      }
    },
    { $sort: { trendingScore: -1 } },
    { $limit: limit },
    {
      $lookup: {
        from: 'users',
        localField: 'author',
        foreignField: '_id',
        as: 'author'
      }
    },
    { $unwind: '$author' }
  ]);
};

export const BlogPost = mongoose.model<IBlogPost>('BlogPost', blogPostSchema);
export const DSAPost = mongoose.model<IDSAPost>('DSAPost', dsaPostSchema);
export const Comment = mongoose.model<IComment>('Comment', commentSchema);