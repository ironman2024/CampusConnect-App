import express from 'express';
import auth from '../middleware/auth';
import FundraisingCampaign from '../models/FundraisingCampaign';
import Donation from '../models/Donation';
import FundraisingService from '../services/FundraisingService';
import PaymentService from '../services/PaymentService';

const router = express.Router();

// Get all campaigns
router.get('/campaigns', async (req, res) => {
  try {
    const { status = 'active', category } = req.query;
    const query: any = { status };
    if (category) query.category = category;

    const campaigns = await FundraisingCampaign.find(query)
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 });
    
    res.json({ campaigns });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Create campaign (anyone can create campaigns)
router.post('/campaigns', auth, async (req: any, res) => {
  try {
    const campaign = new FundraisingCampaign({
      ...req.body,
      createdBy: req.user.id,
      status: 'active'
    });
    
    await campaign.save();
    await campaign.populate('createdBy', 'name');
    
    res.status(201).json(campaign);
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
});

// Get campaign details
router.get('/campaigns/:campaignId', async (req, res) => {
  try {
    const campaign = await FundraisingCampaign.findById(req.params.campaignId)
      .populate('createdBy', 'name');
    
    if (!campaign) {
      return res.status(404).json({ message: 'Campaign not found' });
    }
    
    res.json(campaign);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Get campaign analytics
router.get('/campaigns/:campaignId/analytics', auth, async (req: any, res) => {
  try {
    const analytics = await FundraisingService.getCampaignAnalytics(req.params.campaignId);
    res.json(analytics);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Create Razorpay order
router.post('/donate/order', auth, async (req: any, res) => {
  try {
    const { campaignId, amount } = req.body;
    
    const order = await PaymentService.createPaymentIntent(
      amount,
      'INR',
      { campaignId, userId: req.user._id }
    );
    
    res.json(order);
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
});

// Process donation
router.post('/donate', auth, async (req: any, res) => {
  try {
    const { campaignId, amount, paymentId, orderId, signature, isAnonymous, message } = req.body;
    
    // Verify payment with Razorpay
    const paymentResult = await PaymentService.confirmPayment(paymentId, orderId, signature);
    
    if (paymentResult.status === 'succeeded') {
      const donation = await FundraisingService.processDonation({
        donor: req.user._id,
        campaign: campaignId,
        amount,
        paymentMethod: 'razorpay',
        paymentId: paymentId,
        status: 'completed',
        isAnonymous,
        message,
        processedAt: new Date()
      });
      
      res.status(201).json(donation);
    } else {
      res.status(400).json({ message: 'Payment verification failed' });
    }
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
});

// Get user donations
router.get('/donations/my', auth, async (req: any, res) => {
  try {
    const donations = await FundraisingService.getUserDonations(req.user._id);
    res.json(donations);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Generate donation report (admin only)
router.get('/reports/donations', auth, async (req: any, res) => {
  try {
    if (req.user.userType !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }
    
    const { campaignId, startDate, endDate } = req.query;
    const report = await FundraisingService.generateDonationReport(
      campaignId as string,
      startDate ? new Date(startDate as string) : undefined,
      endDate ? new Date(endDate as string) : undefined
    );
    
    res.json(report);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Stripe webhook
router.post('/webhook/stripe', express.raw({ type: 'application/json' }), async (req, res) => {
  try {
    const signature = req.headers['stripe-signature'] as string;
    const event = await PaymentService.handleWebhook(req.body, signature);
    
    // Handle different event types
    switch (event.type) {
      case 'payment_intent.succeeded':
        // Payment completed - already handled in /donate endpoint
        break;
      case 'payment_intent.payment_failed':
        // Handle failed payment
        break;
    }
    
    res.json({ received: true });
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
});

export default router;