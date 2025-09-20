import express from 'express';
import { BlogPost, Comment } from '../models/blogModels';
import auth from '../middleware/auth';

const router = express.Router();

// Test endpoint
router.get('/test', (req, res) => {
  res.json({ message: 'Blog routes working!', timestamp: new Date() });
});

// Blog Post Routes - Remove auth requirement for fetching
router.get('/posts', async (req: any, res: any) => {
  try {
    const { category, company, search, page = 1, limit = 10 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    let filter: any = {};
    if (category && category !== 'All') filter.category = category;
    if (company) filter.company = company;
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { content: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search as string, 'i')] } }
      ];
    }

    const posts = await BlogPost.find(filter)
      .populate('author', 'name avatar company role')
      .sort({ isPinned: -1, createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));

    const total = await BlogPost.countDocuments(filter);

    res.json({
      posts: posts,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    console.error('Blog posts error:', error);
    res.status(500).json({ error: 'Failed to fetch blog posts' });
  }
});

// Comments Routes - Remove auth requirement for fetching
router.get('/posts/:id/comments', async (req: any, res: any) => {
  try {
    const comments = await Comment.find({ post: req.params.id, parentComment: null })
      .populate('author', 'name avatar role')
      .populate({
        path: 'replies',
        populate: { path: 'author', select: 'name avatar role' }
      })
      .sort({ createdAt: -1 });

    res.json(comments);
  } catch (error) {
    console.error('Comments error:', error);
    res.status(500).json({ error: 'Failed to fetch comments' });
  }
});

export default router;