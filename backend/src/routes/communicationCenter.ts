import express from 'express';
import { UnifiedCommunicationService } from '../services/UnifiedCommunicationService';
import auth from '../middleware/auth';

const router = express.Router();

// Get all chat threads
router.get('/chats', auth, async (req: any, res) => {
  try {
    const threads = await UnifiedCommunicationService.getChatThreads(req.user.id);
    res.json({ success: true, data: threads });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

// Get messages for a specific chat
router.get('/chats/:chatId/messages', auth, async (req: any, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const messages = await UnifiedCommunicationService.getMessages(
      req.params.chatId, 
      parseInt(page as string), 
      parseInt(limit as string)
    );
    res.json({ success: true, data: messages });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

// Send direct message
router.post('/messages', auth, async (req: any, res) => {
  try {
    const result = await UnifiedCommunicationService.sendMessage({
      sender: req.user.id,
      ...req.body
    });
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

// Send broadcast message
router.post('/broadcast', auth, async (req: any, res) => {
  try {
    const broadcast = await UnifiedCommunicationService.sendBroadcast({
      sender: req.user.id,
      ...req.body
    });
    res.json({ success: true, data: broadcast });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

// Mark messages as read
router.patch('/chats/:chatId/read', auth, async (req: any, res) => {
  try {
    await UnifiedCommunicationService.markAsRead(req.params.chatId, req.user.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

// Get communication statistics
router.get('/stats', auth, async (req: any, res) => {
  try {
    const stats = await UnifiedCommunicationService.getCommunicationStats(req.user.id);
    res.json({ success: true, data: stats });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

// Get connections with commitment tags
router.get('/connections', auth, async (req: any, res) => {
  try {
    const Connection = require('../models/Connection').default;
    const connections = await Connection.find({
      $or: [{ requester: req.user.id }, { recipient: req.user.id }],
      status: { $in: ['accepted', 'fulfilled'] }
    })
    .populate('requester recipient', 'name email profilePicture')
    .sort({ acceptedAt: -1 });
    
    res.json({ success: true, data: connections });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

export default router;