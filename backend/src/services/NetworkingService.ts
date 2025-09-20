import NetworkingGroup from '../models/NetworkingGroup';
import NetworkingRecommendation from '../models/NetworkingRecommendation';
import Connection from '../models/Connection';
import User from '../models/User';
import Notification from '../models/Notification';
import DefaultGroupService from './DefaultGroupService';

class NetworkingService {
  // Generate alumni networking recommendations
  async generateRecommendations(userId: string) {
    const user = await User.findById(userId);
    if (!user || user.userType !== 'alumni') return [];

    const recommendations = [];
    
    // Industry-based recommendations
    if (user.industry) {
      const industryMatches = await User.find({
        _id: { $ne: userId },
        userType: 'alumni',
        industry: user.industry
      }).limit(5);

      for (const match of industryMatches) {
        recommendations.push({
          user: userId,
          recommendedUser: match._id,
          score: 85,
          reasons: [`Works in ${user.industry}`, 'Alumni connection'],
          type: 'industry_match',
          metadata: { commonIndustries: [user.industry] }
        });
      }
    }

    // Location-based recommendations
    if (user.location) {
      const locationMatches = await User.find({
        _id: { $ne: userId },
        userType: 'alumni',
        location: { $regex: user.location, $options: 'i' }
      }).limit(5);

      for (const match of locationMatches) {
        recommendations.push({
          user: userId,
          recommendedUser: match._id,
          score: 75,
          reasons: [`Located in ${user.location}`, 'Alumni connection'],
          type: 'location_match',
          metadata: { locationDistance: 0 }
        });
      }
    }

    // Save recommendations
    await NetworkingRecommendation.deleteMany({ user: userId });
    if (recommendations.length > 0) {
      await NetworkingRecommendation.insertMany(recommendations);
    }

    return recommendations;
  }

  // Get recommendations for user
  async getRecommendations(userId: string, limit = 10) {
    return NetworkingRecommendation.find({ 
      user: userId, 
      status: 'pending' 
    })
    .populate('recommendedUser', 'name avatar industry location graduationYear')
    .sort({ score: -1 })
    .limit(limit);
  }

  // Create networking group
  async createNetworkingGroup(groupData: any, creatorId: string) {
    const group = new NetworkingGroup({
      ...groupData,
      admins: [creatorId],
      members: [creatorId],
      memberCount: 1
    });

    await group.save();
    await this.populateGroupMembers(group._id);
    return group;
  }

  // Auto-populate group members based on criteria
  async populateGroupMembers(groupId: string) {
    const group = await NetworkingGroup.findById(groupId);
    if (!group) return;

    const query: any = { userType: 'alumni' };
    
    if (group.criteria.industry) {
      query.industry = group.criteria.industry;
    }
    if (group.criteria.location?.city) {
      query.location = { $regex: group.criteria.location.city, $options: 'i' };
    }
    if (group.criteria.graduationYear) {
      query.graduationYear = group.criteria.graduationYear;
    }

    const eligibleUsers = await User.find(query).select('_id');
    const memberIds = eligibleUsers.map(user => user._id);
    
    await NetworkingGroup.findByIdAndUpdate(groupId, {
      $addToSet: { members: { $each: memberIds } },
      memberCount: memberIds.length
    });
  }

  // Send connection request
  async sendConnectionRequest(requesterId: string, recipientId: string, type: string, message?: string) {
    const existingConnection = await Connection.findOne({
      $or: [
        { requester: requesterId, recipient: recipientId },
        { requester: recipientId, recipient: requesterId }
      ]
    });

    if (existingConnection) {
      throw new Error('Connection already exists');
    }

    const connection = new Connection({
      requester: requesterId,
      recipient: recipientId,
      connectionType: type,
      message
    });

    await connection.save();

    // Create notification
    await new Notification({
      recipient: recipientId,
      type: 'general',
      title: 'New Connection Request',
      message: message || 'Someone wants to connect with you'
    }).save();

    return connection;
  }

  // Accept connection request
  async acceptConnection(connectionId: string, userId: string) {
    const connection = await Connection.findById(connectionId);
    if (!connection || connection.recipient.toString() !== userId) {
      throw new Error('Connection not found or unauthorized');
    }

    connection.status = 'accepted';
    connection.connectedAt = new Date();
    await connection.save();

    // Update recommendation status
    await NetworkingRecommendation.updateMany(
      {
        $or: [
          { user: connection.requester, recommendedUser: connection.recipient },
          { user: connection.recipient, recommendedUser: connection.requester }
        ]
      },
      { status: 'accepted' }
    );

    return connection;
  }

  // Get user's connections
  async getUserConnections(userId: string) {
    return Connection.find({
      $or: [
        { requester: userId, status: 'accepted' },
        { recipient: userId, status: 'accepted' }
      ]
    })
    .populate('requester', 'name avatar industry location')
    .populate('recipient', 'name avatar industry location');
  }

  // Get networking groups for user
  async getUserNetworkingGroups(userId: string) {
    const groups = await NetworkingGroup.find({
      members: userId,
      isActive: true
    }).sort({ isDefault: -1, memberCount: -1 });

    // Ensure user is in their default group
    await DefaultGroupService.addUserToDefaultGroup(userId);

    return groups;
  }

  // Get group members with social links
  async getGroupMembersWithSocialLinks(groupId: string) {
    const group = await NetworkingGroup.findById(groupId)
      .populate('memberDirectory.user', 'name avatar')
      .select('memberDirectory name description');

    if (!group) return null;

    return {
      group: {
        name: group.name,
        description: group.description
      },
      members: group.memberDirectory.map(member => ({
        _id: member.user,
        name: member.name,
        graduationYear: member.graduationYear,
        department: member.department,
        currentRole: member.currentRole,
        currentCompany: member.currentCompany,
        skills: member.skills,
        socialLinks: member.socialLinks,
        joinedAt: member.joinedAt
      }))
    };
  }

  // Join networking group
  async joinNetworkingGroup(groupId: string, userId: string) {
    await NetworkingGroup.findByIdAndUpdate(groupId, {
      $addToSet: { members: userId },
      $inc: { memberCount: 1 }
    });
  }
}

export default new NetworkingService();