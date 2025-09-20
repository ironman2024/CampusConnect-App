import Connection from '../models/Connection';
import MentorshipRequest from '../models/MentorshipRequest';
import TeamRequest from '../models/TeamRequest';

export interface UnifiedRequest {
  id: string;
  type: 'connection' | 'collaboration' | 'mentorship';
  from: string;
  to: string;
  title: string;
  description: string;
  tags: string[];
  status: 'pending' | 'accepted' | 'declined' | 'expired';
  priority: 'low' | 'medium' | 'high';
  createdAt: Date;
  expiresAt?: Date;
}

export class RequestManagementService {
  static async createConnectionRequest(data: {
    from: string;
    to: string;
    message: string;
    tags?: string[];
  }): Promise<UnifiedRequest> {
    const connection = await Connection.create({
      requester: data.from,
      recipient: data.to,
      message: data.message,
      status: 'pending',
      tags: data.tags || [],
      createdAt: new Date()
    });

    return this.formatRequest(connection, 'connection');
  }

  static async createCollaborationRequest(data: {
    from: string;
    to: string;
    projectTitle: string;
    description: string;
    skills: string[];
    timeline?: string;
    tags?: string[];
  }): Promise<UnifiedRequest> {
    const collaboration = await TeamRequest.create({
      requester: data.from,
      recipient: data.to,
      projectTitle: data.projectTitle,
      description: data.description,
      requiredSkills: data.skills,
      timeline: data.timeline,
      status: 'pending',
      tags: data.tags || [],
      type: 'collaboration',
      createdAt: new Date()
    });

    return this.formatRequest(collaboration, 'collaboration');
  }

  static async createMentorshipRequest(data: {
    from: string;
    to: string;
    goals: string[];
    description: string;
    duration?: string;
    tags?: string[];
  }): Promise<UnifiedRequest> {
    const mentorship = await MentorshipRequest.create({
      mentee: data.from,
      mentor: data.to,
      goals: data.goals,
      description: data.description,
      duration: data.duration,
      status: 'pending',
      tags: data.tags || [],
      createdAt: new Date()
    });

    return this.formatRequest(mentorship, 'mentorship');
  }

  static async getUnifiedRequests(userId: string): Promise<{
    incoming: UnifiedRequest[];
    outgoing: UnifiedRequest[];
  }> {
    const [connections, collaborations, mentorships] = await Promise.all([
      Connection.find({
        $or: [{ requester: userId }, { recipient: userId }],
        status: 'pending'
      }),
      TeamRequest.find({
        $or: [{ requester: userId }, { recipient: userId }],
        status: 'pending'
      }),
      MentorshipRequest.find({
        $or: [{ mentee: userId }, { mentor: userId }],
        status: 'pending'
      })
    ]);

    const allRequests = [
      ...connections.map((r: any) => this.formatRequest(r, 'connection')),
      ...collaborations.map((r: any) => this.formatRequest(r, 'collaboration')),
      ...mentorships.map((r: any) => this.formatRequest(r, 'mentorship'))
    ];

    return {
      incoming: allRequests.filter(r => r.to === userId),
      outgoing: allRequests.filter(r => r.from === userId)
    };
  }

  static async respondToRequest(
    requestId: string, 
    type: 'connection' | 'collaboration' | 'mentorship',
    response: 'accept' | 'decline'
  ): Promise<void> {
    const updateData = { 
      status: response === 'accept' ? 'accepted' : 'declined',
      respondedAt: new Date()
    };
    
    switch (type) {
      case 'connection':
        await Connection.findByIdAndUpdate(requestId, updateData);
        break;
      case 'collaboration':
        await TeamRequest.findByIdAndUpdate(requestId, updateData);
        break;
      case 'mentorship':
        await MentorshipRequest.findByIdAndUpdate(requestId, updateData);
        break;
      default:
        throw new Error('Invalid request type');
    }
  }

  static async getRequestsByTags(tags: string[]): Promise<UnifiedRequest[]> {
    const [connections, collaborations, mentorships] = await Promise.all([
      Connection.find({ tags: { $in: tags }, status: 'pending' }),
      TeamRequest.find({ tags: { $in: tags }, status: 'pending' }),
      MentorshipRequest.find({ tags: { $in: tags }, status: 'pending' })
    ]);

    return [
      ...connections.map((r: any) => this.formatRequest(r, 'connection')),
      ...collaborations.map((r: any) => this.formatRequest(r, 'collaboration')),
      ...mentorships.map((r: any) => this.formatRequest(r, 'mentorship'))
    ];
  }

  private static formatRequest(request: any, type: 'connection' | 'collaboration' | 'mentorship'): UnifiedRequest {
    const baseRequest = {
      id: request._id.toString(),
      type,
      status: request.status,
      createdAt: request.createdAt,
      tags: request.tags || []
    };

    switch (type) {
      case 'connection':
        return {
          ...baseRequest,
          from: request.requester.toString(),
          to: request.recipient.toString(),
          title: 'Connection Request',
          description: request.message || '',
          priority: 'medium'
        };
      case 'collaboration':
        return {
          ...baseRequest,
          from: request.requester.toString(),
          to: request.recipient.toString(),
          title: request.projectTitle || 'Collaboration Request',
          description: request.description || '',
          priority: 'high'
        };
      case 'mentorship':
        return {
          ...baseRequest,
          from: request.mentee.toString(),
          to: request.mentor.toString(),
          title: 'Mentorship Request',
          description: request.description || '',
          priority: 'high'
        };
      default:
        throw new Error('Invalid request type');
    }
  }

  private static getModelByType(type: string) {
    switch (type) {
      case 'connection': return Connection;
      case 'collaboration': return TeamRequest;
      case 'mentorship': return MentorshipRequest;
      default: throw new Error('Invalid request type');
    }
  }
}