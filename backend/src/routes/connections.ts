import express from 'express';
import auth from '../middleware/auth';
import Connection from '../models/Connection';
import User from '../models/User';

const router = express.Router();

// Send connection request with commitment
router.post('/request', auth, async (req: any, res) => {
  try {
    const { recipientId, connectionType, commitment, mutualValue } = req.body;
    console.log('Creating connection request:', { requester: req.user.id, recipientId, connectionType, commitment });
    
    // Validate recipient exists
    const recipient = await User.findById(recipientId);
    if (!recipient) {
      return res.status(400).json({ 
        success: false, 
        error: 'Recipient user not found'
      });
    }
    
    // Check for existing connection
    const existingConnection = await Connection.findOne({
      requester: req.user.id,
      recipient: recipientId
    });
    
    if (existingConnection) {
      return res.status(400).json({ 
        success: false, 
        error: 'Connection request already exists',
        existingStatus: existingConnection.status
      });
    }
    
    const connection = new Connection({
      requester: req.user.id,
      recipient: recipientId,
      connectionType,
      commitment,
      mutualValue,
      aiCompatibilityScore: Math.floor(Math.random() * 20) + 80 // Mock AI score
    });

    await connection.save();
    console.log('Connection saved:', connection._id);
    
    await connection.populate('requester recipient', 'name email profilePicture');

    res.json({ success: true, data: connection });
  } catch (error: any) {
    console.error('Error creating connection:', error);
    if (error.code === 11000) {
      res.status(400).json({ success: false, error: 'Connection request already exists' });
    } else {
      res.status(500).json({ success: false, error: error.message });
    }
  }
});

// Get user's connections
router.get('/', auth, async (req: any, res) => {
  try {
    const connections = await Connection.find({
      $or: [{ requester: req.user.id }, { recipient: req.user.id }]
    })
    .populate('requester recipient', 'name email profilePicture')
    .sort({ createdAt: -1 });

    res.json({ success: true, data: connections });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

// Accept/decline connection
router.patch('/:connectionId/respond', auth, async (req: any, res) => {
  try {
    const { status } = req.body; // 'accepted' or 'declined'
    
    const connection = await Connection.findByIdAndUpdate(
      req.params.connectionId,
      { 
        status,
        acceptedAt: status === 'accepted' ? new Date() : undefined
      },
      { new: true }
    ).populate('requester recipient', 'name email profilePicture');

    res.json({ success: true, data: connection });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

// Mark commitment as fulfilled
router.patch('/:connectionId/fulfill', auth, async (req: any, res) => {
  try {
    const connection = await Connection.findByIdAndUpdate(
      req.params.connectionId,
      { 
        status: 'fulfilled',
        fulfilledAt: new Date()
      },
      { new: true }
    ).populate('requester recipient', 'name email profilePicture');

    res.json({ success: true, data: connection });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

// Debug endpoint to check current user
router.get('/debug/user', auth, async (req: any, res) => {
  try {
    console.log('🔍 Debug - Current user:', req.user);
    res.json({ 
      success: true, 
      user: req.user,
      message: 'User authenticated successfully'
    });
  } catch (error) {
    console.error('❌ Debug error:', error);
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

// Get pending connection requests for current user
router.get('/pending', auth, async (req: any, res) => {
  try {
    console.log('Fetching pending requests for user:', req.user.id);
    
    const pendingRequests = await Connection.find({
      recipient: req.user.id,
      status: 'pending'
    })
    .populate('requester', 'name email profilePicture')
    .sort({ createdAt: -1 });

    console.log('Found pending requests:', pendingRequests.length);
    res.json({ success: true, data: pendingRequests });
  } catch (error) {
    console.error('Error fetching pending requests:', error);
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

// Get sent connection requests
router.get('/sent', auth, async (req: any, res) => {
  try {
    const sentRequests = await Connection.find({
      requester: req.user.id
    })
    .populate('recipient', 'name email profilePicture')
    .sort({ createdAt: -1 });

    res.json({ success: true, data: sentRequests });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

// Delete connection (for testing)
router.delete('/:connectionId', auth, async (req: any, res) => {
  try {
    await Connection.findByIdAndDelete(req.params.connectionId);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

// Clear all connections for user (for testing)
router.delete('/clear/all', auth, async (req: any, res) => {
  try {
    await Connection.deleteMany({
      $or: [{ requester: req.user.id }, { recipient: req.user.id }]
    });
    res.json({ success: true, message: 'All connections cleared' });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

export default router;