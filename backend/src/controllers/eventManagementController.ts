import { Request, Response } from 'express';
import Event from '../models/Event';
import AlumniEvent from '../models/AlumniEvent';
import User from '../models/User';
import EventAttendance from '../models/EventAttendance';
import { io } from '../index';

// Create alumni event
export const createAlumniEvent = async (req: any, res: Response) => {
  try {
    const {
      title,
      description,
      date,
      time,
      location,
      type,
      capacity,
      registrationDeadline,
      targetAudience,
      isVirtual,
      meetingLink
    } = req.body;

    const event = new AlumniEvent({
      title,
      description,
      date: new Date(date),
      location,
      eventType: type || 'networking',
      maxAttendees: capacity,
      isVirtual: isVirtual || false,
      organizer: req.user._id,
      registeredAttendees: []
    });

    await event.save();

    // Notify relevant alumni based on target audience
    let targetAlumni = [];
    if (targetAudience.graduationYears?.length > 0) {
      targetAlumni = await User.find({
        role: 'alumni',
        graduationYear: { $in: targetAudience.graduationYears }
      });
    } else if (targetAudience.departments?.length > 0) {
      targetAlumni = await User.find({
        role: 'alumni',
        department: { $in: targetAudience.departments }
      });
    } else {
      targetAlumni = await User.find({ role: 'alumni' });
    }

    // Send real-time notifications
    targetAlumni.forEach(alumni => {
      io.to(alumni._id.toString()).emit('new_event', {
        eventId: event._id,
        title: event.title,
        date: event.date,
        type: event.eventType
      });
    });

    res.status(201).json({
      message: 'Alumni event created successfully',
      event,
      notifiedAlumni: targetAlumni.length
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

// Get all alumni events
export const getAlumniEvents = async (req: Request, res: Response) => {
  try {
    const { 
      type, 
      upcoming = true, 
      page = 1, 
      limit = 10 
    } = req.query;

    const query: any = {};
    
    if (type) query.type = type;
    if (upcoming === 'true') {
      query.date = { $gte: new Date() };
    }

    const events = await AlumniEvent.find(query)
      .populate('organizer', 'name email')
      .populate('registeredAttendees', 'name email avatar')
      .sort({ date: 1 })
      .limit(Number(limit) * Number(page))
      .skip((Number(page) - 1) * Number(limit));

    const total = await AlumniEvent.countDocuments(query);

    res.json({
      events,
      pagination: {
        current: Number(page),
        pages: Math.ceil(total / Number(limit)),
        total
      }
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

// Register for event
export const registerForEvent = async (req: any, res: Response) => {
  try {
    const { eventId } = req.params;
    const userId = req.user._id;

    const event = await AlumniEvent.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Check capacity
    if (event.maxAttendees && event.registeredAttendees.length >= event.maxAttendees) {
      return res.status(400).json({ message: 'Event is at full capacity' });
    }

    // Check if already registered
    if (event.registeredAttendees.includes(userId)) {
      return res.status(400).json({ message: 'Already registered for this event' });
    }

    // Add attendee
    event.registeredAttendees.push(userId);
    await event.save();

    // Create attendance record
    const attendance = new EventAttendance({
      event: eventId,
      attendee: userId,
      registrationDate: new Date(),
      status: 'registered'
    });
    await attendance.save();

    // Notify organizer
    io.to(event.organizer.toString()).emit('event_registration', {
      eventId,
      attendeeName: req.user.name,
      totalAttendees: event.registeredAttendees.length
    });

    res.json({
      message: 'Successfully registered for event',
      attendeeCount: event.registeredAttendees.length
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

// Mark attendance
export const markAttendance = async (req: any, res: Response) => {
  try {
    const { eventId, attendeeId } = req.params;
    const { status } = req.body; // 'present', 'absent', 'late'

    const attendance = await EventAttendance.findOneAndUpdate(
      { event: eventId, attendee: attendeeId },
      { 
        status,
        checkInTime: status === 'present' ? new Date() : undefined
      },
      { new: true }
    );

    if (!attendance) {
      return res.status(404).json({ message: 'Attendance record not found' });
    }

    res.json({
      message: 'Attendance marked successfully',
      attendance
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

// Get event analytics
export const getEventAnalytics = async (req: Request, res: Response) => {
  try {
    const { eventId } = req.params;

    const event = await AlumniEvent.findById(eventId)
      .populate('registeredAttendees', 'name email graduationYear department');

    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    const attendance = await EventAttendance.find({ event: eventId })
      .populate('attendee', 'name email graduationYear department');

    const analytics = {
      totalRegistrations: event.registeredAttendees.length,
      capacity: event.maxAttendees || 0,
      registrationRate: event.maxAttendees ? (event.registeredAttendees.length / event.maxAttendees) * 100 : 0,
      attendanceByDepartment: {},
      attendanceByGraduationYear: {},
      attendanceStatus: {
        present: 0,
        absent: 0,
        registered: 0
      }
    };

    // Calculate department and graduation year distribution
    event.registeredAttendees.forEach((attendee: any) => {
      const dept = attendee.department || 'Unknown';
      const year = attendee.graduationYear || 'Unknown';
      
      (analytics.attendanceByDepartment as any)[dept] = ((analytics.attendanceByDepartment as any)[dept] || 0) + 1;
      (analytics.attendanceByGraduationYear as any)[year] = ((analytics.attendanceByGraduationYear as any)[year] || 0) + 1;
    });

    // Calculate attendance status
    attendance.forEach(record => {
      if (record.status === 'attended') analytics.attendanceStatus.present++;
      else if (record.status === 'no_show') analytics.attendanceStatus.absent++;
      else analytics.attendanceStatus.registered++;
    });

    res.json({
      event,
      analytics,
      attendanceRecords: attendance
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

// Get upcoming events for dashboard
export const getUpcomingEvents = async (req: Request, res: Response) => {
  try {
    const events = await AlumniEvent.find({
      date: { $gte: new Date() }
    })
    .populate('organizer', 'name')
    .sort({ date: 1 })
    .limit(5)
    .select('title date eventType location registeredAttendees maxAttendees');

    res.json({ events });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

// Send event reminders
export const sendEventReminders = async (req: any, res: Response) => {
  try {
    const { eventId } = req.params;

    const event = await AlumniEvent.findById(eventId)
      .populate('registeredAttendees', 'name email');

    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Send real-time reminders to all attendees
    event.registeredAttendees.forEach((attendee: any) => {
      io.to(attendee._id.toString()).emit('event_reminder', {
        eventId: event._id,
        title: event.title,
        date: event.date,
        location: event.location,
        isVirtual: event.isVirtual
      });
    });

    res.json({
      message: 'Event reminders sent successfully',
      remindersSent: event.registeredAttendees.length
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};