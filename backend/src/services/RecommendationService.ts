import { IUser } from '../models/User';
import { RecommendationLog, UserInteraction, FeatureStore, RecommendationExplanation } from '../models/RecommendationModels';
import User from '../models/User';
import MentorshipRequest from '../models/MentorshipRequest';
import mongoose from 'mongoose';

export interface RecommendationResult {
  mentorId: string;
  mentor: IUser;
  score: number;
  algorithm: string;
  explanations: {
    type: string;
    reason: string;
    confidence: number;
  }[];
}

export interface RecommendationOptions {
  limit?: number;
  algorithm?: 'hybrid' | 'content' | 'collaborative' | 'popularity';
  diversityWeight?: number;
  excludeRequested?: boolean;
}

export class RecommendationService {
  
  /**
   * Get personalized mentor recommendations for a student
   */
  async getRecommendations(
    userId: string, 
    options: RecommendationOptions = {}
  ): Promise<RecommendationResult[]> {
    const {
      limit = 10,
      algorithm = 'hybrid',
      diversityWeight = 0.2,
      excludeRequested = true
    } = options;

    try {
      // Get user profile
      const user = await User.findById(userId).lean();
      if (!user) throw new Error('User not found');

      // Get available mentors
      const mentors = await this.getAvailableMentors(userId, excludeRequested);
      if (mentors.length === 0) return [];

      let recommendations: RecommendationResult[] = [];

      switch (algorithm) {
        case 'content':
          recommendations = await this.contentBasedRecommendations(user, mentors);
          break;
        case 'collaborative':
          recommendations = await this.collaborativeFilteringRecommendations(user, mentors);
          break;
        case 'popularity':
          recommendations = await this.popularityBasedRecommendations(mentors);
          break;
        case 'hybrid':
        default:
          recommendations = await this.hybridRecommendations(user, mentors);
          break;
      }

      // Apply diversity filter
      if (diversityWeight > 0) {
        recommendations = this.applyDiversityFilter(recommendations, diversityWeight);
      }

      // Limit results
      recommendations = recommendations.slice(0, limit);

      // Log recommendations
      await this.logRecommendations(userId, recommendations, algorithm);

      return recommendations;
    } catch (error) {
      console.error('Error generating recommendations:', error);
      throw error;
    }
  }

  /**
   * Content-based filtering using profile similarity
   */
  private async contentBasedRecommendations(
    user: IUser, 
    mentors: IUser[]
  ): Promise<RecommendationResult[]> {
    const recommendations: RecommendationResult[] = [];

    for (const mentor of mentors) {
      const score = this.calculateContentSimilarity(user, mentor);
      const explanations = this.generateContentExplanations(user, mentor, score);
      
      recommendations.push({
        mentorId: mentor._id.toString(),
        mentor,
        score,
        algorithm: 'content',
        explanations
      });
    }

    return recommendations.sort((a, b) => b.score - a.score);
  }

  /**
   * Collaborative filtering based on similar users' preferences
   */
  private async collaborativeFilteringRecommendations(
    user: IUser, 
    mentors: IUser[]
  ): Promise<RecommendationResult[]> {
    // Find similar users based on past mentorship requests and ratings
    const similarUsers = await this.findSimilarUsers(user._id.toString());
    const recommendations: RecommendationResult[] = [];

    for (const mentor of mentors) {
      const score = await this.calculateCollaborativeScore(user, mentor, similarUsers);
      const explanations = this.generateCollaborativeExplanations(mentor, similarUsers);
      
      recommendations.push({
        mentorId: mentor._id.toString(),
        mentor,
        score,
        algorithm: 'collaborative',
        explanations
      });
    }

    return recommendations.sort((a, b) => b.score - a.score);
  }

  /**
   * Popularity-based recommendations for cold start
   */
  private async popularityBasedRecommendations(mentors: IUser[]): Promise<RecommendationResult[]> {
    const recommendations: RecommendationResult[] = [];

    for (const mentor of mentors) {
      // Calculate popularity score based on ratings and mentorship count
      const popularityScore = this.calculatePopularityScore(mentor);
      
      recommendations.push({
        mentorId: mentor._id.toString(),
        mentor,
        score: popularityScore,
        algorithm: 'popularity',
        explanations: [{
          type: 'high_rating',
          reason: `Highly rated mentor with ${mentor.mentorRating?.toFixed(1)} stars`,
          confidence: 0.8
        }]
      });
    }

    return recommendations.sort((a, b) => b.score - a.score);
  }

  /**
   * Hybrid approach combining multiple algorithms
   */
  private async hybridRecommendations(
    user: IUser, 
    mentors: IUser[]
  ): Promise<RecommendationResult[]> {
    // Get recommendations from different algorithms
    const contentRecs = await this.contentBasedRecommendations(user, mentors);
    const collaborativeRecs = await this.collaborativeFilteringRecommendations(user, mentors);
    const popularityRecs = await this.popularityBasedRecommendations(mentors);

    // Combine scores with weights
    const weights = {
      content: 0.4,
      collaborative: 0.4,
      popularity: 0.2
    };

    const combinedScores = new Map<string, {
      mentor: IUser;
      totalScore: number;
      explanations: any[];
    }>();

    // Process content-based scores
    contentRecs.forEach(rec => {
      combinedScores.set(rec.mentorId, {
        mentor: rec.mentor,
        totalScore: rec.score * weights.content,
        explanations: rec.explanations
      });
    });

    // Add collaborative scores
    collaborativeRecs.forEach(rec => {
      const existing = combinedScores.get(rec.mentorId);
      if (existing) {
        existing.totalScore += rec.score * weights.collaborative;
        existing.explanations.push(...rec.explanations);
      }
    });

    // Add popularity scores
    popularityRecs.forEach(rec => {
      const existing = combinedScores.get(rec.mentorId);
      if (existing) {
        existing.totalScore += rec.score * weights.popularity;
        existing.explanations.push(...rec.explanations);
      }
    });

    // Convert to recommendations array
    const recommendations: RecommendationResult[] = Array.from(combinedScores.entries())
      .map(([mentorId, data]) => ({
        mentorId,
        mentor: data.mentor,
        score: data.totalScore,
        algorithm: 'hybrid',
        explanations: data.explanations.slice(0, 3) // Limit explanations
      }));

    return recommendations.sort((a, b) => b.score - a.score);
  }

  /**
   * Calculate content-based similarity between user and mentor
   */
  private calculateContentSimilarity(user: IUser, mentor: IUser): number {
    let score = 0;
    let factors = 0;

    // Department match
    if (user.department && mentor.department) {
      score += user.department === mentor.department ? 0.3 : 0;
      factors++;
    }

    // Skills overlap
    if (user.skills && mentor.areasOfExpertise) {
      const userSkills = user.skills.map(s => s.name.toLowerCase());
      const mentorExpertise = mentor.areasOfExpertise.map(e => e.name.toLowerCase());
      const overlap = userSkills.filter(skill => 
        mentorExpertise.some(expertise => expertise.includes(skill) || skill.includes(expertise))
      ).length;
      
      if (userSkills.length > 0) {
        score += (overlap / userSkills.length) * 0.4;
        factors++;
      }
    }

    // Role preference (students might prefer alumni over faculty or vice versa)
    if (mentor.role === 'alumni') {
      score += 0.1; // Slight preference for alumni
    }

    // Rating boost
    if (mentor.mentorRating && mentor.mentorRating > 4) {
      score += 0.2;
    }

    factors = Math.max(factors, 1);
    return Math.min(score / factors, 1);
  }

  /**
   * Find users similar to the current user based on past interactions
   */
  private async findSimilarUsers(userId: string): Promise<string[]> {
    // Find users who have requested mentorship from similar mentors
    const userRequests = await MentorshipRequest.find({ 
      mentee: userId,
      status: { $in: ['accepted', 'completed'] }
    }).select('mentor').lean();

    if (userRequests.length === 0) return [];

    const mentorIds = userRequests.map(req => req.mentor);
    
    // Find other users who requested the same mentors
    const similarUserRequests = await MentorshipRequest.find({
      mentor: { $in: mentorIds },
      mentee: { $ne: userId },
      status: { $in: ['accepted', 'completed'] }
    }).select('mentee').lean();

    // Count occurrences and return top similar users
    const userCounts = new Map<string, number>();
    similarUserRequests.forEach(req => {
      const menteeId = req.mentee.toString();
      userCounts.set(menteeId, (userCounts.get(menteeId) || 0) + 1);
    });

    return Array.from(userCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([userId]) => userId);
  }

  /**
   * Calculate collaborative filtering score
   */
  private async calculateCollaborativeScore(
    user: IUser, 
    mentor: IUser, 
    similarUsers: string[]
  ): Promise<number> {
    if (similarUsers.length === 0) return 0;

    // Check how many similar users have interacted with this mentor
    const interactions = await UserInteraction.find({
      userId: { $in: similarUsers },
      targetId: mentor._id,
      interactionType: { $in: ['request', 'rate'] }
    }).lean();

    const positiveInteractions = interactions.filter(interaction => 
      interaction.interactionType === 'request' || 
      (interaction.interactionType === 'rate' && (interaction.value || 0) >= 4)
    );

    return positiveInteractions.length / similarUsers.length;
  }

  /**
   * Calculate popularity score based on ratings and activity
   */
  private calculatePopularityScore(mentor: IUser): number {
    const rating = mentor.mentorRating || 0;
    const ratingCount = mentor.totalRatings || 0;
    const mentorshipCount = mentor.mentorshipStats?.successfulMentorships || 0;

    // Weighted score considering rating, number of ratings, and mentorship count
    const ratingScore = (rating / 5) * 0.5;
    const popularityScore = Math.min(ratingCount / 10, 1) * 0.3;
    const experienceScore = Math.min(mentorshipCount / 20, 1) * 0.2;

    return ratingScore + popularityScore + experienceScore;
  }

  /**
   * Apply diversity filter to recommendations
   */
  private applyDiversityFilter(
    recommendations: RecommendationResult[], 
    diversityWeight: number
  ): RecommendationResult[] {
    if (recommendations.length <= 1) return recommendations;

    const diverseRecs: RecommendationResult[] = [];
    const usedDepartments = new Set<string>();
    const usedRoles = new Set<string>();

    // Sort by score first
    const sortedRecs = [...recommendations].sort((a, b) => b.score - a.score);

    for (const rec of sortedRecs) {
      let diversityBonus = 0;
      
      // Bonus for department diversity
      if (!usedDepartments.has(rec.mentor.department || '')) {
        diversityBonus += 0.1;
        usedDepartments.add(rec.mentor.department || '');
      }

      // Bonus for role diversity
      if (!usedRoles.has(rec.mentor.role)) {
        diversityBonus += 0.05;
        usedRoles.add(rec.mentor.role);
      }

      // Apply diversity bonus
      rec.score = rec.score * (1 - diversityWeight) + diversityBonus * diversityWeight;
      diverseRecs.push(rec);
    }

    return diverseRecs.sort((a, b) => b.score - a.score);
  }

  /**
   * Get available mentors (excluding those already requested)
   */
  private async getAvailableMentors(userId: string, excludeRequested: boolean): Promise<IUser[]> {
    const query: any = {
      role: { $in: ['faculty', 'alumni'] },
      mentorshipAvailable: { $ne: false },
      _id: { $ne: userId }
    };

    if (excludeRequested) {
      // Exclude mentors already requested by this user
      const requestedMentors = await MentorshipRequest.find({
        mentee: userId,
        status: { $in: ['pending', 'accepted'] }
      }).select('mentor').lean();

      if (requestedMentors.length > 0) {
        const requestedIds = requestedMentors.map(req => req.mentor);
        query._id = { $nin: [...requestedIds, userId] };
      }
    }

    return User.find(query).lean();
  }

  /**
   * Generate explanations for content-based recommendations
   */
  private generateContentExplanations(user: IUser, mentor: IUser, score: number): any[] {
    const explanations: any[] = [];

    // Department match
    if (user.department === mentor.department) {
      explanations.push({
        type: 'department_match',
        reason: `Same department: ${user.department}`,
        confidence: 0.9
      });
    }

    // Skills match
    if (user.skills && mentor.areasOfExpertise) {
      const userSkills = user.skills.map(s => s.name.toLowerCase());
      const mentorExpertise = mentor.areasOfExpertise.map(e => e.name.toLowerCase());
      const matchingSkills = userSkills.filter(skill => 
        mentorExpertise.some(expertise => expertise.includes(skill))
      );

      if (matchingSkills.length > 0) {
        explanations.push({
          type: 'skill_match',
          reason: `Matching skills: ${matchingSkills.slice(0, 3).join(', ')}`,
          confidence: 0.8
        });
      }
    }

    // High rating
    if (mentor.mentorRating && mentor.mentorRating >= 4.5) {
      explanations.push({
        type: 'high_rating',
        reason: `Highly rated mentor (${mentor.mentorRating.toFixed(1)}/5.0)`,
        confidence: 0.7
      });
    }

    return explanations;
  }

  /**
   * Generate explanations for collaborative filtering
   */
  private generateCollaborativeExplanations(mentor: IUser, similarUsers: string[]): any[] {
    return [{
      type: 'peer_recommendation',
      reason: `Students with similar interests found this mentor helpful`,
      confidence: 0.6
    }];
  }

  /**
   * Log recommendations for analytics and feedback
   */
  private async logRecommendations(
    userId: string, 
    recommendations: RecommendationResult[], 
    algorithm: string
  ): Promise<void> {
    try {
      const sessionId = new mongoose.Types.ObjectId().toString();
      
      await RecommendationLog.create({
        userId,
        recommendedMentors: recommendations.map((rec, index) => ({
          mentorId: rec.mentorId,
          score: rec.score,
          algorithm: rec.algorithm,
          rank: index + 1
        })),
        algorithm,
        context: {
          timestamp: new Date()
        },
        feedback: {
          clicked: [],
          requested: [],
          ignored: [],
          rated: []
        },
        sessionId
      });

      // Store explanations
      for (const rec of recommendations) {
        await RecommendationExplanation.create({
          userId,
          mentorId: rec.mentorId,
          explanations: rec.explanations
        });
      }
    } catch (error) {
      console.error('Error logging recommendations:', error);
    }
  }

  /**
   * Record user feedback on recommendations
   */
  async recordFeedback(
    userId: string, 
    mentorId: string, 
    action: 'click' | 'request' | 'ignore' | 'rate',
    value?: number
  ): Promise<void> {
    try {
      // Record interaction
      await UserInteraction.create({
        userId,
        targetId: mentorId,
        interactionType: action,
        value,
        context: {
          source: 'recommendations',
          timestamp: new Date()
        }
      });

      // Update recommendation log
      const recentLog = await RecommendationLog.findOne({
        userId,
        'recommendedMentors.mentorId': mentorId
      }).sort({ createdAt: -1 });

      if (recentLog) {
        switch (action) {
          case 'click':
            recentLog.feedback.clicked.push(new mongoose.Types.ObjectId(mentorId));
            break;
          case 'request':
            recentLog.feedback.requested.push(new mongoose.Types.ObjectId(mentorId));
            break;
          case 'ignore':
            recentLog.feedback.ignored.push(new mongoose.Types.ObjectId(mentorId));
            break;
          case 'rate':
            if (value) {
              recentLog.feedback.rated.push({
                mentorId: new mongoose.Types.ObjectId(mentorId),
                rating: value,
                timestamp: new Date()
              });
            }
            break;
        }
        await recentLog.save();
      }
    } catch (error) {
      console.error('Error recording feedback:', error);
    }
  }

  /**
   * Get recommendation explanations for a specific mentor
   */
  async getRecommendationExplanation(userId: string, mentorId: string): Promise<any> {
    try {
      const explanation = await RecommendationExplanation.findOne({
        userId,
        mentorId
      }).sort({ createdAt: -1 });

      return explanation?.explanations || [];
    } catch (error) {
      console.error('Error getting explanation:', error);
      return [];
    }
  }

  /**
   * Get user's recommendation history
   */
  async getUserRecommendationHistory(userId: string, limit: number = 10, skip: number = 0): Promise<any[]> {
    try {
      const history = await RecommendationLog.find({ userId })
        .sort({ createdAt: -1 })
        .limit(limit)
        .skip(skip)
        .populate('recommendedMentors.mentorId', 'name role department avatar rating')
        .lean();

      return history;
    } catch (error) {
      console.error('Error getting recommendation history:', error);
      return [];
    }
  }
}