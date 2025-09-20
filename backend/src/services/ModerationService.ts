import ModerationQueue from '../models/ModerationQueue';
import User from '../models/User';
import Post from '../models/Post';

export class ModerationService {
  static async flagContent(itemType: string, itemId: string, reason: string, reportedBy?: string) {
    const priority = this.calculatePriority(reason);
    const autoFlagged = !reportedBy;

    const moderationItem = new ModerationQueue({
      itemType,
      itemId,
      reportedBy,
      reason,
      priority,
      autoFlagged
    });

    await moderationItem.save();
    
    if (priority === 'urgent') {
      await this.notifyModerators(moderationItem);
    }

    return moderationItem;
  }

  static async reviewItem(itemId: string, moderatorId: string, action: 'approve' | 'reject', notes?: string) {
    const item = await ModerationQueue.findById(itemId);
    if (!item) throw new Error('Moderation item not found');

    item.status = action === 'approve' ? 'approved' : 'rejected';
    item.moderatorId = moderatorId as any;
    item.moderatorNotes = notes;
    item.reviewedAt = new Date();
    
    await item.save();

    // Apply moderation action
    await this.applyModerationAction(item, action);

    return item;
  }

  static async autoModerate(content: string, userId: string) {
    const spamScore = this.calculateSpamScore(content);
    const userTrustScore = await this.getUserTrustScore(userId);

    if (spamScore > 0.8 || userTrustScore < 0.3) {
      return await this.flagContent('post', '', 'Auto-detected spam/inappropriate content');
    }

    return null;
  }

  static async getModerationQueue(status?: string, priority?: string) {
    const query: any = {};
    if (status) query.status = status;
    if (priority) query.priority = priority;

    return await ModerationQueue.find(query)
      .populate('reportedBy', 'name email')
      .populate('moderatorId', 'name')
      .sort({ priority: -1, createdAt: -1 });
  }

  private static calculatePriority(reason: string): string {
    const urgentKeywords = ['harassment', 'spam', 'inappropriate', 'abuse'];
    const highKeywords = ['misleading', 'offensive', 'violation'];
    
    const lowerReason = reason.toLowerCase();
    
    if (urgentKeywords.some(keyword => lowerReason.includes(keyword))) {
      return 'urgent';
    }
    if (highKeywords.some(keyword => lowerReason.includes(keyword))) {
      return 'high';
    }
    return 'medium';
  }

  private static async notifyModerators(item: any) {
    const moderators = await User.find({ role: 'admin' });
    const Notification = require('../models/Notification').default;

    const notifications = moderators.map(mod => ({
      recipient: mod._id,
      type: 'moderation_alert',
      title: 'Urgent Moderation Required',
      message: `${item.itemType} flagged for: ${item.reason}`,
      relatedId: item._id,
      relatedModel: 'ModerationQueue'
    }));

    await Notification.insertMany(notifications);
  }

  private static async applyModerationAction(item: any, action: string) {
    if (action === 'reject') {
      switch (item.itemType) {
        case 'post':
          await Post.findByIdAndUpdate(item.itemId, { status: 'hidden' });
          break;
        case 'user':
          await User.findByIdAndUpdate(item.itemId, { status: 'suspended' });
          break;
      }
    }
  }

  private static calculateSpamScore(content: string): number {
    const spamIndicators = [
      /\b(buy now|click here|limited time|act fast)\b/gi,
      /\b(free money|easy money|guaranteed)\b/gi,
      /(.)\1{4,}/g, // Repeated characters
      /[A-Z]{5,}/g  // Excessive caps
    ];

    let score = 0;
    spamIndicators.forEach(pattern => {
      const matches = content.match(pattern);
      if (matches) score += matches.length * 0.2;
    });

    return Math.min(score, 1);
  }

  private static async getUserTrustScore(userId: string): Promise<number> {
    const user = await User.findById(userId);
    if (!user) return 0;

    // Simple trust score based on reputation and activity
    const reputationScore = Math.min(user.reputation / 100, 1);
    const activityScore = user.messageCount > 10 ? 1 : user.messageCount / 10;
    
    return (reputationScore + activityScore) / 2;
  }
}