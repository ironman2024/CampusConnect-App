import AlumniChannel from '../models/AlumniChannel';
import BulkMessage from '../models/BulkMessage';
import ChannelMessage from '../models/ChannelMessage';
import User from '../models/User';
import Notification from '../models/Notification';
import emailService from './emailService';
import logger from './logger';

class CommunicationService {
  // Create alumni channel
  async createAlumniChannel(channelData: any, creatorId: string) {
    const channel = new AlumniChannel({
      ...channelData,
      createdBy: creatorId,
      admins: [creatorId],
      members: [creatorId]
    });

    await channel.save();
    await this.populateChannelMembers(channel._id);
    return channel;
  }

  // Auto-populate channel members based on criteria
  async populateChannelMembers(channelId: string) {
    const channel = await AlumniChannel.findById(channelId);
    if (!channel) throw new Error('Channel not found');

    // Always include the creator as a member
    const memberIds = [channel.createdBy];

    const query: any = {};
    
    if (channel.criteria.graduationYear) {
      query.graduationYear = channel.criteria.graduationYear;
    }
    if (channel.criteria.department) {
      query.department = channel.criteria.department;
    }
    if (channel.criteria.industry) {
      query.industry = channel.criteria.industry;
    }
    if (channel.criteria.location) {
      query.location = channel.criteria.location;
    }

    // Only search for other users if there are criteria
    if (Object.keys(query).length > 0) {
      const eligibleUsers = await User.find(query).select('_id');
      memberIds.push(...eligibleUsers.map(user => user._id));
    }
    
    await AlumniChannel.findByIdAndUpdate(channelId, {
      $set: { members: memberIds }
    });

    return memberIds.length;
  }

  // Send message to channel
  async sendChannelMessage(channelId: string, senderId: string, content: string, type = 'text') {
    const channel = await AlumniChannel.findById(channelId);
    if (!channel) throw new Error('Channel not found');

    if (!channel.members.some(memberId => memberId.toString() === senderId)) {
      throw new Error('User not a member of this channel');
    }

    const message = new ChannelMessage({
      channel: channelId,
      sender: senderId,
      content,
      type
    });

    await message.save();
    await message.populate('sender', 'name avatar');

    return message;
  }

  // Create and send bulk message
  async createBulkMessage(messageData: any, senderId: string) {
    const bulkMessage = new BulkMessage({
      ...messageData,
      sender: senderId
    });

    await bulkMessage.save();

    if (messageData.scheduledAt && new Date(messageData.scheduledAt) > new Date()) {
      bulkMessage.status = 'scheduled';
      await bulkMessage.save();
    } else {
      await this.sendBulkMessage(bulkMessage._id);
    }

    return bulkMessage;
  }

  // Send bulk message
  async sendBulkMessage(bulkMessageId: string) {
    const bulkMessage = await BulkMessage.findById(bulkMessageId);
    if (!bulkMessage) throw new Error('Bulk message not found');

    try {
      const recipients = await this.getRecipients(bulkMessage.recipients);
      
      // Create notifications
      const notifications = recipients.map(userId => ({
        recipient: userId,
        type: bulkMessage.type === 'newsletter' ? 'general' as const : 'general' as const,
        title: bulkMessage.title,
        message: bulkMessage.content.substring(0, 200) + (bulkMessage.content.length > 200 ? '...' : ''),
        metadata: { bulkMessageId: bulkMessage._id }
      }));

      await Notification.insertMany(notifications);

      // Send emails for newsletters and announcements
      if (['newsletter', 'announcement'].includes(bulkMessage.type)) {
        await this.sendBulkEmails(recipients, bulkMessage);
      }

      bulkMessage.status = 'sent';
      bulkMessage.sentAt = new Date();
      bulkMessage.deliveryStats.totalRecipients = recipients.length;
      bulkMessage.deliveryStats.delivered = recipients.length;
      await bulkMessage.save();

      logger.info(`Bulk message sent to ${recipients.length} recipients`);
      return bulkMessage;
    } catch (error) {
      bulkMessage.status = 'failed';
      await bulkMessage.save();
      throw error;
    }
  }

  // Get recipients based on criteria
  private async getRecipients(recipients: any): Promise<string[]> {
    const userIds = new Set<string>();

    // Add direct users
    if (recipients.users?.length) {
      recipients.users.forEach((id: string) => userIds.add(id));
    }

    // Add channel members
    if (recipients.channels?.length) {
      const channels = await AlumniChannel.find({ _id: { $in: recipients.channels } });
      channels.forEach(channel => {
        channel.members.forEach(memberId => userIds.add(memberId.toString()));
      });
    }

    // Add users matching criteria
    if (recipients.criteria) {
      const query: any = {};
      
      if (recipients.criteria.userType?.length) {
        query.userType = { $in: recipients.criteria.userType };
      }
      if (recipients.criteria.graduationYear?.length) {
        query.graduationYear = { $in: recipients.criteria.graduationYear };
      }
      if (recipients.criteria.department?.length) {
        query.department = { $in: recipients.criteria.department };
      }

      const users = await User.find(query).select('_id');
      users.forEach(user => userIds.add(user._id.toString()));
    }

    return Array.from(userIds);
  }

  // Send bulk emails
  private async sendBulkEmails(userIds: string[], bulkMessage: any) {
    const users = await User.find({ _id: { $in: userIds } }).select('email name');
    
    const emailPromises = users.map(user => 
      emailService.sendBulkEmail(user.email, user.name, bulkMessage.title, bulkMessage.content)
    );

    await Promise.allSettled(emailPromises);
  }

  // Get channel messages
  async getChannelMessages(channelId: string, userId: string, page = 1, limit = 50) {
    const channel = await AlumniChannel.findById(channelId);
    if (!channel || !channel.members.includes(userId as any)) {
      throw new Error('Access denied');
    }

    const messages = await ChannelMessage.find({ channel: channelId })
      .populate('sender', 'name avatar')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    return messages.reverse();
  }

  // Mark channel messages as read
  async markChannelMessagesRead(channelId: string, userId: string) {
    await ChannelMessage.updateMany(
      { 
        channel: channelId,
        readBy: { $ne: userId }
      },
      { $addToSet: { readBy: userId } }
    );
  }
}

export default new CommunicationService();