import express from 'express';
import mongoose from 'mongoose';
import Communication from '../models/Communication';
import auth from '../middleware/auth';

const router = express.Router();

// Get all communications
router.get('/channels', auth, async (req: any, res) => {
  try {
    const communications = await Communication.find({
      recipients: req.user._id
    })
      .populate('sender', 'name email avatar')
      .sort({ sentAt: -1 })
      .limit(20);
    
    res.json(communications);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching communications', error });
  }
});

// Send communication
router.post('/send', auth, async (req: any, res) => {
  try {
    const { recipients, subject, message, type } = req.body;
    
    const communication = new Communication({
      sender: req.user._id,
      recipients: Array.isArray(recipients) ? recipients : [recipients],
      subject,
      message,
      type: type || 'email'
    });
    
    await communication.save();
    
    res.status(201).json(communication);
  } catch (error) {
    res.status(500).json({ message: 'Error sending communication', error });
  }
});

// Get sent communications
router.get('/sent', auth, async (req: any, res) => {
  try {
    const communications = await Communication.find({
      sender: req.user._id
    })
      .populate('recipients', 'name email avatar')
      .sort({ sentAt: -1 })
      .limit(20);
    
    res.json(communications);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching sent communications', error });
  }
});

// Get communication by ID
router.get('/:id', auth, async (req: any, res) => {
  try {
    const communication = await Communication.findById(req.params.id)
      .populate('sender', 'name email avatar')
      .populate('recipients', 'name email avatar');
    
    if (!communication) {
      return res.status(404).json({ message: 'Communication not found' });
    }
    
    // Check if user is sender or recipient
    const isAuthorized = communication.sender._id.toString() === req.user._id.toString() ||
                        communication.recipients.some((r: any) => r._id.toString() === req.user._id.toString());
    
    if (!isAuthorized) {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    res.json(communication);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching communication', error });
  }
});

export default router;