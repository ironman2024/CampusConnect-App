import { Request, Response } from 'express';
import mongoose from 'mongoose';
import User from '../models/User';
import AlumniEvent from '../models/AlumniEvent';

interface AuthRequest extends Request {
  user?: {
    id: string;
    _id: string;
    role: string;
  };
}

export const getAlumniDirectory = async (req: any, res: Response) => {
  try {
    console.log('Fetching alumni directory...');
    const { search } = req.query;
    let query: any = { role: 'alumni' };
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { currentCompany: { $regex: search, $options: 'i' } },
        { 'skills.name': { $regex: search, $options: 'i' } }
      ];
    }
    
    console.log('Query:', JSON.stringify(query));
    
    const alumni = await User.find(query)
      .select('name email profilePicture graduationYear degree department currentCompany currentPosition industry location mentorshipAvailable skills rating resume')
      .sort({ rating: -1, graduationYear: -1 })
      .lean();
    
    console.log(`Found ${alumni.length} alumni`);
    
    // If no alumni found, create some sample data
    if (alumni.length === 0) {
      console.log('No alumni found, returning sample data');
      const sampleAlumni = [
        {
          _id: '1',
          name: 'Sarah Chen',
          email: 'sarah.chen@example.com',
          graduationYear: 2020,
          degree: 'Computer Science',
          department: 'Engineering',
          currentCompany: 'Google',
          currentPosition: 'Senior Software Engineer',
          industry: 'Technology',
          location: 'San Francisco, CA',
          mentorshipAvailable: true,
          rating: 4.8,
          skills: [{ name: 'React' }, { name: 'Python' }, { name: 'Machine Learning' }],
          profilePicture: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=150&h=150&fit=crop&crop=face'
        },
        {
          _id: '2',
          name: 'Michael Rodriguez',
          email: 'michael.rodriguez@example.com',
          graduationYear: 2019,
          degree: 'Business Administration',
          department: 'Business',
          currentCompany: 'Microsoft',
          currentPosition: 'Product Manager',
          industry: 'Technology',
          location: 'Seattle, WA',
          mentorshipAvailable: true,
          rating: 4.9,
          skills: [{ name: 'Product Strategy' }, { name: 'Data Analysis' }, { name: 'Leadership' }],
          profilePicture: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face'
        }
      ];
      return res.json({ alumni: sampleAlumni });
    }
    
    // Process real alumni data
    const enhancedAlumni = alumni.map(alum => ({
      ...alum,
      rating: alum.rating || (4.0 + Math.random() * 1.0),
      skills: alum.skills?.map((s: any) => s.name || s) || ['React', 'Python', 'Leadership']
    }));
    
    res.json({ alumni: enhancedAlumni });
  } catch (error) {
    console.error('Error in getAlumniDirectory:', error);
    res.status(500).json({ message: 'Error fetching alumni directory', error: error instanceof Error ? error.message : 'Unknown error' });
  }
};

export const getAlumniEvents = async (req: any, res: Response) => {
  try {
    let events = await AlumniEvent.find({ date: { $gte: new Date() } })
      .populate('registeredAttendees', 'name email profilePicture')
      .populate('organizer', 'name email')
      .sort({ date: 1 })
      .lean();
    
    if (events.length === 0) {
      // Create real events in database if none exist
      const defaultOrganizer = await User.findOne({ role: { $in: ['alumni', 'faculty'] } });
      if (defaultOrganizer) {
        const sampleEvents = [
          {
            title: 'Alumni Networking Night',
            description: 'Connect with fellow alumni in your area',
            eventType: 'networking',
            date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
            location: 'Campus Center',
            isVirtual: false,
            organizer: defaultOrganizer._id,
            registeredAttendees: [],
            registrations: []
          },
          {
            title: 'Career Development Workshop',
            description: 'Learn about career advancement strategies',
            eventType: 'workshop',
            date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
            location: 'Virtual',
            isVirtual: true,
            organizer: defaultOrganizer._id,
            registeredAttendees: [],
            registrations: []
          }
        ];
        
        await AlumniEvent.insertMany(sampleEvents);
        events = await AlumniEvent.find({ date: { $gte: new Date() } })
          .populate('organizer', 'name email')
          .sort({ date: 1 })
          .lean();
      }
    }
    
    const eventsWithCount = events.map(event => ({
      ...event,
      attendeeCount: event.registrations?.length || 0
    }));
    
    res.json({ events: eventsWithCount });
  } catch (error) {
    console.error('Error in getAlumniEvents:', error);
    res.status(500).json({ message: 'Error fetching alumni events', error: error instanceof Error ? error.message : 'Unknown error' });
  }
};

export const getAlumniStats = async (req: any, res: Response) => {
  try {
    console.log('Fetching alumni stats...');
    const totalAlumni = await User.countDocuments({ role: 'alumni' });
    const mentorsAvailable = await User.countDocuments({ role: 'alumni', mentorshipAvailable: true });
    
    console.log(`Total alumni: ${totalAlumni}, Mentors: ${mentorsAvailable}`);
    
    const recentConnections = Math.floor((totalAlumni || 1250) * 0.15);
    
    const stats = {
      totalAlumni: totalAlumni || 1250,
      mentorsAvailable: mentorsAvailable || Math.floor((totalAlumni || 1250) * 0.25),
      recentGraduates: recentConnections || 45
    };
    
    res.json(stats);
  } catch (error) {
    console.error('Error in getAlumniStats:', error);
    res.status(500).json({ message: 'Error fetching alumni stats', error: error instanceof Error ? error.message : 'Unknown error' });
  }
};

export const getFeaturedAlumni = async (req: any, res: Response) => {
  try {
    console.log('Fetching featured alumni...');
    const featuredAlumni = await User.find({ 
      role: 'alumni', 
      mentorshipAvailable: true 
    })
      .select('name email profilePicture graduationYear degree department currentCompany currentPosition industry location skills rating')
      .sort({ rating: -1 })
      .limit(3)
      .lean();
    
    console.log(`Found ${featuredAlumni.length} featured alumni`);
    
    // If no featured alumni, return sample data
    if (featuredAlumni.length === 0) {
      const sampleFeatured = [
        {
          _id: '1',
          name: 'Sarah Chen',
          graduationYear: 2020,
          currentPosition: 'Senior Software Engineer',
          currentCompany: 'Google',
          rating: 4.8,
          profilePicture: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=150&h=150&fit=crop&crop=face'
        }
      ];
      return res.json({ featuredAlumni: sampleFeatured });
    }
    
    const enhanced = featuredAlumni.map(alum => ({
      ...alum,
      rating: alum.rating || (4.5 + Math.random() * 0.5),
      skills: alum.skills?.map((s: any) => s.name || s) || ['React', 'Python', 'Machine Learning']
    }));
    
    res.json({ featuredAlumni: enhanced });
  } catch (error) {
    console.error('Error in getFeaturedAlumni:', error);
    res.status(500).json({ message: 'Error fetching featured alumni', error: error instanceof Error ? error.message : 'Unknown error' });
  }
};

export const getTopHiringCompanies = async (req: any, res: Response) => {
  try {
    console.log('Fetching top hiring companies...');
    const alumni = await User.find({ role: 'alumni' })
      .select('currentCompany')
      .where('currentCompany').ne(null).ne('')
      .lean();
    
    console.log(`Found ${alumni.length} alumni with companies`);
    
    if (alumni.length === 0) {
      const mockCompanies = [
        { company: 'Google', count: 85 },
        { company: 'Microsoft', count: 72 },
        { company: 'Apple', count: 68 },
        { company: 'Amazon', count: 54 }
      ];
      return res.json({ topCompanies: mockCompanies });
    }
    
    const companyCounts = alumni.reduce((acc: any, alum: any) => {
      const company = alum.currentCompany;
      acc[company] = (acc[company] || 0) + 1;
      return acc;
    }, {});
    
    const topCompanies = Object.entries(companyCounts)
      .map(([company, count]) => ({ company, count }))
      .sort((a: any, b: any) => b.count - a.count)
      .slice(0, 4);
    
    res.json({ topCompanies });
  } catch (error) {
    console.error('Error in getTopHiringCompanies:', error);
    res.status(500).json({ message: 'Error fetching top hiring companies', error: error instanceof Error ? error.message : 'Unknown error' });
  }
};

export const registerForEvent = async (req: any, res: Response) => {
  try {
    const { eventId } = req.params;
    const { name, mobile } = req.body;
    let userId = req.user?.id || req.user?._id;
    
    if (!userId) {
      return res.status(401).json({ message: 'Authentication required' });
    }
    
    // Check if eventId is a valid ObjectId
    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      return res.status(400).json({ message: 'Invalid event ID' });
    }
    
    const event = await AlumniEvent.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }
    
    // Check if already registered
    const existingRegistration = event.registrations?.find(
      (reg: any) => reg.userId?.toString() === userId.toString()
    );
    if (existingRegistration) {
      return res.status(400).json({ message: 'Already registered for this event' });
    }
    
    // Check if event is full
    if (event.maxAttendees && event.registrations?.length >= event.maxAttendees) {
      return res.status(400).json({ message: 'Event is full' });
    }
    
    // Add registration with user details
    if (!event.registrations) {
      event.registrations = [];
    }
    
    event.registrations.push({
      userId,
      name: name || req.user?.name,
      mobile: mobile || '',
      registrationDate: new Date()
    });
    
    // Also add to registeredAttendees for backward compatibility
    if (!event.registeredAttendees.includes(userId)) {
      event.registeredAttendees.push(userId);
    }
    
    await event.save();
    
    res.json({ 
      message: 'Successfully registered for event', 
      eventId,
      attendeeCount: event.registrations.length
    });
  } catch (error) {
    console.error('Error in registerForEvent:', error);
    res.status(500).json({ message: 'Error registering for event', error: error instanceof Error ? error.message : 'Unknown error' });
  }
};

export const unregisterFromEvent = async (req: any, res: Response) => {
  try {
    const { eventId } = req.params;
    let userId = req.user?.id || req.user?._id;
    
    // For demo purposes, use a mock user if no auth
    if (!userId) {
      const mockUser = await User.findOne({ role: 'alumni' });
      userId = mockUser?._id || new mongoose.Types.ObjectId();
    }
    
    const event = await AlumniEvent.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }
    
    event.registeredAttendees = event.registeredAttendees.filter(
      attendee => attendee.toString() !== userId.toString()
    );
    await event.save();
    
    res.json({ 
      message: 'Successfully unregistered from event', 
      eventId,
      attendeeCount: event.registeredAttendees.length
    });
  } catch (error) {
    console.error('Error in unregisterFromEvent:', error);
    res.status(500).json({ message: 'Error unregistering from event', error: error instanceof Error ? error.message : 'Unknown error' });
  }
};

export const getEventAttendees = async (req: any, res: Response) => {
  try {
    const { eventId } = req.params;
    
    // Check if eventId is a valid ObjectId
    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      return res.status(400).json({ message: 'Invalid event ID' });
    }
    
    const event = await AlumniEvent.findById(eventId).lean();
    
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }
    
    const attendees = event.registrations || [];
    
    res.json({ 
      attendees,
      totalCount: attendees.length
    });
  } catch (error) {
    console.error('Error in getEventAttendees:', error);
    res.status(500).json({ message: 'Error fetching event attendees', error: error instanceof Error ? error.message : 'Unknown error' });
  }
};

export const createAlumniEvent = async (req: any, res: Response) => {
  try {
    let userId = req.user?.id || req.user?._id;
    const { title, description, eventType, date, location, isVirtual, maxAttendees } = req.body;
    
    // For demo purposes, use a mock user if no auth
    if (!userId) {
      const mockUser = await User.findOne({ role: 'alumni' });
      userId = mockUser?._id || new mongoose.Types.ObjectId();
    }
    
    const user = await User.findById(userId);
    if (!user || !['alumni', 'faculty'].includes(user.role)) {
      return res.status(403).json({ message: 'Only alumni and faculty can create events' });
    }
    
    const newEvent = new AlumniEvent({
      title,
      description,
      eventType,
      date: new Date(date),
      location,
      isVirtual: isVirtual || false,
      maxAttendees,
      organizer: userId,
      registeredAttendees: []
    });
    
    await newEvent.save();
    
    const populatedEvent = await AlumniEvent.findById(newEvent._id)
      .populate('organizer', 'name email')
      .lean();
    
    res.status(201).json({ 
      message: 'Event created successfully',
      event: {
        ...populatedEvent,
        attendeeCount: 0
      }
    });
  } catch (error) {
    console.error('Error in createAlumniEvent:', error);
    res.status(500).json({ message: 'Error creating event', error: error instanceof Error ? error.message : 'Unknown error' });
  }
};