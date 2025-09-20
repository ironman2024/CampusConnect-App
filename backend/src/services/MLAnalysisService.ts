import User from '../models/User';
import UserProfile from '../models/UserProfile';
import Message from '../models/Message';
import EventAttendance from '../models/EventAttendance';
import Donation from '../models/Donation';

export class MLAnalysisService {
  static async analyzeCommunicationStyle(userId: string) {
    const messages = await Message.find({ sender: userId }).limit(50);
    
    if (messages.length === 0) return null;

    const textSamples = messages.map(m => m.content).join(' ');
    
    // NLP analysis (simplified)
    const formality = this.calculateFormality(textSamples);
    const verbosity = this.calculateVerbosity(messages);
    const avgResponseTime = await this.calculateResponseTime(userId);

    return {
      formality,
      verbosity,
      responseTime: avgResponseTime,
      preferredMedium: this.inferPreferredMedium(messages)
    };
  }

  static async analyzeAvailabilityPattern(userId: string) {
    const messages = await Message.find({ sender: userId })
      .select('createdAt')
      .sort({ createdAt: -1 })
      .limit(100);

    const hourCounts = new Array(24).fill(0);
    const dayCounts = new Array(7).fill(0);

    messages.forEach(msg => {
      const date = new Date(msg.createdAt);
      hourCounts[date.getHours()]++;
      dayCounts[date.getDay()]++;
    });

    const weekdayHours = this.getActiveHours(hourCounts, messages.filter(m => {
      const day = new Date(m.createdAt).getDay();
      return day >= 1 && day <= 5;
    }));

    const weekendHours = this.getActiveHours(hourCounts, messages.filter(m => {
      const day = new Date(m.createdAt).getDay();
      return day === 0 || day === 6;
    }));

    return {
      weekdayHours,
      weekendHours,
      preferredDays: this.getPreferredDays(dayCounts),
      responseRate: await this.calculateResponseRate(userId)
    };
  }

  static async calculateEngagementScore(userId: string) {
    const [eventCount, donationCount, messageCount, user] = await Promise.all([
      EventAttendance.countDocuments({ attendee: userId }),
      Donation.countDocuments({ donor: userId }),
      Message.countDocuments({ $or: [{ sender: userId }, { recipient: userId }] }),
      User.findById(userId).select('mentorshipStats')
    ]);

    const communityActivity = Math.min((messageCount || 0) / 10, 100);
    const eventAttendance = Math.min(eventCount * 10, 100);
    const mentorshipHistory = Math.min(((user as any)?.mentorshipStats?.successfulMentorships || 0) * 20, 100);
    const donationHistory = Math.min(donationCount * 25, 100);

    const overallScore = (communityActivity + eventAttendance + mentorshipHistory + donationHistory) / 4;

    return {
      communityActivity,
      eventAttendance,
      mentorshipHistory,
      donationHistory,
      overallScore
    };
  }

  static async predictDonationPropensity(userId: string) {
    const profile = await UserProfile.findOne({ userId });
    if (!profile) return 0;

    const { engagementScore, careerTrajectory } = profile;
    
    // ML model (simplified scoring)
    const communityWeight = 0.3;
    const careerWeight = 0.4;
    const historyWeight = 0.3;

    const score = (
      engagementScore.communityActivity * communityWeight +
      careerTrajectory.industryInfluence * careerWeight +
      engagementScore.donationHistory * historyWeight
    ) / 100;

    return Math.min(score, 1);
  }

  static async predictEventAttendance(eventId: string, userId: string) {
    const profile = await UserProfile.findOne({ userId });
    if (!profile) return 0;

    const pastAttendance = profile.engagementScore.eventAttendance / 100;
    const availability = profile.availabilityPattern.responseRate;
    const engagement = profile.engagementScore.overallScore / 100;

    // Simple prediction model
    return (pastAttendance * 0.4 + availability * 0.3 + engagement * 0.3);
  }

  private static calculateFormality(text: string): number {
    const formalWords = ['please', 'thank you', 'sincerely', 'regards', 'appreciate'];
    const casualWords = ['hey', 'cool', 'awesome', 'yeah', 'lol'];
    
    const formalCount = formalWords.reduce((count, word) => 
      count + (text.toLowerCase().match(new RegExp(word, 'g')) || []).length, 0);
    const casualCount = casualWords.reduce((count, word) => 
      count + (text.toLowerCase().match(new RegExp(word, 'g')) || []).length, 0);
    
    const total = formalCount + casualCount;
    return total > 0 ? formalCount / total : 0.5;
  }

  private static calculateVerbosity(messages: any[]): number {
    const avgLength = messages.reduce((sum, msg) => sum + msg.content.length, 0) / messages.length;
    return Math.min(avgLength / 200, 1); // Normalize to 0-1
  }

  private static async calculateResponseTime(userId: string): Promise<number> {
    // Simplified - would need conversation threading in real implementation
    return 4; // Default 4 hours
  }

  private static inferPreferredMedium(messages: any[]): string {
    return 'chat'; // Simplified - would analyze message patterns
  }

  private static getActiveHours(hourCounts: number[], messages: any[]): number[] {
    const threshold = Math.max(messages.length * 0.1, 1);
    return hourCounts.map((count, hour) => count >= threshold ? hour : -1).filter(h => h >= 0);
  }

  private static getPreferredDays(dayCounts: number[]): string[] {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const maxCount = Math.max(...dayCounts);
    const threshold = maxCount * 0.7;
    
    return dayCounts.map((count, index) => count >= threshold ? days[index] : null)
                   .filter(day => day !== null) as string[];
  }

  private static async calculateResponseRate(userId: string): Promise<number> {
    // Simplified - would calculate actual response rates
    return 0.8;
  }
}