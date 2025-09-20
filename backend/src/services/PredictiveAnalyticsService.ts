import UserProfile from '../models/UserProfile';
import Alumni from '../models/Alumni';
import { MLAnalysisService } from './MLAnalysisService';

export class PredictiveAnalyticsService {
  static async identifyDonationProspects(institutionId: string, threshold = 0.7) {
    const alumni = await Alumni.find({ institutionId }).populate('userId');
    
    const prospects = await Promise.all(
      alumni.map(async (alumnus) => {
        const propensity = await MLAnalysisService.predictDonationPropensity(alumnus.userId._id.toString());
        return {
          alumnus,
          donationPropensity: propensity,
          recommendedAmount: this.calculateRecommendedDonation(propensity, alumnus)
        };
      })
    );

    return prospects
      .filter(p => p.donationPropensity >= threshold)
      .sort((a, b) => b.donationPropensity - a.donationPropensity);
  }

  static async predictEventAttendees(eventId: string, threshold = 0.5) {
    const Event = require('../models/Event').default;
    const event = await Event.findById(eventId);
    
    if (!event) return [];

    const alumni = await Alumni.find({}).populate('userId');
    
    const predictions = await Promise.all(
      alumni.map(async (alumnus) => {
        const probability = await MLAnalysisService.predictEventAttendance(eventId, alumnus.userId._id.toString());
        return {
          alumnus,
          attendanceProbability: probability,
          recommendedInvite: probability >= threshold
        };
      })
    );

    return predictions
      .filter(p => p.recommendedInvite)
      .sort((a, b) => b.attendanceProbability - a.attendanceProbability);
  }

  static async generateEngagementInsights(institutionId: string) {
    const alumni = await Alumni.find({ institutionId }).populate('userId');
    const profiles = await UserProfile.find({
      userId: { $in: alumni.map(a => a.userId) }
    });

    const insights = {
      totalAlumni: alumni.length,
      activeAlumni: profiles.filter(p => p.engagementScore.overallScore > 50).length,
      donationProspects: 0,
      communicationPreferences: this.analyzeCommunicationPreferences(profiles),
      availabilityPatterns: this.analyzeAvailabilityPatterns(profiles),
      engagementTrends: this.analyzeEngagementTrends(profiles)
    };

    // Count donation prospects
    for (const alumnus of alumni) {
      const propensity = await MLAnalysisService.predictDonationPropensity(alumnus.userId._id.toString());
      if (propensity > 0.6) insights.donationProspects++;
    }

    return insights;
  }

  static async recommendOptimalEventTiming(institutionId: string) {
    const profiles = await UserProfile.find({}).populate({
      path: 'userId',
      match: { institutionId }
    });

    const hourCounts = new Array(24).fill(0);
    const dayCounts = new Array(7).fill(0);

    profiles.forEach(profile => {
      profile.availabilityPattern.weekdayHours?.forEach(hour => hourCounts[hour]++);
      profile.availabilityPattern.preferredDays?.forEach(day => {
        const dayIndex = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].indexOf(day);
        if (dayIndex >= 0) dayCounts[dayIndex]++;
      });
    });

    const optimalHour = hourCounts.indexOf(Math.max(...hourCounts));
    const optimalDay = dayCounts.indexOf(Math.max(...dayCounts));
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

    return {
      optimalHour,
      optimalDay: dayNames[optimalDay],
      expectedAttendance: Math.max(...dayCounts) / profiles.length,
      recommendations: {
        bestTime: `${dayNames[optimalDay]} at ${optimalHour}:00`,
        expectedTurnout: `${Math.round((Math.max(...dayCounts) / profiles.length) * 100)}%`
      }
    };
  }

  private static calculateRecommendedDonation(propensity: number, alumnus: any): number {
    const baseAmount = 100;
    const careerMultiplier = this.getCareerMultiplier(alumnus.currentPosition);
    return Math.round(baseAmount * propensity * careerMultiplier);
  }

  private static getCareerMultiplier(position?: string): number {
    const multipliers: Record<string, number> = {
      'entry': 1,
      'mid': 2,
      'senior': 4,
      'executive': 8
    };
    return multipliers[position || 'entry'] || 1;
  }

  private static analyzeCommunicationPreferences(profiles: any[]) {
    const preferences = profiles.reduce((acc, profile) => {
      const medium = profile.communicationStyle?.preferredMedium || 'email';
      acc[medium] = (acc[medium] || 0) + 1;
      return acc;
    }, {});

    return Object.entries(preferences).map(([medium, count]) => ({
      medium,
      percentage: Math.round((count as number / profiles.length) * 100)
    }));
  }

  private static analyzeAvailabilityPatterns(profiles: any[]) {
    const timezones = profiles.reduce((acc, profile) => {
      const tz = profile.availabilityPattern?.timezone || 'UTC';
      acc[tz] = (acc[tz] || 0) + 1;
      return acc;
    }, {});

    return {
      primaryTimezone: Object.keys(timezones).reduce((a, b) => timezones[a] > timezones[b] ? a : b),
      distribution: timezones
    };
  }

  private static analyzeEngagementTrends(profiles: any[]) {
    const avgEngagement = profiles.reduce((sum, profile) => 
      sum + (profile.engagementScore?.overallScore || 0), 0) / profiles.length;

    const highEngagement = profiles.filter(p => 
      (p.engagementScore?.overallScore || 0) > 70).length;

    return {
      averageScore: Math.round(avgEngagement),
      highEngagementCount: highEngagement,
      engagementRate: Math.round((highEngagement / profiles.length) * 100)
    };
  }
}