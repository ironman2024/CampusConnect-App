import * as express from 'express';
import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { DSAPost, Comment } from '../models/blogModels';
import auth from '../middleware/auth';

interface AuthenticatedRequest extends Request {
  user?: {
    _id: string;
    id: string;
    role?: string;
  };
}

const router = express.Router();

// DSA Post Routes
router.get('/posts', async (req: Request, res: Response) => {
  try {
    const { difficulty, company, tags, search, page = 1, limit = 10 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    let filter: any = {};
    if (difficulty) filter.difficulty = difficulty;
    if (company) filter.company = company;
    if (tags) {
      const tagArray = (tags as string).split(',');
      filter.tags = { $in: tagArray };
    }
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { problem: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search as string, 'i')] } }
      ];
    }

    const posts = await DSAPost.find(filter)
      .populate('author', 'name avatar company role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));

    const total = await DSAPost.countDocuments(filter);

    res.json({
      posts,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch DSA posts' });
  }
});

router.post('/posts', auth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { title, problem, difficulty, company, tags } = req.body;
    
    const post = new DSAPost({
      title,
      problem,
      difficulty,
      company,
      tags,
      author: req.user?.id,
    });

    await post.save();
    await post.populate('author', 'name avatar company role');

    res.status(201).json(post);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create DSA post' });
  }
});

router.get('/posts/:id', async (req: Request, res: Response) => {
  try {
    const post = await DSAPost.findById(req.params.id)
      .populate('author', 'name avatar company role');

    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    res.json(post);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch DSA post' });
  }
});

router.post('/posts/:id/upvote', auth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const post = await DSAPost.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const hasUpvoted = post.upvotedBy.some(id => id.toString() === userId);

    if (hasUpvoted) {
      post.upvotedBy = post.upvotedBy.filter(id => id.toString() !== userId);
      post.upvotes = Math.max(0, post.upvotes - 1);
    } else {
      post.upvotedBy.push(new mongoose.Types.ObjectId(userId));
      post.upvotes += 1;
    }

    await post.save();
    res.json({ upvotes: post.upvotes, hasUpvoted: !hasUpvoted });
  } catch (error) {
    res.status(500).json({ error: 'Failed to upvote post' });
  }
});

// Solutions Routes
router.post('/posts/:id/solutions', auth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { content, language, timeComplexity, spaceComplexity } = req.body;
    
    const solution = new Comment({
      content,
      author: req.user?.id,
      post: req.params.id,
      metadata: {
        language,
        timeComplexity,
        spaceComplexity,
        type: 'solution'
      }
    });

    await solution.save();
    await solution.populate('author', 'name avatar role');

    // Update post solutions count
    await DSAPost.findByIdAndUpdate(req.params.id, { $inc: { solutions: 1 } });

    res.status(201).json(solution);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create solution' });
  }
});

router.get('/posts/:id/solutions', async (req: Request, res: Response) => {
  try {
    const solutions = await Comment.find({ 
      post: req.params.id, 
      'metadata.type': 'solution' 
    })
      .populate('author', 'name avatar role')
      .sort({ upvotes: -1, createdAt: -1 });

    res.json(solutions);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch solutions' });
  }
});

// Comments Routes (similar to blog but for DSA posts)
router.get('/posts/:id/comments', async (req: Request, res: Response) => {
  try {
    const comments = await Comment.find({ 
      post: req.params.id, 
      parentComment: null,
      'metadata.type': { $ne: 'solution' }
    })
      .populate('author', 'name avatar role')
      .populate({
        path: 'replies',
        populate: { path: 'author', select: 'name avatar role' }
      })
      .sort({ createdAt: -1 });

    res.json(comments);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch comments' });
  }
});

router.post('/posts/:id/comments', auth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { content } = req.body;
    
    const comment = new Comment({
      content,
      author: req.user?.id,
      post: req.params.id,
    });

    await comment.save();
    await comment.populate('author', 'name avatar role');

    res.status(201).json(comment);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create comment' });
  }
});

router.post('/posts/:postId/comments/:commentId/replies', auth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { content } = req.body;
    
    const reply = new Comment({
      content,
      author: req.user?.id,
      post: req.params.postId,
      parentComment: req.params.commentId,
    });

    await reply.save();
    await reply.populate('author', 'name avatar role');

    // Add reply to parent comment
    await Comment.findByIdAndUpdate(
      req.params.commentId,
      { $push: { replies: reply._id } }
    );

    res.status(201).json(reply);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create reply' });
  }
});

router.post('/posts/:postId/comments/:commentId/upvote', auth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const comment = await Comment.findById(req.params.commentId);
    if (!comment) {
      return res.status(404).json({ error: 'Comment not found' });
    }

    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const hasUpvoted = comment.upvotedBy.some(id => id.toString() === userId);

    if (hasUpvoted) {
      comment.upvotedBy = comment.upvotedBy.filter(id => id.toString() !== userId);
      comment.upvotes = Math.max(0, comment.upvotes - 1);
    } else {
      comment.upvotedBy.push(new mongoose.Types.ObjectId(userId));
      comment.upvotes += 1;
    }

    await comment.save();
    res.json({ upvotes: comment.upvotes, hasUpvoted: !hasUpvoted });
  } catch (error) {
    res.status(500).json({ error: 'Failed to upvote comment' });
  }
});

// Analytics and Metadata
router.get('/posts/:id/analytics', auth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const post = await DSAPost.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const analytics = {
      views: post.views || 0,
      upvotes: post.upvotes,
      solutions: post.solutions,
      comments: await Comment.countDocuments({ 
        post: req.params.id,
        'metadata.type': { $ne: 'solution' }
      }),
      engagement: {
        upvoteRate: post.views ? (post.upvotes / post.views * 100).toFixed(2) : 0,
        solutionRate: post.views ? (post.solutions / post.views * 100).toFixed(2) : 0,
      }
    };

    res.json(analytics);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

export default router;