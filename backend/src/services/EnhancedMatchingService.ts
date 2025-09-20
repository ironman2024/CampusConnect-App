import User from '../models/User';
import UserProfile from '../models/UserProfile';
import { MLAnalysisService } from './MLAnalysisService';

export class EnhancedMatchingService {
  static async findCompatibleMentors(menteeId: string, limit = 10) {
    const menteeProfile = await UserProfile.findOne({ userId: menteeId });
    const mentee = await User.findById(menteeId);
    
    if (!menteeProfile || !mentee) return [];

    const mentors = await User.find({ 
      role: 'alumni',
      mentorshipAvailability: true 
    }).populate('userProfile');

    const scoredMentors = await Promise.all(
      mentors.map(async (mentor) => ({
        mentor,
        score: await this.calculateCompatibilityScore(menteeProfile, mentor, mentee)
      }))
    );

    return scoredMentors
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(item => ({ ...item.mentor.toObject(), compatibilityScore: item.score }));
  }

  private static async calculateCompatibilityScore(
    menteeProfile: any, 
    mentor: any, 
    mentee: any
  ): Promise<number> {
    const mentorProfile = await UserProfile.findOne({ userId: mentor._id });
    if (!mentorProfile) return 0;

    // Skill compatibility (30%)
    const skillScore = this.calculateSkillMatch(mentee.skills, mentor.areasOfExpertise) * 0.3;

    // Communication style compatibility (25%)
    const commScore = this.calculateCommunicationCompatibility(
      menteeProfile.communicationStyle,
      mentorProfile.communicationStyle
    ) * 0.25;

    // Availability overlap (20%)
    const availScore = this.calculateAvailabilityOverlap(
      menteeProfile.availabilityPattern,
      mentorProfile.availabilityPattern
    ) * 0.2;

    // Personality compatibility (15%)
    const personalityScore = this.calculatePersonalityMatch(
      menteeProfile.personalityTraits,
      mentorProfile.personalityTraits
    ) * 0.15;

    // Engagement level (10%)
    const engagementScore = (mentorProfile.engagementScore.overallScore / 100) * 0.1;

    return skillScore + commScore + availScore + personalityScore + engagementScore;
  }

  private static calculateSkillMatch(menteeSkills: any[], mentorExpertise: any[]): number {
    if (!menteeSkills?.length || !mentorExpertise?.length) return 0;

    const menteeSkillNames = menteeSkills.map(s => s.name.toLowerCase());
    const mentorSkillNames = mentorExpertise.map(e => e.name.toLowerCase());

    const matches = menteeSkillNames.filter(skill => 
      mentorSkillNames.includes(skill)
    ).length;

    return matches / Math.max(menteeSkillNames.length, 1);
  }

  private static calculateCommunicationCompatibility(menteeComm: any, mentorComm: any): number {
    if (!menteeComm || !mentorComm) return 0.5;

    const formalityDiff = Math.abs(menteeComm.formality - mentorComm.formality);
    const verbosityDiff = Math.abs(menteeComm.verbosity - mentorComm.verbosity);
    const mediumMatch = menteeComm.preferredMedium === mentorComm.preferredMedium ? 1 : 0.5;

    return (1 - formalityDiff) * 0.4 + (1 - verbosityDiff) * 0.3 + mediumMatch * 0.3;
  }

  private static calculateAvailabilityOverlap(menteeAvail: any, mentorAvail: any): number {
    if (!menteeAvail || !mentorAvail) return 0.5;

    const dayOverlap = this.calculateArrayOverlap(
      menteeAvail.preferredDays || [],
      mentorAvail.preferredDays || []
    );

    const hourOverlap = this.calculateArrayOverlap(
      menteeAvail.weekdayHours || [],
      mentorAvail.weekdayHours || []
    );

    return (dayOverlap + hourOverlap) / 2;
  }

  private static calculatePersonalityMatch(menteeTraits: any, mentorTraits: any): number {
    if (!menteeTraits || !mentorTraits) return 0.5;

    const traits = ['openness', 'conscientiousness', 'extraversion', 'agreeableness'];
    const differences = traits.map(trait => 
      Math.abs((menteeTraits[trait] || 0.5) - (mentorTraits[trait] || 0.5))
    );

    const avgDifference = differences.reduce((sum, diff) => sum + diff, 0) / traits.length;
    return 1 - avgDifference;
  }

  private static calculateArrayOverlap(arr1: any[], arr2: any[]): number {
    if (!arr1.length || !arr2.length) return 0;
    
    const intersection = arr1.filter(item => arr2.includes(item));
    return intersection.length / Math.max(arr1.length, arr2.length);
  }

  static async generatePersonalizedRecommendations(userId: string) {
    const [mentors, events, jobs] = await Promise.all([
      this.findCompatibleMentors(userId, 5),
      this.recommendEvents(userId, 3),
      this.recommendJobs(userId, 5)
    ]);

    return { mentors, events, jobs };
  }

  private static async recommendEvents(userId: string, limit: number) {
    const Event = require('../models/Event').default;
    const events = await Event.find({ 
      date: { $gte: new Date() },
      status: 'upcoming'
    }).limit(20);

    const scoredEvents = await Promise.all(
      events.map(async (event: any) => ({
        event,
        attendanceProbability: await MLAnalysisService.predictEventAttendance(event._id, userId)
      }))
    );

    return scoredEvents
      .sort((a, b) => b.attendanceProbability - a.attendanceProbability)
      .slice(0, limit)
      .map(item => ({ ...item.event.toObject(), attendanceProbability: item.attendanceProbability }));
  }

  private static async recommendJobs(userId: string, limit: number) {
    const JobOpportunity = require('../models/JobOpportunity').default;
    const user = await User.findById(userId);
    
    if (!user) return [];

    const userSkills = user.skills?.map(s => s.name) || [];
    
    const jobs = await JobOpportunity.find({
      status: 'active',
      requiredSkills: { $in: userSkills }
    }).limit(limit);

    return jobs.map((job: any) => ({
      ...job.toObject(),
      skillMatch: this.calculateSkillMatch(user.skills, job.requiredSkills.map((s: string) => ({ name: s })))
    }));
  }
}