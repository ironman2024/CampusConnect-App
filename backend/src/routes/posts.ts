import express from 'express';
import Post from '../models/Post';
import UserProfile from '../models/UserProfileNew';
import auth from '../middleware/auth';
import multer from 'multer';
import path from 'path';
import mongoose from 'mongoose';
import { AuthRequest } from '../types/auth';
import PostProfileSyncService from '../services/PostProfileSyncService';

const router = express.Router();

// Test endpoint
router.post('/test', auth, async (req: any, res) => {
  try {
    console.log('Test endpoint - User:', req.user);
    console.log('Test endpoint - Body:', req.body);
    res.json({ 
      message: 'Test successful', 
      user: req.user,
      body: req.body 
    });
  } catch (error: any) {
    console.error('Test endpoint error:', error);
    res.status(500).json({ message: 'Test failed', error: error.message });
  }
});

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../../uploads/images');
    console.log('Upload destination:', uploadPath);
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const filename = uniqueSuffix + path.extname(file.originalname);
    console.log('Generated filename:', filename);
    cb(null, filename);
  }
});

const upload = multer({ storage: storage });

router.post('/', auth, (req: any, res: any, next: any) => {
  if (req.headers['content-type']?.includes('multipart/form-data')) {
    upload.single('image')(req, res, next);
  } else {
    next();
  }
}, async (req: any, res) => {
  try {
    console.log('=== POST CREATION DEBUG ===');
    console.log('Request body:', req.body);
    console.log('Request file:', req.file);
    console.log('User:', req.user);
    
    if (!req.user?._id) {
      console.log('No user ID found');
      return res.status(401).json({ message: 'Unauthorized' });
    }

    if (!req.body.content || req.body.content.trim() === '') {
      console.log('No content provided');
      return res.status(400).json({ message: 'Content is required' });
    }

    const postData: any = {
      content: req.body.content.trim(),
      type: req.body.type || 'general',
      author: req.user._id
    };

    if (req.file) {
      postData.image = `/uploads/images/${req.file.filename}`;
      console.log('Image path:', postData.image);
    }

    // Handle skills/tags
    if (req.body.skills) {
      try {
        postData.skills = typeof req.body.skills === 'string' 
          ? JSON.parse(req.body.skills) 
          : req.body.skills;
        console.log('Parsed skills:', postData.skills);
      } catch (e) {
        console.error('Error parsing skills:', e);
        postData.skills = [];
      }
    }

    console.log('Final post data:', postData);
    
    const post = new Post(postData);
    await post.save();
    console.log('Post saved successfully');
    
    const populatedPost = await post.populate('author', 'name avatar role');
    console.log('Post populated:', populatedPost);
    
    // Skip profile sync for now to avoid errors
    console.log('Skipping profile sync for debugging');
    
    console.log('Sending response:', populatedPost);
    res.status(201).json(populatedPost);
  } catch (error: any) {
    console.error('=== POST CREATION ERROR ===');
    console.error('Error details:', error);
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);
    
    res.status(500).json({ 
      message: 'Error creating post', 
      error: error.message || 'Unknown error',
      details: error.toString()
    });
  }
});

router.get('/feed', auth, async (req: AuthRequest, res) => {
  try {
    console.log('Fetching posts'); // Debug log
    const posts = await Post.find()
      .sort({ createdAt: -1 })
      .populate('author', 'name avatar role')
      .populate('comments.author', 'name avatar');
    
    console.log('Found posts:', posts); // Debug log
    res.json(posts);
  } catch (error: any) {
    console.error('Post fetch error:', error);
    res.status(500).json({ 
      message: 'Error fetching posts', 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
});

// Get posts by user for profile display
router.get('/user/:userId', auth, async (req: AuthRequest, res) => {
  try {
    const posts = await Post.find({ author: req.params.userId })
      .sort({ createdAt: -1 })
      .populate('author', 'name avatar role')
      .populate('comments.author', 'name avatar');
    
    res.json(posts);
  } catch (error: any) {
    console.error('User posts fetch error:', error);
    res.status(500).json({ 
      message: 'Error fetching user posts', 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
});

// Like/Unlike post
router.post('/:postId/like', auth, async (req: AuthRequest, res) => {
  try {
    const post = await Post.findById(req.params.postId);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const userId = req.user!.id;
    const userObjectId = new mongoose.Types.ObjectId(userId);
    const likeIndex = post.likes.findIndex(id => id.toString() === userId);
    
    if (likeIndex > -1) {
      post.likes.splice(likeIndex, 1);
    } else {
      post.likes.push(userObjectId);
    }
    
    await post.save();
    res.json({ likes: post.likes.length, isLiked: likeIndex === -1 });
  } catch (error: any) {
    res.status(500).json({ message: 'Error updating like', error: error.message });
  }
});

// Add comment to post
router.post('/:postId/comment', auth, async (req: AuthRequest, res) => {
  try {
    const post = await Post.findById(req.params.postId);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    post.comments.push({
      author: new mongoose.Types.ObjectId(req.user!.id),
      content: req.body.content,
      createdAt: new Date()
    });
    
    await post.save();
    const populatedPost = await post.populate('comments.author', 'name avatar');
    res.json(populatedPost.comments);
  } catch (error: any) {
    res.status(500).json({ message: 'Error adding comment', error: error.message });
  }
});

// Delete post and remove from profile
router.delete('/:postId', auth, async (req: AuthRequest, res) => {
  try {
    const post = await Post.findById(req.params.postId);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Check if user owns the post
    if (post.author.toString() !== req.user!.id) {
      return res.status(403).json({ message: 'Not authorized to delete this post' });
    }

    // Remove from profile
    try {
      await PostProfileSyncService.removePostFromProfile(req.user!.id, post.content);
    } catch (profileError) {
      console.error('Error removing post from profile:', profileError);
    }

    await Post.findByIdAndDelete(req.params.postId);
    res.json({ message: 'Post deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ message: 'Error deleting post', error: error.message });
  }
});

// Bulk sync posts to profiles (admin route)
router.post('/admin/bulk-sync', auth, async (req: AuthRequest, res) => {
  try {
    // Check if user is admin (you might want to add proper admin middleware)
    const result = await PostProfileSyncService.bulkSyncPostsToProfiles();
    res.json({ message: 'Bulk sync completed', result });
  } catch (error: any) {
    res.status(500).json({ message: 'Error in bulk sync', error: error.message });
  }
});

// Get user posts for profile display (public endpoint)
router.get('/profile/:userId', async (req, res) => {
  try {
    const posts = await Post.find({ author: req.params.userId })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('author', 'name avatar role')
      .populate('comments.author', 'name avatar');
    
    res.json(posts);
  } catch (error: any) {
    console.error('Profile posts fetch error:', error);
    res.status(500).json({ 
      message: 'Error fetching profile posts', 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
});

export default router;
