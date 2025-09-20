import express from 'express';
import auth from '../middleware/auth';
import Message from '../models/Message';
import User from '../models/User';
import mongoose from 'mongoose';

interface AuthRequest extends express.Request {
  user?: {
    id: string;
    _id: string;
  };
}

const router = express.Router();

// Get all conversations for current user
router.get('/conversations', auth, async (req: AuthRequest, res) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user?.id);
    console.log('Fetching conversations for user:', userId);
    
    const conversations = await Message.aggregate([
      {
        $match: {
          $or: [{ sender: userId }, { recipient: userId }]
        }
      },
      {
        $sort: { createdAt: -1 }
      },
      {
        $group: {
          _id: {
            $cond: [
              { $eq: ['$sender', userId] },
              '$recipient',
              '$sender'
            ]
          },
          lastMessage: { $first: '$$ROOT' },
          messages: { $push: '$$ROOT' }
        }
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'otherUser'
        }
      },
      {
        $unwind: '$otherUser'
      },
      {
        $lookup: {
          from: 'users',
          localField: 'messages.sender',
          foreignField: '_id',
          as: 'senderDetails'
        }
      },
      {
        $project: {
          otherUser: {
            _id: 1,
            name: 1,
            avatar: 1,
            role: 1
          },
          lastMessage: 1,
          messages: {
            $map: {
              input: '$messages',
              as: 'msg',
              in: {
                _id: '$$msg._id',
                content: '$$msg.content',
                createdAt: '$$msg.createdAt',
                sender: {
                  $arrayElemAt: [
                    {
                      $filter: {
                        input: '$senderDetails',
                        cond: { $eq: ['$$this._id', '$$msg.sender'] }
                      }
                    },
                    0
                  ]
                }
              }
            }
          }
        }
      }
    ]);

    console.log('Found conversations:', conversations.length);
    console.log('Conversations data:', JSON.stringify(conversations, null, 2));
    res.json(conversations);
  } catch (error) {
    console.error('Error fetching conversations:', error);
    res.status(500).json({ message: 'Error fetching conversations', error });
  }
});

// Send a message (Instagram-style)
router.post('/', auth, async (req: AuthRequest, res) => {
  try {
    const { recipientId, content, messageType = 'text', replyTo } = req.body;
    
    const message = new Message({
      sender: new mongoose.Types.ObjectId(req.user?.id),
      recipient: new mongoose.Types.ObjectId(recipientId),
      content,
      messageType,
      replyTo: replyTo ? new mongoose.Types.ObjectId(replyTo) : undefined,
      read: false
    });
    
    await message.save();
    const populatedMessage = await Message.findById(message._id)
      .populate('sender', 'name avatar')
      .populate('recipient', 'name avatar')
      .populate('replyTo');
    
    // Send real-time message via Socket.IO
    try {
      const { getIO } = require('../index');
      const io = getIO();
      io.to(recipientId).emit('new_message', populatedMessage);
      io.to(req.user?.id).emit('message_sent', populatedMessage);
    } catch (error) {
      console.log('Socket not available, message saved to DB only');
    }
    
    res.json(populatedMessage);
  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({ message: 'Error sending message', error });
  }
});

// Legacy send route
router.post('/send', auth, async (req: AuthRequest, res) => {
  try {
    const { recipientId, content } = req.body;
    
    const message = new Message({
      sender: new mongoose.Types.ObjectId(req.user?.id),
      recipient: new mongoose.Types.ObjectId(recipientId),
      content,
      read: false
    });
    
    await message.save();
    const populatedMessage = await Message.findById(message._id)
      .populate('sender', 'name avatar')
      .populate('recipient', 'name avatar');
    
    try {
      const { getIO } = require('../index');
      const io = getIO();
      io.to(recipientId).emit('new_message', populatedMessage);
      io.to(req.user?.id).emit('message_sent', populatedMessage);
    } catch (error) {
      console.log('Socket not available, message saved to DB only');
    }
    
    res.json(populatedMessage);
  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({ message: 'Error sending message', error });
  }
});

// Add reaction to message
router.post('/:messageId/react', auth, async (req: AuthRequest, res) => {
  try {
    const { messageId } = req.params;
    const { emoji } = req.body;
    const userId = new mongoose.Types.ObjectId(req.user?.id);
    
    const message = await Message.findById(messageId);
    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }
    
    // Remove existing reaction from this user
    message.reactions = message.reactions.filter(r => !r.user.equals(userId));
    
    // Add new reaction
    if (emoji) {
      message.reactions.push({ user: userId, emoji });
    }
    
    await message.save();
    const populatedMessage = await Message.findById(messageId)
      .populate('reactions.user', 'name');
    
    res.json(populatedMessage);
  } catch (error) {
    console.error('Error adding reaction:', error);
    res.status(500).json({ message: 'Error adding reaction', error });
  }
});

// Get messages between two users (Instagram-style)
router.get('/:userId', auth, async (req: AuthRequest, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user?.id;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;
    
    const messages = await Message.find({
      $or: [
        { sender: new mongoose.Types.ObjectId(currentUserId), recipient: new mongoose.Types.ObjectId(userId) },
        { sender: new mongoose.Types.ObjectId(userId), recipient: new mongoose.Types.ObjectId(currentUserId) }
      ]
    })
    .populate('sender', 'name avatar')
    .populate('recipient', 'name avatar')
    .populate('replyTo')
    .populate('reactions.user', 'name')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
    
    res.json(messages.reverse());
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ message: 'Error fetching messages', error });
  }
});

// Legacy route for backward compatibility
router.get('/conversation/:userId', auth, async (req: AuthRequest, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user?.id;
    
    const messages = await Message.find({
      $or: [
        { sender: new mongoose.Types.ObjectId(currentUserId), recipient: new mongoose.Types.ObjectId(userId) },
        { sender: new mongoose.Types.ObjectId(userId), recipient: new mongoose.Types.ObjectId(currentUserId) }
      ]
    })
    .populate('sender', 'name avatar')
    .populate('recipient', 'name avatar')
    .sort({ createdAt: 1 });
    
    res.json(messages);
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ message: 'Error fetching messages', error });
  }
});

// Mark messages as read
router.patch('/read/:userId', auth, async (req: AuthRequest, res) => {
  try {
    const { userId } = req.params;
    
    await Message.updateMany(
      { 
        sender: new mongoose.Types.ObjectId(userId), 
        recipient: new mongoose.Types.ObjectId(req.user?.id), 
        read: false 
      },
      { read: true }
    );
    
    res.json({ message: 'Messages marked as read' });
  } catch (error) {
    console.error('Error marking messages as read:', error);
    res.status(500).json({ message: 'Error marking messages as read', error });
  }
});

export default router;