import Alumni from '../models/Alumni';
import Connection from '../models/Connection';
import NetworkingRecommendation from '../models/NetworkingRecommendation';

interface SmartConnectRecommendation {
  alumniId: string;
  score: number;
  reasons: string[];
  type: 'mentor' | 'peer' | 'mentee' | 'collaborator';
}

export class SmartConnectService {
  static async generateRecommendations(userId: string): Promise<SmartConnectRecommendation[]> {
    const user = await Alumni.findById(userId);
    if (!user) throw new Error('User not found');

    const allAlumni = await Alumni.find({ _id: { $ne: userId } });
    const existingConnections = await Connection.find({ 
      $or: [{ requester: userId }, { recipient: userId }] 
    });
    
    const connectedIds = existingConnections.map((c: any) => 
      c.requester.toString() === userId ? c.recipient.toString() : c.requester.toString()
    );

    const recommendations = allAlumni
      .filter((alumni: any) => !connectedIds.includes(alumni._id.toString()))
      .map((alumni: any) => this.calculateCompatibilityScore(user, alumni))
      .filter((rec: any) => rec.score > 0.3)
      .sort((a: any, b: any) => b.score - a.score)
      .slice(0, 20);

    await this.saveRecommendations(userId, recommendations);
    return recommendations;
  }

  private static calculateCompatibilityScore(user: any, alumni: any): SmartConnectRecommendation {
    let score = 0;
    const reasons: string[] = [];
    let type: 'mentor' | 'peer' | 'mentee' | 'collaborator' = 'peer';

    // Skill overlap
    const skillOverlap = this.calculateSkillOverlap(user.skills || [], alumni.skills || []);
    if (skillOverlap > 0) {
      score += skillOverlap * 0.3;
      reasons.push(`${Math.round(skillOverlap * 100)}% skill match`);
    }

    // Industry alignment
    if (user.industry === alumni.industry) {
      score += 0.2;
      reasons.push('Same industry');
    }

    // Career level difference for mentorship
    const careerLevelDiff = (alumni.careerLevel || 0) - (user.careerLevel || 0);
    if (careerLevelDiff >= 2) {
      score += 0.25;
      type = 'mentor';
      reasons.push('Potential mentor');
    } else if (careerLevelDiff <= -2) {
      score += 0.15;
      type = 'mentee';
      reasons.push('Mentorship opportunity');
    }

    // Location proximity
    if (user.location?.city === alumni.location?.city) {
      score += 0.1;
      reasons.push('Same city');
    }

    // Graduation year proximity
    const yearDiff = Math.abs((user.graduationYear || 0) - (alumni.graduationYear || 0));
    if (yearDiff <= 2) {
      score += 0.1;
      reasons.push('Similar graduation year');
    }

    // Active collaboration interests
    if (user.lookingForCollaboration && alumni.openToCollaboration) {
      score += 0.15;
      type = 'collaborator';
      reasons.push('Open to collaboration');
    }

    return {
      alumniId: alumni._id.toString(),
      score,
      reasons,
      type
    };
  }

  private static calculateSkillOverlap(skills1: string[], skills2: string[]): number {
    const set1 = new Set(skills1.map(s => s.toLowerCase()));
    const set2 = new Set(skills2.map(s => s.toLowerCase()));
    const intersection = new Set([...set1].filter(x => set2.has(x)));
    return intersection.size / Math.max(set1.size, set2.size, 1);
  }

  static async createMicroCommunity(topic: string, memberIds: string[]): Promise<any> {
    const NetworkingGroup = require('../models/NetworkingGroup');
    
    return await NetworkingGroup.create({
      name: `${topic} Community`,
      description: `AI-generated community for ${topic} enthusiasts`,
      type: 'micro-community',
      members: memberIds,
      tags: [topic],
      isAIGenerated: true,
      createdAt: new Date()
    });
  }

  private static async saveRecommendations(userId: string, recommendations: SmartConnectRecommendation[]): Promise<void> {
    await NetworkingRecommendation.deleteMany({ userId });
    
    const docs = recommendations.map(rec => ({
      userId,
      recommendedUserId: rec.alumniId,
      score: rec.score,
      reasons: rec.reasons,
      type: rec.type,
      createdAt: new Date()
    }));

    await NetworkingRecommendation.insertMany(docs);
  }
}