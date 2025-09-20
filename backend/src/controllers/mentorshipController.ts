import { Request, Response } from 'express';
import { Types } from 'mongoose';
import MentorshipProgram from '../models/MentorshipProgram';
import MentorshipMatch from '../models/MentorshipMatch';
import MentorshipRequest from '../models/MentorshipRequest';

import Notification from '../models/Notification';
import User from '../models/User';

interface AuthRequest extends Request {
  user?: {
    id: string;
    _id: string;
    role: string;
  };
}

// Matching algorithm
const calculateMatchScore = (mentor: any, mentee: any): number => {
  let score = 0;
  const mentorSkills = mentor.areasOfExpertise?.map((area: any) => area.name) || [];
  const menteeSkills = mentee.skills?.map((skill: any) => skill.name) || [];
  
  // Skill overlap
  const overlap = mentorSkills.filter((skill: string) => menteeSkills.includes(skill));
  score += overlap.length * 20;
  
  // Department match
  if (mentor.department === mentee.department) score += 15;
  
  // Experience gap (ideal 3-7 years)
  const expGap = (mentor.areasOfExpertise?.[0]?.yearsOfExperience || 0) - (mentee.skills?.[0]?.proficiency || 0);
  if (expGap >= 3 && expGap <= 7) score += 10;
  
  return Math.min(score, 100);
};

export const createProgram = async (req: AuthRequest, res: Response) => {
  try {
    const program = new MentorshipProgram({
      ...req.body,
      mentor: req.user?.id
    });
    await program.save();
    res.status(201).json(program);
  } catch (error) {
    res.status(500).json({ message: 'Error creating program', error });
  }
};

export const enrollInProgram = async (req: AuthRequest, res: Response) => {
  try {
    const { programId } = req.params;
    const program = await MentorshipProgram.findById(programId).populate('mentor');
    
    if (!program || program.enrolledMentees.length >= program.maxMentees) {
      return res.status(400).json({ message: 'Program full or not found' });
    }

    const mentee = await User.findById(req.user?.id);
    const matchScore = calculateMatchScore(program.mentor, mentee);
    
    const match = new MentorshipMatch({
      mentor: program.mentor._id,
      mentee: req.user?.id,
      program: programId,
      matchScore
    });
    
    await match.save();
    if (req.user?._id) {
      program.enrolledMentees.push(new Types.ObjectId(req.user._id));
    }
    await program.save();
    
    res.json({ match, matchScore });
  } catch (error) {
    res.status(500).json({ message: 'Error enrolling', error });
  }
};

export const scheduleSession = async (req: AuthRequest, res: Response) => {
  try {
    const { matchId } = req.params;
    const { date, duration, notes } = req.body;
    
    await MentorshipMatch.findByIdAndUpdate(matchId, {
      $push: { sessions: { date, duration, notes } }
    });
    
    res.json({ message: 'Session scheduled' });
  } catch (error) {
    res.status(500).json({ message: 'Error scheduling session', error });
  }
};

export const submitFeedback = async (req: AuthRequest, res: Response) => {
  try {
    const { matchId, sessionId } = req.params;
    const { feedback, rating, role } = req.body;
    
    const updateField = role === 'mentor' ? 'sessions.$.mentorFeedback' : 'sessions.$.menteeFeedback';
    
    await MentorshipMatch.findOneAndUpdate(
      { _id: matchId, 'sessions._id': sessionId },
      { 
        [updateField]: feedback,
        'sessions.$.rating': rating
      }
    );
    
    res.json({ message: 'Feedback submitted' });
  } catch (error) {
    res.status(500).json({ message: 'Error submitting feedback', error });
  }
};

export const getMentorshipAnalytics = async (req: AuthRequest, res: Response) => {
  try {
    const totalMatches = await MentorshipMatch.countDocuments();
    const activeMatches = await MentorshipMatch.countDocuments({ status: 'active' });
    const completedMatches = await MentorshipMatch.countDocuments({ status: 'completed' });
    
    const avgRating = await MentorshipMatch.aggregate([
      { $unwind: '$sessions' },
      { $match: { 'sessions.rating': { $exists: true } } },
      { $group: { _id: null, avgRating: { $avg: '$sessions.rating' } } }
    ]);
    
    const matchScoreDistribution = await MentorshipMatch.aggregate([
      { $group: { _id: { $floor: { $divide: ['$matchScore', 20] } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);
    
    res.json({
      totalMatches,
      activeMatches,
      completedMatches,
      avgRating: avgRating[0]?.avgRating || 0,
      matchScoreDistribution
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching analytics', error });
  }
};

export const getMyMentorships = async (req: AuthRequest, res: Response) => {
  try {
    const matches = await MentorshipMatch.find({
      $or: [{ mentor: req.user?.id }, { mentee: req.user?.id }]
    }).populate('mentor mentee program');
    
    res.json(matches);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching mentorships', error });
  }
};

// Additional endpoints for frontend
export const getMentors = async (req: AuthRequest, res: Response) => {
  try {
    const mentors = await User.find({ 
      role: { $in: ['faculty', 'alumni'] }
    }).select('name email avatar areasOfExpertise skills department role mentorRating totalRatings bio resume experiences projects linkedin github yearOfGraduation');
    
    // Sample areas of expertise for demo purposes
    const sampleExpertise = [
      ['Web Development', 'JavaScript', 'React'],
      ['Data Science', 'Machine Learning', 'Python'],
      ['Mobile Development', 'React Native', 'Flutter'],
      ['DevOps', 'AWS', 'Docker'],
      ['UI/UX Design', 'Figma', 'User Research'],
      ['Backend Development', 'Node.js', 'MongoDB'],
      ['AI/ML', 'TensorFlow', 'Deep Learning'],
      ['Cybersecurity', 'Ethical Hacking', 'Network Security']
    ];
    
    // Transform the data to match frontend interface
    const transformedMentors = mentors.map((mentor, index) => {
      // Use existing areas of expertise or assign sample data
      let areasOfExpertise = [];
      if (mentor.areasOfExpertise && mentor.areasOfExpertise.length > 0) {
        areasOfExpertise = mentor.areasOfExpertise.map(area => area.name);
      } else {
        // Assign sample expertise based on index
        areasOfExpertise = sampleExpertise[index % sampleExpertise.length];
      }
      
      return {
        _id: mentor._id,
        name: mentor.name,
        role: mentor.role,
        email: mentor.email,
        department: mentor.department || 'Computer Science',
        yearOfGraduation: mentor.yearOfGraduation,
        areasOfExpertise,
        skills: mentor.skills?.map(skill => skill.name) || areasOfExpertise,
        rating: mentor.mentorRating || (Math.random() * 2 + 3), // Random rating between 3-5
        totalRatings: mentor.totalRatings || Math.floor(Math.random() * 20 + 1),
        avatar: mentor.avatar,
        bio: mentor.bio || `Experienced ${mentor.role} with expertise in ${areasOfExpertise.slice(0, 2).join(' and ')}.`,
        resume: mentor.resume,
        experiences: mentor.experiences || [],
        projects: mentor.projects || [],
        linkedin: mentor.linkedin,
        github: mentor.github
      };
    });
    
    res.json(transformedMentors);
  } catch (error) {
    console.error('Error fetching mentors:', error);
    res.status(500).json({ message: 'Error fetching mentors', error });
  }
};

export const getPendingRequests = async (req: AuthRequest, res: Response) => {
  try {
    const requests = await MentorshipRequest.find({ 
      mentor: req.user?.id || req.user?._id, 
      status: 'pending' 
    }).populate('mentee', 'name email avatar');
    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching requests', error });
  }
};

export const createMentorshipRequest = async (req: AuthRequest, res: Response) => {
  try {
    const { mentorId, topic, message, domain, projectDescription, specificHelp, timeCommitment, preferredMeetingType } = req.body;
    
    const request = new MentorshipRequest({
      mentee: req.user?.id || req.user?._id,
      mentor: mentorId,
      requestType: 'general',
      focusAreas: [domain],
      duration: timeCommitment === '1 hour per week' ? 'short-term' : 
                timeCommitment === 'Multiple sessions' ? 'medium-term' : 'short-term',
      preferredMeetingMode: preferredMeetingType === 'online' ? 'online' : 
                           preferredMeetingType === 'offline' ? 'offline' : 'hybrid',
      message: `${message}\n\nSpecific Help Needed: ${specificHelp}${projectDescription ? `\n\nProject Description: ${projectDescription}` : ''}`,
      status: 'pending',
      expectedOutcomes: [specificHelp],
      menteeBackground: message,
      preferredSchedule: {
        days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
        timePreference: 'flexible'
      }
    });
    
    await request.save();
    
    // Get mentee and mentor details for notification
    const mentee = await User.findById(req.user?.id).select('name');
    const mentor = await User.findById(mentorId).select('name');
    
    // Create notification for mentor
    const notification = new Notification({
      recipient: mentorId,
      type: 'mentorship_request',
      title: 'New Mentorship Request',
      message: `${mentee?.name} has requested mentorship in ${domain}. They need help with: ${specificHelp}`,
      read: false
    });
    
    await notification.save();
    
    res.json({ success: true, request });
  } catch (error) {
    console.error('Error creating mentorship request:', error);
    res.status(500).json({ success: false, message: 'Error creating request', error });
  }
};

export const updateMentorshipRequest = async (req: AuthRequest, res: Response) => {
  try {
    const { requestId } = req.params;
    const { status } = req.body;
    
    const request = await MentorshipRequest.findByIdAndUpdate(
      requestId,
      { status },
      { new: true }
    ).populate('mentee mentor', 'name email') as any;
    
    if (!request) {
      return res.status(404).json({ success: false, message: 'Request not found' });
    }
    
    // Handle status changes
    if (status === 'accepted') {
      // Create initial message
      const Message = (await import('../models/Message')).default;
      const initialMessage = new Message({
        sender: request.mentor._id,
        recipient: request.mentee._id,
        content: `I am delighted to inform you that I have accepted your request for mentorship. Looking forward to guiding you on your journey!`,
        read: false
      });
      
      await initialMessage.save();
      console.log('Initial message created successfully');
      
      // Create notification for mentee
      const acceptNotification = new Notification({
        recipient: request.mentee._id,
        type: 'mentorship_accepted',
        title: 'Mentorship Request Accepted!',
        message: `${(request.mentor as any).name} has accepted your mentorship request. You can now start chatting!`,
        read: false
      });
      
      await acceptNotification.save();
    } else if (status === 'declined') {
      // Create notification for mentee
      const declineNotification = new Notification({
        recipient: request.mentee._id,
        type: 'mentorship_rejected',
        title: 'Mentorship Request Update',
        message: `${(request.mentor as any).name} has declined your mentorship request. Don't worry, there are many other mentors available!`,
        read: false
      });
      
      await declineNotification.save();
    }
    
    res.json({ 
      success: true, 
      message: `Request ${status} successfully`,
      request
    });
  } catch (error) {
    console.error('Error updating request:', error);
    res.status(500).json({ success: false, message: 'Error updating request', error });
  }
};

export const getAchievements = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id || req.user?._id;
    
    // Get user's mentorship data
    const userStats = await User.aggregate([
      {
        $match: { _id: new Types.ObjectId(userId) }
      },
      {
        $lookup: {
          from: 'mentorshipmatches',
          localField: '_id',
          foreignField: 'mentor',
          as: 'mentorships'
        }
      },
      {
        $lookup: {
          from: 'mentorshiprequests',
          localField: '_id',
          foreignField: 'mentor',
          as: 'requests'
        }
      },
      {
        $addFields: {
          acceptedRequests: {
            $filter: {
              input: '$requests',
              cond: { $eq: ['$$this.status', 'accepted'] }
            }
          }
        }
      }
    ]);
    
    const stats = userStats[0] || { mentorships: [], requests: [], acceptedRequests: [] };
    const mentorshipCount = stats.mentorships.length;
    const acceptedRequestCount = stats.acceptedRequests.length;
    
    // Calculate achievements based on actual data
    const achievements = [];
    
    if (mentorshipCount > 0) {
      achievements.push({
        badge: {
          _id: '1',
          name: 'First Mentorship',
          description: 'Complete your first mentorship session',
          icon: '🎯',
          points: 50,
          rarity: 'common'
        },
        earnedAt: new Date()
      });
    }
    
    if (acceptedRequestCount >= 5) {
      achievements.push({
        badge: {
          _id: '2',
          name: 'Popular Mentor',
          description: 'Accept 5 mentorship requests',
          icon: '⭐',
          points: 100,
          rarity: 'rare'
        },
        earnedAt: new Date()
      });
    }
    
    if (mentorshipCount >= 10) {
      achievements.push({
        badge: {
          _id: '3',
          name: 'Expert Mentor',
          description: 'Complete 10 mentorship sessions',
          icon: '🏆',
          points: 200,
          rarity: 'epic'
        },
        earnedAt: new Date()
      });
    }
    
    const totalPoints = achievements.reduce((sum, achievement) => sum + achievement.badge.points, 0);
    const mentorshipScore = (mentorshipCount * 50) + (acceptedRequestCount * 25);
    
    res.json({
      achievements,
      mentorshipScore,
      totalPoints
    });
  } catch (error) {
    console.error('Error fetching achievements:', error);
    res.status(500).json({ message: 'Error fetching achievements', error });
  }
};

export const getBadges = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id || req.user?._id;
    
    // Get user's mentorship data
    const userStats = await User.aggregate([
      {
        $match: { _id: new Types.ObjectId(userId) }
      },
      {
        $lookup: {
          from: 'mentorshipmatches',
          localField: '_id',
          foreignField: 'mentor',
          as: 'mentorships'
        }
      },
      {
        $lookup: {
          from: 'mentorshiprequests',
          localField: '_id',
          foreignField: 'mentor',
          as: 'requests'
        }
      }
    ]);
    
    const stats = userStats[0] || { mentorships: [], requests: [], mentorRating: 0, totalRatings: 0 };
    const mentorshipCount = stats.mentorships.length;
    const acceptedRequestCount = stats.requests.filter((req: any) => req.status === 'accepted').length;
    const rating = stats.mentorRating || 0;
    const totalRatings = stats.totalRatings || 0;
    
    const badges = [
      { 
        _id: '1', 
        name: 'Expert Mentor', 
        icon: '⭐', 
        earned: mentorshipCount >= 10, 
        progress: Math.min((mentorshipCount / 10) * 100, 100),
        description: 'Complete 10 mentorship sessions',
        category: 'mentorship',
        rarity: 'rare',
        points: 100,
        earnedAt: mentorshipCount >= 10 ? new Date() : undefined
      },
      { 
        _id: '2', 
        name: 'Rising Star', 
        icon: '🌟', 
        earned: rating >= 4.5 && totalRatings >= 5, 
        progress: Math.min(((rating / 5) * 100 + (totalRatings / 5) * 100) / 2, 100),
        description: 'Maintain 4.5+ star rating with 5+ reviews',
        category: 'rating',
        rarity: 'epic',
        points: 150,
        earnedAt: (rating >= 4.5 && totalRatings >= 5) ? new Date() : undefined
      },
      { 
        _id: '3', 
        name: 'First Steps', 
        icon: '👶', 
        earned: mentorshipCount >= 1, 
        progress: mentorshipCount >= 1 ? 100 : 0,
        description: 'Complete your first mentorship session',
        category: 'beginner',
        rarity: 'common',
        points: 50,
        earnedAt: mentorshipCount >= 1 ? new Date() : undefined
      },
      { 
        _id: '4', 
        name: 'Popular Choice', 
        icon: '💬', 
        earned: acceptedRequestCount >= 5, 
        progress: Math.min((acceptedRequestCount / 5) * 100, 100),
        description: 'Accept 5 mentorship requests',
        category: 'communication',
        rarity: 'common',
        points: 75,
        earnedAt: acceptedRequestCount >= 5 ? new Date() : undefined
      }
    ];
    
    res.json(badges);
  } catch (error) {
    console.error('Error fetching badges:', error);
    res.status(500).json({ message: 'Error fetching badges', error });
  }
};

export const getLeaderboard = async (req: AuthRequest, res: Response) => {
  try {
    const { period = 'all-time', limit = 20 } = req.query;
    
    // Calculate scores based on mentorship activities
    const mentors = await User.aggregate([
      {
        $match: {
          role: { $in: ['faculty', 'alumni'] }
        }
      },
      {
        $lookup: {
          from: 'mentorshipmatches',
          localField: '_id',
          foreignField: 'mentor',
          as: 'mentorships'
        }
      },
      {
        $lookup: {
          from: 'mentorshiprequests',
          localField: '_id',
          foreignField: 'mentor',
          as: 'requests'
        }
      },
      {
        $addFields: {
          score: {
            $add: [
              { $multiply: [{ $size: '$mentorships' }, 50] }, // 50 points per mentorship
              { $multiply: [{ $size: { $filter: { input: '$requests', cond: { $eq: ['$$this.status', 'accepted'] } } } }, 25] }, // 25 points per accepted request
              { $multiply: [{ $ifNull: ['$mentorRating', 0] }, 20] }, // Rating * 20
              { $multiply: [{ $ifNull: ['$totalRatings', 0] }, 5] } // 5 points per rating received
            ]
          }
        }
      },
      {
        $match: {
          score: { $gt: 0 } // Only include users with some activity
        }
      },
      {
        $sort: { score: -1 }
      },
      {
        $limit: parseInt(limit as string)
      },
      {
        $project: {
          user: {
            _id: '$_id',
            name: '$name',
            profilePicture: '$avatar',
            department: '$department',
            role: '$role'
          },
          score: 1,
          metadata: {
            mentorshipRating: '$mentorRating',
            totalMentees: { $size: '$mentorships' },
            completedSessions: { $size: '$mentorships' }
          }
        }
      }
    ]);
    
    // Add rank to each entry
    const rankings = mentors.map((mentor, index) => ({
      ...mentor,
      rank: index + 1
    }));
    
    res.json({ rankings });
  } catch (error) {
    console.error('Error fetching leaderboard:', error);
    res.status(500).json({ message: 'Error fetching leaderboard', error });
  }
};

export const getUserRank = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const { period = 'all-time' } = req.query;
    
    // Calculate user's score
    const userStats = await User.aggregate([
      {
        $match: { _id: new Types.ObjectId(userId) }
      },
      {
        $lookup: {
          from: 'mentorshipmatches',
          localField: '_id',
          foreignField: 'mentor',
          as: 'mentorships'
        }
      },
      {
        $lookup: {
          from: 'mentorshiprequests',
          localField: '_id',
          foreignField: 'mentor',
          as: 'requests'
        }
      },
      {
        $addFields: {
          score: {
            $add: [
              { $multiply: [{ $size: '$mentorships' }, 50] },
              { $multiply: [{ $size: { $filter: { input: '$requests', cond: { $eq: ['$$this.status', 'accepted'] } } } }, 25] },
              { $multiply: [{ $ifNull: ['$mentorRating', 0] }, 20] },
              { $multiply: [{ $ifNull: ['$totalRatings', 0] }, 5] }
            ]
          }
        }
      }
    ]);
    
    if (!userStats.length) {
      return res.json({ rank: null, score: 0 });
    }
    
    const userScore = userStats[0].score;
    
    // Calculate rank by counting users with higher scores
    const higherScoreCount = await User.aggregate([
      {
        $match: {
          role: { $in: ['faculty', 'alumni'] }
        }
      },
      {
        $lookup: {
          from: 'mentorshipmatches',
          localField: '_id',
          foreignField: 'mentor',
          as: 'mentorships'
        }
      },
      {
        $lookup: {
          from: 'mentorshiprequests',
          localField: '_id',
          foreignField: 'mentor',
          as: 'requests'
        }
      },
      {
        $addFields: {
          score: {
            $add: [
              { $multiply: [{ $size: '$mentorships' }, 50] },
              { $multiply: [{ $size: { $filter: { input: '$requests', cond: { $eq: ['$$this.status', 'accepted'] } } } }, 25] },
              { $multiply: [{ $ifNull: ['$mentorRating', 0] }, 20] },
              { $multiply: [{ $ifNull: ['$totalRatings', 0] }, 5] }
            ]
          }
        }
      },
      {
        $match: {
          score: { $gt: userScore }
        }
      },
      {
        $count: 'count'
      }
    ]);
    
    const rank = higherScoreCount.length > 0 ? higherScoreCount[0].count + 1 : 1;
    
    res.json({ 
      rank: userScore > 0 ? rank : null, 
      score: userScore 
    });
  } catch (error) {
    console.error('Error fetching user rank:', error);
    res.status(500).json({ message: 'Error fetching user rank', error });
  }
};

export const getMyMentorshipRequests = async (req: AuthRequest, res: Response) => {
  try {
    const requests = await MentorshipRequest.find({
      $or: [
        { mentee: req.user?.id },
        { mentor: req.user?.id }
      ]
    }).populate('mentee mentor', 'name email avatar').sort({ createdAt: -1 });
    
    res.json(requests);
  } catch (error) {
    console.error('Error fetching mentorship requests:', error);
    res.status(500).json({ message: 'Error fetching mentorship requests', error });
  }
};



export const getMentorDetails = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const mentor = await User.findById(id).select('name email avatar areasOfExpertise skills department role mentorRating totalRatings bio resume experiences projects linkedin github yearOfGraduation');
    
    if (!mentor) {
      return res.status(404).json({ message: 'Mentor not found' });
    }
    
    // Sample areas of expertise for demo
    const sampleExpertise = ['Web Development', 'JavaScript', 'React', 'Node.js', 'Database Design'];
    
    let areasOfExpertise = [];
    if (mentor.areasOfExpertise && mentor.areasOfExpertise.length > 0) {
      areasOfExpertise = mentor.areasOfExpertise.map(area => area.name);
    } else {
      areasOfExpertise = sampleExpertise;
    }
    
    const transformedMentor = {
      _id: mentor._id,
      name: mentor.name,
      role: mentor.role,
      email: mentor.email,
      department: mentor.department || 'Computer Science',
      yearOfGraduation: mentor.yearOfGraduation,
      areasOfExpertise,
      skills: mentor.skills?.map(skill => skill.name) || areasOfExpertise,
      rating: mentor.mentorRating || (Math.random() * 2 + 3),
      totalRatings: mentor.totalRatings || Math.floor(Math.random() * 20 + 1),
      avatar: mentor.avatar,
      bio: mentor.bio || `Experienced ${mentor.role} with expertise in ${areasOfExpertise.slice(0, 2).join(' and ')}.`,
      resume: mentor.resume,
      experiences: mentor.experiences || [],
      projects: mentor.projects || [],
      linkedin: mentor.linkedin,
      github: mentor.github
    };
    
    res.json(transformedMentor);
  } catch (error) {
    console.error('Error fetching mentor details:', error);
    res.status(500).json({ message: 'Error fetching mentor details', error });
  }
};

