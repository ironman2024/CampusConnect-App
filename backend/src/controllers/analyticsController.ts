import { Request, Response } from 'express';
import Alumni from '../models/Alumni';
import EngagementScore from '../models/EngagementScore';
import CareerOutcome from '../models/CareerOutcome';

// Calculate engagement score
const calculateEngagementScore = async (alumniId: string) => {
  const alumni = await Alumni.findById(alumniId);
  if (!alumni) return 0;

  let score = 0;
  
  // Event attendance (0-20 points)
  score += Math.min(alumni.eventAttendance.length * 2, 20);
  
  // Profile completeness (0-20 points)
  const fields = [alumni.currentCompany, alumni.linkedinProfile, alumni.skills?.length];
  score += (fields.filter(f => f).length / fields.length) * 20;
  
  // Donation frequency (0-25 points)
  score += Math.min(alumni.donationHistory.length * 5, 25);
  
  // Mentorship participation (0-20 points)
  score += alumni.mentorshipAvailable ? 20 : 0;
  
  // Network activity (0-15 points)
  score += alumni.careerMilestones.length * 3;

  return Math.min(score, 100);
};

export const updateEngagementScores = async (req: Request, res: Response) => {
  try {
    const alumni = await Alumni.find({ isActive: true });
    
    for (const alum of alumni) {
      const score = await calculateEngagementScore(alum._id);
      
      await EngagementScore.findOneAndUpdate(
        { alumniId: alum._id },
        { 
          score,
          lastCalculated: new Date(),
          factors: {
            eventAttendance: Math.min(alum.eventAttendance.length * 2, 20),
            profileCompleteness: 20, // simplified
            donationFrequency: Math.min(alum.donationHistory.length * 5, 25),
            mentorshipParticipation: alum.mentorshipAvailable ? 20 : 0,
            networkActivity: alum.careerMilestones.length * 3
          }
        },
        { upsert: true }
      );
    }
    
    res.json({ message: 'Engagement scores updated', count: alumni.length });
  } catch (error) {
    res.status(500).json({ message: 'Error updating scores', error });
  }
};

export const getEngagementAnalytics = async (req: Request, res: Response) => {
  try {
    const avgScore = await EngagementScore.aggregate([
      { $group: { _id: null, avgScore: { $avg: '$score' } } }
    ]);

    const scoreDistribution = await EngagementScore.aggregate([
      { $bucket: {
        groupBy: '$score',
        boundaries: [0, 20, 40, 60, 80, 100],
        default: 'Other',
        output: { count: { $sum: 1 } }
      }}
    ]);

    const topEngaged = await EngagementScore.find()
      .populate('alumniId', 'userId')
      .sort({ score: -1 })
      .limit(10);

    res.json({
      avgScore: avgScore[0]?.avgScore || 0,
      scoreDistribution,
      topEngaged
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching engagement analytics', error });
  }
};

export const getCareerOutcomes = async (req: Request, res: Response) => {
  try {
    const employmentRate = await CareerOutcome.aggregate([
      { $group: {
        _id: '$employmentStatus',
        count: { $sum: 1 }
      }}
    ]);

    const avgSalaryByYear = await CareerOutcome.aggregate([
      { $match: { currentSalary: { $exists: true } } },
      { $group: {
        _id: '$graduationYear',
        avgSalary: { $avg: '$currentSalary' },
        count: { $sum: 1 }
      }},
      { $sort: { _id: 1 } }
    ]);

    const avgTimeToJob = await CareerOutcome.aggregate([
      { $match: { timeToFirstJob: { $exists: true } } },
      { $group: { _id: null, avgDays: { $avg: '$timeToFirstJob' } } }
    ]);

    res.json({
      employmentRate,
      avgSalaryByYear,
      avgTimeToJob: avgTimeToJob[0]?.avgDays || 0
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching career outcomes', error });
  }
};

export const getDonationAnalytics = async (req: Request, res: Response) => {
  try {
    const donationTrends = await Alumni.aggregate([
      { $unwind: '$donationHistory' },
      { $group: {
        _id: { 
          year: { $year: '$donationHistory.date' },
          month: { $month: '$donationHistory.date' }
        },
        totalAmount: { $sum: '$donationHistory.amount' },
        count: { $sum: 1 }
      }},
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    const donorSegments = await Alumni.aggregate([
      { $addFields: { 
        totalDonated: { $sum: '$donationHistory.amount' },
        donationCount: { $size: '$donationHistory' }
      }},
      { $bucket: {
        groupBy: '$totalDonated',
        boundaries: [0, 100, 500, 1000, 5000],
        default: 'Major Donor',
        output: { count: { $sum: 1 } }
      }}
    ]);

    res.json({ donationTrends, donorSegments });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching donation analytics', error });
  }
};

export const getGeographicAnalytics = async (req: Request, res: Response) => {
  try {
    const locationDistribution = await Alumni.aggregate([
      { $match: { location: { $exists: true, $ne: null } } },
      { $group: { _id: '$location', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 20 }
    ]);

    const industryByLocation = await Alumni.aggregate([
      { $match: { location: { $exists: true }, industry: { $exists: true } } },
      { $group: {
        _id: { location: '$location', industry: '$industry' },
        count: { $sum: 1 }
      }},
      { $sort: { count: -1 } }
    ]);

    res.json({ locationDistribution, industryByLocation });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching geographic analytics', error });
  }
};

export const getProgramROI = async (req: Request, res: Response) => {
  try {
    // Simplified ROI calculation
    const programCosts = 50000; // Example fixed cost
    
    const totalDonations = await Alumni.aggregate([
      { $unwind: '$donationHistory' },
      { $group: { _id: null, total: { $sum: '$donationHistory.amount' } } }
    ]);

    const engagementValue = await EngagementScore.aggregate([
      { $group: { _id: null, avgScore: { $avg: '$score' } } }
    ]);

    const roi = {
      programCost: programCosts,
      totalDonations: totalDonations[0]?.total || 0,
      engagementScore: engagementValue[0]?.avgScore || 0,
      roi: ((totalDonations[0]?.total || 0) - programCosts) / programCosts * 100
    };

    res.json(roi);
  } catch (error) {
    res.status(500).json({ message: 'Error calculating ROI', error });
  }
};