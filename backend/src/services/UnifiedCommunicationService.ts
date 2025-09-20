import Message from '../models/Message';
import Chat from '../models/Chat';
import BulkMessage from '../models/BulkMessage';
import Notification from '../models/Notification';

export interface ChatThread {
  id: string;
  participants: string[];
  lastMessage: {
    content: string;
    sender: string;
    timestamp: Date;
  };
  unreadCount: number;
  type: 'direct' | 'group' | 'announcement';
}

export interface CommunicationStats {
  totalChats: number;
  unreadMessages: number;
  sentMessages: number;
  broadcastsSent: number;
}

export class UnifiedCommunicationService {
  static async getChatThreads(userId: string): Promise<ChatThread[]> {
    const chats = await Chat.find({
      participants: userId
    }).populate('lastMessage').sort({ updatedAt: -1 });

    return chats.map((chat: any) => ({
      id: chat._id.toString(),
      participants: chat.participants.map((p: any) => p.toString()),
      lastMessage: {
        content: chat.lastMessage?.content || '',
        sender: chat.lastMessage?.sender?.toString() || '',
        timestamp: chat.lastMessage?.createdAt || chat.createdAt
      },
      unreadCount: chat.unreadCount?.[userId] || 0,
      type: chat.type || 'direct'
    }));
  }

  static async sendMessage(data: {
    chatId?: string;
    recipients: string[];
    content: string;
    sender: string;
    type?: 'text' | 'image' | 'file';
  }): Promise<any> {
    let chat;
    
    if (data.chatId) {
      chat = await Chat.findById(data.chatId);
    } else {
      chat = await Chat.create({
        participants: [data.sender, ...data.recipients],
        type: data.recipients.length > 1 ? 'group' : 'direct',
        createdAt: new Date()
      });
    }

    if (!chat) throw new Error('Chat not found');

    const message = await Message.create({
      chat: chat._id,
      sender: data.sender,
      content: data.content,
      type: data.type || 'text',
      createdAt: new Date()
    });

    await Chat.findByIdAndUpdate(chat._id, {
      lastMessage: message._id,
      updatedAt: new Date()
    });

    return { chat, message };
  }

  static async sendBroadcast(data: {
    sender: string;
    recipients: string[];
    subject: string;
    content: string;
    type: 'email' | 'notification' | 'both';
  }): Promise<any> {
    const broadcast = await BulkMessage.create({
      sender: data.sender,
      recipients: data.recipients,
      subject: data.subject,
      content: data.content,
      type: data.type,
      sentAt: new Date()
    });

    if (data.type === 'notification' || data.type === 'both') {
      const notifications = data.recipients.map(recipient => ({
        recipient,
        title: data.subject,
        message: data.content,
        type: 'broadcast',
        createdAt: new Date()
      }));
      
      await Notification.insertMany(notifications);
    }

    return broadcast;
  }

  static async getCommunicationStats(userId: string): Promise<CommunicationStats> {
    const [totalChats, unreadMessages, sentMessages, broadcastsSent] = await Promise.all([
      Chat.countDocuments({ participants: userId }),
      Message.countDocuments({ 
        chat: { $in: await Chat.find({ participants: userId }).select('_id') },
        sender: { $ne: userId },
        readBy: { $ne: userId }
      }),
      Message.countDocuments({ sender: userId }),
      BulkMessage.countDocuments({ sender: userId })
    ]);

    return {
      totalChats,
      unreadMessages,
      sentMessages,
      broadcastsSent
    };
  }

  static async getMessages(chatId: string, page: number = 1, limit: number = 50): Promise<any[]> {
    const skip = (page - 1) * limit;
    
    return await Message.find({ chat: chatId })
      .populate('sender', 'name avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);
  }

  static async markAsRead(chatId: string, userId: string): Promise<void> {
    await Message.updateMany(
      { chat: chatId, sender: { $ne: userId } },
      { $addToSet: { readBy: userId } }
    );
  }
}