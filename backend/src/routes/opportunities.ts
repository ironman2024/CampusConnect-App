import express from 'express';
import auth from '../middleware/auth';
import User from '../models/User';
import Opportunity from '../models/Opportunity';
import { AuthRequest } from '../types/auth';

const router = express.Router();

// Middleware to check if user is faculty or alumni
const checkRole = (req: AuthRequest, res: express.Response, next: express.NextFunction) => {
  if (!req.user) {
    return res.status(401).json({ message: 'User not authenticated' });
  }
  if (req.user.role !== 'faculty' && req.user.role !== 'alumni') {
    return res.status(403).json({ message: 'Not authorized to post opportunities' });
  }
  next();
};

router.post('/', auth, checkRole, async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: 'User not authenticated' });
    }
    const opportunity = new Opportunity({
      ...req.body,
      author: req.user._id
    });
    await opportunity.save();
    res.status(201).json(opportunity);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/', auth, async (req: AuthRequest, res) => {
  try {
    const { type, skills } = req.query;
    let filter: any = { isActive: true };
    
    if (type) filter.type = type;
    if (skills) {
      const skillsArray = (skills as string).split(',');
      filter.skillsRequired = { $in: skillsArray };
    }
    
    const opportunities = await Opportunity.find(filter)
      .sort({ createdAt: -1 })
      .populate('author', 'name role');
    res.json(opportunities);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Get pitches for an opportunity (for opportunity owners)
router.get('/:id/pitches', auth, async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: 'User not authenticated' });
    }
    
    console.log('Requested opportunity ID:', req.params.id);
    console.log('Current user ID:', req.user._id);
    
    const opportunity = await Opportunity.findById(req.params.id);
    if (!opportunity) {
      return res.status(404).json({ message: 'Opportunity not found' });
    }
    
    console.log('Found opportunity author:', opportunity.author.toString());
    
    if (opportunity.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only opportunity owner can view pitches' });
    }
    
    const OpportunityApplication = require('../models/OpportunityApplication').default;
    const pitches = await OpportunityApplication.find({ opportunity: req.params.id })
      .populate('applicant', 'name email userProfile')
      .sort({ applicationDate: -1 });
    
    console.log('Found pitches:', pitches.length);
    res.json(pitches);
  } catch (error: any) {
    console.error('Error in pitches route:', error);
    res.status(500).json({ message: error.message });
  }
});

// Give referral to an applicant
router.post('/:id/referral', auth, async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: 'User not authenticated' });
    }
    
    const { applicationId } = req.body;
    const OpportunityApplication = require('../models/OpportunityApplication').default;
    const Notification = require('../models/Notification').default;
    
    const application = await OpportunityApplication.findById(applicationId)
      .populate('opportunity')
      .populate('applicant', 'name email');
    
    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }
    
    if (application.opportunity.author.toString() !== req.user._id) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    application.status = 'referred';
    application.referralCode = `REF-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    application.referralDate = new Date();
    application.reviewedBy = req.user._id;
    
    await application.save();
    
    // Send notification to applicant
    try {
      await Notification.create({
        recipient: application.applicant._id,
        type: 'referral_received',
        title: 'Referral Received!',
        message: `You received a referral for ${application.opportunity.title}. Referral code: ${application.referralCode}`,
        data: {
          opportunityId: application.opportunity._id,
          referralCode: application.referralCode,
          opportunityTitle: application.opportunity.title
        }
      });
    } catch (notificationError) {
      console.error('Failed to send notification:', notificationError);
    }
    
    res.json({ message: 'Referral given successfully', referralCode: application.referralCode });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
