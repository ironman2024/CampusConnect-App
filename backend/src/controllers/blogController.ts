import { Request, Response } from 'express';
import { BlogPost, Comment } from '../models/blogModels';

export const createPost = async (req: any, res: Response) => {
  try {
    const { title, content, category, company, tags } = req.body;
    
    const post = new BlogPost({
      title,
      content,
      category,
      company,
      tags,
      author: req.user._id || req.user.id,
    });

    await post.save();
    await post.populate('author', 'name avatar company role');

    res.status(201).json(post);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create blog post' });
  }
};

export const getPosts = async (req: any, res: Response) => {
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

    const userId = req.user?._id || req.user?.id;
    const postsWithVoteStatus = posts.map(post => {
      const postObj = post.toObject();
      if (userId) {
        postObj.userVote = post.upvotedBy.includes(userId) ? 'up' : 
                          post.downvotedBy?.includes(userId) ? 'down' : null;
      }
      return postObj;
    });

    const total = await BlogPost.countDocuments(filter);

    res.json({
      posts: postsWithVoteStatus,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch blog posts' });
  }
};

export const votePost = async (req: any, res: Response) => {
  try {
    const { voteType } = req.body;
    const post = await BlogPost.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const userId = req.user._id || req.user.id;
    const userVote = (post as any).toggleVote(userId, voteType);

    await post.save();
    res.json({ 
      upvotes: post.upvotes, 
      downvotes: post.downvotes,
      userVote 
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to vote on post' });
  }
};

export const addComment = async (req: any, res: Response) => {
  try {
    const { content } = req.body;
    
    const comment = new Comment({
      content,
      author: req.user._id || req.user.id,
      post: req.params.id,
    });

    await comment.save();
    await comment.populate('author', 'name avatar role');

    await BlogPost.findByIdAndUpdate(req.params.id, { $inc: { comments: 1 } });

    res.status(201).json(comment);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create comment' });
  }
};