import Post from '../models/Post';
import UserProfile from '../models/UserProfileNew';
import { Types } from 'mongoose';

export class PostProfileSyncService {
  /**
   * Sync a new post to user's profile
   */
  static async syncPostToProfile(userId: string, postData: {
    content: string;
    type: string;
    createdAt?: Date;
  }) {
    try {
      let userProfile = await UserProfile.findOne({ user: userId });
      
      if (!userProfile) {
        userProfile = new UserProfile({
          user: userId,
          department: '',
          yearOfGraduation: '',
          experiences: [],
          education: [],
          projects: [],
          posts: []
        });
      }
      
      // Add post to profile posts array
      const profilePost = {
        title: this.generatePostTitle(postData.type),
        content: postData.content,
        createdAt: postData.createdAt || new Date()
      };
      
      userProfile.posts.push(profilePost);
      
      // Keep only the latest 20 posts in profile
      if (userProfile.posts.length > 20) {
        userProfile.posts = userProfile.posts
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
          .slice(0, 20);
      }
      
      await userProfile.save();
      return userProfile;
    } catch (error) {
      console.error('Error syncing post to profile:', error);
      throw error;
    }
  }

  /**
   * Get user's dashboard posts for profile display
   */
  static async getUserDashboardPosts(userId: string, limit: number = 10) {
    try {
      const posts = await Post.find({ author: userId })
        .sort({ createdAt: -1 })
        .limit(limit)
        .populate('author', 'name avatar role')
        .select('content type image likes comments createdAt');
      
      return posts;
    } catch (error) {
      console.error('Error fetching user dashboard posts:', error);
      throw error;
    }
  }

  /**
   * Get combined profile data with dashboard posts
   */
  static async getProfileWithPosts(userId: string) {
    try {
      const [userProfile, dashboardPosts] = await Promise.all([
        UserProfile.findOne({ user: userId })
          .populate('user', 'name email avatar role bio skills linkedin github'),
        this.getUserDashboardPosts(userId)
      ]);

      return {
        profile: userProfile,
        dashboardPosts: dashboardPosts
      };
    } catch (error) {
      console.error('Error fetching profile with posts:', error);
      throw error;
    }
  }

  /**
   * Remove post from profile when dashboard post is deleted
   */
  static async removePostFromProfile(userId: string, postContent: string) {
    try {
      const userProfile = await UserProfile.findOne({ user: userId });
      
      if (userProfile) {
        userProfile.posts = userProfile.posts.filter(
          post => post.content !== postContent
        );
        await userProfile.save();
      }
      
      return userProfile;
    } catch (error) {
      console.error('Error removing post from profile:', error);
      throw error;
    }
  }

  /**
   * Generate appropriate title based on post type
   */
  private static generatePostTitle(type: string): string {
    const titleMap: { [key: string]: string } = {
      'general': 'General Update',
      'certificate': 'New Certificate',
      'project': 'Project Showcase',
      'achievement': 'Achievement Unlocked'
    };
    
    return titleMap[type] || 'Post Update';
  }

  /**
   * Bulk sync existing posts to profiles (for migration)
   */
  static async bulkSyncPostsToProfiles() {
    try {
      const posts = await Post.find()
        .populate('author', '_id')
        .sort({ createdAt: -1 });

      const userPostsMap = new Map<string, any[]>();

      // Group posts by user
      posts.forEach(post => {
        const userId = post.author._id.toString();
        if (!userPostsMap.has(userId)) {
          userPostsMap.set(userId, []);
        }
        userPostsMap.get(userId)!.push({
          title: this.generatePostTitle(post.type),
          content: post.content,
          createdAt: (post as any).createdAt || new Date()
        });
      });

      // Update each user's profile
      for (const [userId, userPosts] of userPostsMap) {
        let userProfile = await UserProfile.findOne({ user: userId });
        
        if (!userProfile) {
          userProfile = new UserProfile({
            user: userId,
            department: '',
            yearOfGraduation: '',
            experiences: [],
            education: [],
            projects: [],
            posts: []
          });
        }
        
        // Keep only the latest 20 posts
        userProfile.posts = userPosts.slice(0, 20);
        await userProfile.save();
      }

      console.log(`Synced posts for ${userPostsMap.size} users`);
      return { syncedUsers: userPostsMap.size };
    } catch (error) {
      console.error('Error in bulk sync:', error);
      throw error;
    }
  }
}

export default PostProfileSyncService;