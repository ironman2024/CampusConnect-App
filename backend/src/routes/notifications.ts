import express from 'express';
import auth from '../middleware/auth';
import Connection from '../models/Connection';

const router = express.Router();

// Get notifications (connection requests)
router.get('/', auth, async (req: any, res) => {
  try {
    const notifications = await Connection.find({
      recipient: req.user.id,
      status: 'pending'
    })
    .populate('requester', 'name profilePicture')
    .sort({ createdAt: -1 });

    res.json({ success: true, data: notifications });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

export default router;