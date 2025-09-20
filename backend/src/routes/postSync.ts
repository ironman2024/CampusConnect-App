import express from 'express';
import auth from '../middleware/auth';
import PostProfileSyncService from '../services/PostProfileSyncService';
import Post from '../models/Post';
import { AuthRequest } from '../types/auth';

const router = express.Router();

// Manual sync endpoint for individual users
router.post('/sync-user/:userId', auth, async (req: AuthRequest, res) => {
  try {
    const { userId } = req.params;
    
    // Get user's posts
    const posts = await Post.find({ author: userId }).sort({ createdAt: -1 });
    
    // Sync each post to profile
    for (const post of posts) {
      await PostProfileSyncService.syncPostToProfile(userId, {
        content: post.content,
        type: post.type,
        createdAt: (post as any).createdAt || new Date()
      });
    }
    
    res.json({ 
      message: `Synced ${posts.length} posts for user ${userId}`,
      syncedPosts: posts.length
    });
  } catch (error: any) {
    console.error('User sync error:', error);
    res.status(500).json({ message: 'Error syncing user posts', error: error.message });
  }
});

// Bulk sync all posts to profiles
router.post('/bulk-sync', auth, async (req: AuthRequest, res) => {
  try {
    const result = await PostProfileSyncService.bulkSyncPostsToProfiles();
    res.json({ 
      message: 'Bulk sync completed successfully',
      result
    });
  } catch (error: any) {
    console.error('Bulk sync error:', error);
    res.status(500).json({ message: 'Error in bulk sync', error: error.message });
  }
});

// Get sync status for a user
router.get('/status/:userId', auth, async (req: AuthRequest, res) => {
  try {
    const { userId } = req.params;
    
    const [posts, profileData] = await Promise.all([
      Post.countDocuments({ author: userId }),
      PostProfileSyncService.getProfileWithPosts(userId)
    ]);
    
    res.json({
      totalPosts: posts,
      profilePosts: profileData.profile?.posts?.length || 0,
      dashboardPosts: profileData.dashboardPosts?.length || 0,
      syncStatus: posts === (profileData.dashboardPosts?.length || 0) ? 'synced' : 'needs_sync'
    });
  } catch (error: any) {
    console.error('Sync status error:', error);
    res.status(500).json({ message: 'Error checking sync status', error: error.message });
  }
});

export default router;