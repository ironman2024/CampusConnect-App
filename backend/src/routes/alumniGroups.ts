import express from 'express';
import auth from '../middleware/auth';
import { AlumniGroup, GroupThread, GroupOpportunity, GroupEvent, MentorshipRequest } from '../models/AlumniGroup';

const router = express.Router();

// Get all groups for user
router.get('/my-groups', auth, async (req: any, res) => {
  try {
    const groups = await AlumniGroup.find({ 
      members: req.user._id 
    }).populate('admins', 'name avatar role');
    
    res.json(groups);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Get group details with member directory
router.get('/:groupId', auth, async (req: any, res) => {
  try {
    const group = await AlumniGroup.findById(req.params.groupId)
      .populate('members', 'name avatar role department graduationYear currentCompany currentPosition skills')
      .populate('admins', 'name avatar role');
    
    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }
    
    res.json(group);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Get group threads
router.get('/:groupId/threads', auth, async (req: any, res) => {
  try {
    const { category, search } = req.query;
    let filter: any = { group: req.params.groupId };
    
    if (category && category !== 'all') {
      filter.category = category;
    }
    
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { content: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search as string, 'i')] } }
      ];
    }
    
    const threads = await GroupThread.find(filter)
      .populate('author', 'name avatar role currentCompany')
      .sort({ isPinned: -1, createdAt: -1 });
    
    res.json(threads);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Create new thread
router.post('/:groupId/threads', auth, async (req: any, res) => {
  try {
    const { title, content, category, tags } = req.body;
    
    const thread = new GroupThread({
      group: req.params.groupId,
      title,
      content,
      category,
      tags: tags || [],
      author: req.user._id
    });
    
    await thread.save();
    await thread.populate('author', 'name avatar role currentCompany');
    
    // Update group stats
    await AlumniGroup.findByIdAndUpdate(req.params.groupId, {
      $inc: { 'stats.totalThreads': 1 }
    });
    
    res.status(201).json(thread);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Get group opportunities
router.get('/:groupId/opportunities', auth, async (req: any, res) => {
  try {
    const { type } = req.query;
    let filter: any = { group: req.params.groupId, isActive: true };
    
    if (type && type !== 'all') {
      filter.type = type;
    }
    
    const opportunities = await GroupOpportunity.find(filter)
      .populate('postedBy', 'name avatar role currentCompany')
      .sort({ createdAt: -1 });
    
    res.json(opportunities);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Post new opportunity
router.post('/:groupId/opportunities', auth, async (req: any, res) => {
  try {
    const { title, description, type, company, location, requirements, expiresAt } = req.body;
    
    const opportunity = new GroupOpportunity({
      group: req.params.groupId,
      title,
      description,
      type,
      company,
      location,
      requirements: requirements || [],
      postedBy: req.user._id,
      expiresAt: new Date(expiresAt)
    });
    
    await opportunity.save();
    await opportunity.populate('postedBy', 'name avatar role currentCompany');
    
    // Update group stats
    await AlumniGroup.findByIdAndUpdate(req.params.groupId, {
      $inc: { 'stats.totalOpportunities': 1 }
    });
    
    res.status(201).json(opportunity);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Get group events
router.get('/:groupId/events', auth, async (req: any, res) => {
  try {
    const events = await GroupEvent.find({ 
      group: req.params.groupId,
      isActive: true 
    })
    .populate('organizer', 'name avatar role')
    .sort({ date: 1 });
    
    res.json(events);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Create new event
router.post('/:groupId/events', auth, async (req: any, res) => {
  try {
    const { title, description, type, date, location, meetingLink, maxAttendees } = req.body;
    
    const event = new GroupEvent({
      group: req.params.groupId,
      title,
      description,
      type,
      date: new Date(date),
      location,
      meetingLink,
      organizer: req.user._id,
      maxAttendees
    });
    
    await event.save();
    await event.populate('organizer', 'name avatar role');
    
    // Update group stats
    await AlumniGroup.findByIdAndUpdate(req.params.groupId, {
      $inc: { 'stats.totalEvents': 1 }
    });
    
    res.status(201).json(event);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// RSVP to event
router.post('/:groupId/events/:eventId/rsvp', auth, async (req: any, res) => {
  try {
    const event = await GroupEvent.findById(req.params.eventId);
    
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }
    
    const isAttending = event.attendees.includes(req.user._id);
    
    if (isAttending) {
      event.attendees = event.attendees.filter((id: any) => id.toString() !== req.user._id);
    } else {
      if (event.maxAttendees && event.attendees.length >= event.maxAttendees) {
        return res.status(400).json({ message: 'Event is full' });
      }
      event.attendees.push(req.user._id);
    }
    
    await event.save();
    res.json({ attending: !isAttending, attendeeCount: event.attendees.length });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Get mentorship requests
router.get('/:groupId/mentorship', auth, async (req: any, res) => {
  try {
    const requests = await MentorshipRequest.find({ 
      group: req.params.groupId,
      status: { $in: ['open', 'matched'] }
    })
    .populate('mentee', 'name avatar role department graduationYear')
    .populate('mentor', 'name avatar role currentCompany')
    .sort({ createdAt: -1 });
    
    res.json(requests);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Create mentorship request
router.post('/:groupId/mentorship', auth, async (req: any, res) => {
  try {
    const { title, description, skillsNeeded, preferredMentorProfile } = req.body;
    
    const request = new MentorshipRequest({
      group: req.params.groupId,
      mentee: req.user._id,
      title,
      description,
      skillsNeeded: skillsNeeded || [],
      preferredMentorProfile
    });
    
    await request.save();
    await request.populate('mentee', 'name avatar role department graduationYear');
    
    // Update group stats
    await AlumniGroup.findByIdAndUpdate(req.params.groupId, {
      $inc: { 'stats.totalMentorships': 1 }
    });
    
    res.status(201).json(request);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Respond to mentorship request
router.post('/:groupId/mentorship/:requestId/respond', auth, async (req: any, res) => {
  try {
    const { message } = req.body;
    
    const request = await MentorshipRequest.findById(req.params.requestId);
    
    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }
    
    request.responses.push({
      mentor: req.user._id,
      message,
      createdAt: new Date()
    });
    
    await request.save();
    res.json({ message: 'Response added successfully' });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

export default router;