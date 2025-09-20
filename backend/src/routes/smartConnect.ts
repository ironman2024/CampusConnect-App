import express from 'express';
import { SmartConnectService } from '../services/SmartConnectService';
import { RequestManagementService } from '../services/RequestManagementService';
import auth from '../middleware/auth';

const router = express.Router();

// Get AI-powered networking recommendations
router.get('/recommendations', auth, async (req: any, res) => {
  try {
    const recommendations = await SmartConnectService.generateRecommendations(req.user.id);
    res.json({ success: true, data: recommendations });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as any).message });
  }
});

// Create micro-community
router.post('/micro-community', auth, async (req: any, res) => {
  try {
    const { topic, memberIds } = req.body;
    const community = await SmartConnectService.createMicroCommunity(topic, memberIds);
    res.json({ success: true, data: community });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as any).message });
  }
});

// Get unified requests dashboard
router.get('/requests', auth, async (req: any, res) => {
  try {
    const requests = await RequestManagementService.getUnifiedRequests(req.user.id);
    res.json({ success: true, data: requests });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as any).message });
  }
});

// Create connection request
router.post('/requests/connection', auth, async (req: any, res) => {
  try {
    const request = await RequestManagementService.createConnectionRequest({
      from: req.user.id,
      ...req.body
    });
    res.json({ success: true, data: request });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as any).message });
  }
});

// Create collaboration request
router.post('/requests/collaboration', auth, async (req: any, res) => {
  try {
    const request = await RequestManagementService.createCollaborationRequest({
      from: req.user.id,
      ...req.body
    });
    res.json({ success: true, data: request });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as any).message });
  }
});

// Create mentorship request
router.post('/requests/mentorship', auth, async (req: any, res) => {
  try {
    const request = await RequestManagementService.createMentorshipRequest({
      from: req.user.id,
      ...req.body
    });
    res.json({ success: true, data: request });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as any).message });
  }
});

// Respond to request
router.patch('/requests/:id/respond', auth, async (req: any, res) => {
  try {
    const { type, response } = req.body;
    await RequestManagementService.respondToRequest(req.params.id, type, response);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as any).message });
  }
});

// Search requests by tags
router.get('/requests/search', auth, async (req: any, res) => {
  try {
    const { tags } = req.query;
    const tagArray = Array.isArray(tags) ? tags as string[] : [tags as string];
    const requests = await RequestManagementService.getRequestsByTags(tagArray.filter(Boolean));
    res.json({ success: true, data: requests });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as any).message });
  }
});

export default router;