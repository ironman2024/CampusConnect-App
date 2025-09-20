import { Request, Response } from 'express';
import User from '../models/User';
import Alumni from '../models/Alumni';
import AlumniEvent from '../models/AlumniEvent';
import Communication from '../models/Communication';
import Donation from '../models/Donation';
import { io } from '../index';

// Get all alumni with filtering and search
export const getAllAlumni = async (req: Request, res: Response) => {
  try {
    const { 
      search, 
      graduationYear, 
      department, 
      location, 
      industry,
      page = 1, 
      limit = 20 
    } = req.query;

    const query: any = { role: 'alumni' };
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { currentCompany: { $regex: search, $options: 'i' } },
        { currentPosition: { $regex: search, $options: 'i' } }
      ];
    }

    if (graduationYear) query.graduationYear = graduationYear;
    if (department) query.department = department;
    if (location) query.location = { $regex: location, $options: 'i' };
    if (industry) query.industry = industry;

    const alumni = await User.find(query)
      .select('name email avatar graduationYear department currentCompany currentPosition location industry linkedin github bio')
      .sort({ graduationYear: -1, name: 1 })
      .limit(Number(limit) * Number(page))
      .skip((Number(page) - 1) * Number(limit));

    const total = await User.countDocuments(query);

    res.json({
      alumni,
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

// Get alumni statistics
export const getAlumniStats = async (req: Request, res: Response) => {
  try {
    const totalAlumni = await User.countDocuments({ role: 'alumni' });
    
    const graduationYearStats = await User.aggregate([
      { $match: { role: 'alumni' } },
      { $group: { _id: '$graduationYear', count: { $sum: 1 } } },
      { $sort: { _id: -1 } }
    ]);

    const departmentStats = await User.aggregate([
      { $match: { role: 'alumni' } },
      { $group: { _id: '$department', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    const industryStats = await User.aggregate([
      { $match: { role: 'alumni' } },
      { $group: { _id: '$industry', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    const locationStats = await User.aggregate([
      { $match: { role: 'alumni' } },
      { $group: { _id: '$location', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    res.json({
      totalAlumni,
      graduationYearStats,
      departmentStats,
      industryStats,
      locationStats
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

// Update alumni data
export const updateAlumniData = async (req: any, res: Response) => {
  try {
    const { alumniId } = req.params;
    const updateData = req.body;

    const alumni = await User.findByIdAndUpdate(
      alumniId,
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (!alumni) {
      return res.status(404).json({ message: 'Alumni not found' });
    }

    res.json({ message: 'Alumni data updated successfully', alumni });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

// Send communication to alumni
export const sendCommunication = async (req: any, res: Response) => {
  try {
    const { 
      recipients, 
      subject, 
      message, 
      type = 'email',
      filters 
    } = req.body;

    let targetAlumni: any[] = [];

    if (recipients && recipients.length > 0) {
      targetAlumni = await User.find({ 
        _id: { $in: recipients },
        role: 'alumni' 
      });
    } else if (filters) {
      const query: any = { role: 'alumni' };
      
      if (filters.graduationYear) query.graduationYear = { $in: filters.graduationYear };
      if (filters.department) query.department = { $in: filters.department };
      if (filters.location) query.location = { $in: filters.location };
      if (filters.industry) query.industry = { $in: filters.industry };

      targetAlumni = await User.find(query);
    }

    const communication = new Communication({
      sender: req.user._id,
      recipients: targetAlumni.map(a => a._id),
      subject,
      message,
      type,
      sentAt: new Date()
    });

    await communication.save();

    // Send real-time notifications
    targetAlumni.forEach(alumni => {
      io.to(alumni._id.toString()).emit('new_communication', {
        id: communication._id,
        subject,
        message,
        type,
        sentAt: communication.sentAt
      });
    });

    res.json({ 
      message: 'Communication sent successfully',
      recipientCount: targetAlumni.length,
      communicationId: communication._id
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

// Track alumni engagement
export const trackEngagement = async (req: any, res: Response) => {
  try {
    const { alumniId, eventType, eventData } = req.body;

    const alumni = await User.findById(alumniId);
    if (!alumni) {
      return res.status(404).json({ message: 'Alumni not found' });
    }

    // Update engagement metrics based on event type
    const engagementUpdate: any = {};
    
    switch (eventType) {
      case 'event_attendance':
        engagementUpdate.$inc = { 'engagementScore.eventAttendance': 1 };
        break;
      case 'mentorship_session':
        engagementUpdate.$inc = { 'engagementScore.mentorshipHistory': 1 };
        break;
      case 'donation':
        engagementUpdate.$inc = { 'engagementScore.donationHistory': 1 };
        break;
      case 'community_activity':
        engagementUpdate.$inc = { 'engagementScore.communityActivity': 1 };
        break;
    }

    await User.findByIdAndUpdate(alumniId, engagementUpdate);

    res.json({ message: 'Engagement tracked successfully' });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

// Get alumni engagement report
export const getEngagementReport = async (req: Request, res: Response) => {
  try {
    const { startDate, endDate } = req.query;

    const dateFilter: any = {};
    if (startDate) dateFilter.$gte = new Date(startDate as string);
    if (endDate) dateFilter.$lte = new Date(endDate as string);

    const eventAttendance = await AlumniEvent.aggregate([
      ...(Object.keys(dateFilter).length > 0 ? [{ $match: { date: dateFilter } }] : []),
      { $unwind: '$attendees' },
      { $group: { _id: '$attendees', eventsAttended: { $sum: 1 } } },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'alumni' } },
      { $unwind: '$alumni' },
      { $project: { name: '$alumni.name', email: '$alumni.email', eventsAttended: 1 } }
    ]);

    const donations = await Donation.aggregate([
      ...(Object.keys(dateFilter).length > 0 ? [{ $match: { createdAt: dateFilter } }] : []),
      { $group: { _id: '$donor', totalDonated: { $sum: '$amount' }, donationCount: { $sum: 1 } } },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'alumni' } },
      { $unwind: '$alumni' },
      { $project: { name: '$alumni.name', email: '$alumni.email', totalDonated: 1, donationCount: 1 } }
    ]);

    res.json({
      eventAttendance,
      donations,
      summary: {
        totalActiveAlumni: eventAttendance.length,
        totalDonors: donations.length,
        totalDonationAmount: donations.reduce((sum, d) => sum + d.totalDonated, 0)
      }
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

// Import alumni data from CSV
export const importAlumniData = async (req: any, res: Response) => {
  try {
    const { alumniData } = req.body;

    const results = {
      imported: 0,
      updated: 0,
      errors: []
    };

    for (const data of alumniData) {
      try {
        const existingAlumni = await User.findOne({ email: data.email });

        if (existingAlumni) {
          await User.findByIdAndUpdate(existingAlumni._id, {
            $set: {
              ...data,
              role: 'alumni',
              updatedAt: new Date()
            }
          });
          results.updated++;
        } else {
          const newAlumni = new User({
            ...data,
            role: 'alumni',
            password: 'temp_password_' + Math.random().toString(36),
            authProvider: 'local'
          });
          await newAlumni.save();
          results.imported++;
        }
      } catch (error: any) {
        (results.errors as any[]).push({
          email: data.email,
          error: (error as any).message
        });
      }
    }

    res.json({
      message: 'Alumni data import completed',
      results
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

// Get alumni by graduation year for reunion planning
export const getAlumniByGraduationYear = async (req: Request, res: Response) => {
  try {
    const { year } = req.params;

    const alumni = await User.find({ 
      role: 'alumni',
      graduationYear: parseInt(year)
    }).select('name email avatar department currentCompany currentPosition location linkedin');

    const departments = await User.aggregate([
      { $match: { role: 'alumni', graduationYear: parseInt(year) } },
      { $group: { _id: '$department', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    res.json({
      alumni,
      totalCount: alumni.length,
      departments
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};