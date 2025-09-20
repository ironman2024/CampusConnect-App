import cron from 'node-cron';
import ContentSeed from '../models/ContentSeed';
import Post from '../models/Post';
import Notification from '../models/Notification';

export class ContentSeedingService {
  static startScheduler() {
    // Check every hour for scheduled content
    cron.schedule('0 * * * *', async () => {
      await this.publishScheduledContent();
    });

    // Weekly discussion seeding
    cron.schedule('0 9 * * 1', async () => {
      await this.seedWeeklyDiscussions();
    });
  }

  static async scheduleContent(data: {
    institutionId: string;
    type: string;
    title: string;
    content: string;
    scheduledDate: Date;
    targetAudience: string[];
    createdBy: string;
  }) {
    const contentSeed = new ContentSeed(data);
    await contentSeed.save();
    return contentSeed;
  }

  static async publishScheduledContent() {
    const now = new Date();
    const scheduledContent = await ContentSeed.find({
      status: 'scheduled',
      scheduledDate: { $lte: now }
    });

    for (const content of scheduledContent) {
      try {
        await this.publishContent(content);
        content.status = 'published';
        content.publishedAt = now;
        await content.save();
      } catch (error) {
        console.error(`Failed to publish content ${content._id}:`, error);
      }
    }
  }

  private static async publishContent(content: any) {
    const post = new Post({
      author: content.createdBy,
      content: content.content,
      title: content.title,
      type: content.type,
      institutionId: content.institutionId,
      isSeeded: true,
      visibility: 'public'
    });

    await post.save();

    // Send notifications to target audience
    if (content.targetAudience.length > 0) {
      await this.notifyTargetAudience(content, post._id);
    }

    return post;
  }

  private static async notifyTargetAudience(content: any, postId: string) {
    const User = require('../models/User').default;
    const targetUsers = await User.find({
      role: { $in: content.targetAudience },
      institutionId: content.institutionId
    });

    const notifications = targetUsers.map((user: any) => ({
      recipient: user._id,
      type: 'community_update',
      title: content.title,
      message: `New ${content.type}: ${content.title}`,
      relatedId: postId,
      relatedModel: 'Post'
    }));

    await Notification.insertMany(notifications);
  }

  static async seedWeeklyDiscussions() {
    const discussionTopics = [
      "What's one skill you wish you had learned earlier in your career?",
      "Share a recent professional challenge and how you overcame it",
      "What industry trends are you most excited about?",
      "Best advice you'd give to someone starting in your field?",
      "How has remote work changed your industry?"
    ];

    const institutions = await ContentSeed.distinct('institutionId');
    
    for (const institutionId of institutions) {
      const randomTopic = discussionTopics[Math.floor(Math.random() * discussionTopics.length)];
      
      await this.scheduleContent({
        institutionId,
        type: 'discussion',
        title: 'Weekly Discussion',
        content: randomTopic,
        scheduledDate: new Date(),
        targetAudience: ['alumni', 'student'],
        createdBy: institutionId // System user
      });
    }
  }
}