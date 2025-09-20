import mongoose from 'mongoose';
import Post from '../models/Post';
import UserProfile from '../models/UserProfileNew';
import PostProfileSyncService from '../services/PostProfileSyncService';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/campus-connect';

async function syncPostsToProfiles() {
  try {
    console.log('🔄 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    console.log('🔄 Starting bulk sync of posts to profiles...');
    const result = await PostProfileSyncService.bulkSyncPostsToProfiles();
    
    console.log('✅ Bulk sync completed successfully!');
    console.log(`📊 Synced posts for ${result.syncedUsers} users`);

    // Also ensure all posts are properly tracked
    const totalPosts = await Post.countDocuments();
    console.log(`📝 Total posts in database: ${totalPosts}`);

    const postsWithAuthors = await Post.find().populate('author', 'name email').limit(5);
    console.log('📋 Sample posts:');
    postsWithAuthors.forEach((post, index) => {
      console.log(`  ${index + 1}. "${post.content.substring(0, 50)}..." by ${(post.author as any)?.name || 'Unknown'}`);
    });

  } catch (error) {
    console.error('❌ Error during sync:', error);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
    process.exit(0);
  }
}

// Run the sync
syncPostsToProfiles();