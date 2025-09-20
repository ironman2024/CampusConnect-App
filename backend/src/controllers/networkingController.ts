import { Request, Response } from 'express';
import NetworkingGroup from '../models/NetworkingGroup';
import User from '../models/User';
import Message from '../models/Message';
import DefaultGroupService from '../services/DefaultGroupService';
import ProfileSyncService from '../services/ProfileSyncService';

interface AuthRequest extends Request {
  user?: { id: string };
}

class NetworkingController {
  // Get user's networking groups including default groups
  async getUserGroups(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }

      // Get user's groups
      const userGroups = await NetworkingGroup.find({
        members: userId,
        isActive: true
      }).select('name description memberCount type isDefault criteria');

      // Get suggested groups (non-default groups user hasn't joined)
      const suggestedGroups = await NetworkingGroup.find({
        members: { $ne: userId },
        isActive: true,
        isDefault: { $ne: true }
      }).select('name description memberCount type isDefault criteria').limit(5);

      // Format groups with membership status
      const allGroups = [
        ...userGroups.map(group => ({ ...group.toObject(), isJoined: true })),
        ...suggestedGroups.map(group => ({ ...group.toObject(), isJoined: false }))
      ];

      res.json(allGroups);
    } catch (error) {
      res.status(500).json({ message: 'Error fetching groups', error });
    }
  }

  // Get group directory with member details
  async getGroupDirectory(req: AuthRequest, res: Response) {
    try {
      const { groupId } = req.params;
      const { department, graduationYear, skills, company } = req.query;

      const filters: any = {};
      if (department) filters.department = department as string;
      if (graduationYear) filters.graduationYear = parseInt(graduationYear as string);
      if (skills) filters.skills = (skills as string).split(',');
      if (company) filters.company = company as string;

      const result = await DefaultGroupService.getGroupDirectory(groupId, filters);
      
      if (!result) {
        return res.status(404).json({ message: 'Group not found' });
      }

      res.json(result);
    } catch (error) {
      res.status(500).json({ message: 'Error fetching directory', error });
    }
  }

  // Send message to group member
  async sendMemberMessage(req: AuthRequest, res: Response) {
    try {
      const { recipientId } = req.params;
      const { message, subject } = req.body;
      const senderId = req.user?.id;

      if (!senderId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }

      const newMessage = new Message({
        sender: senderId,
        recipient: recipientId,
        content: message,
        subject: subject || 'Message from networking group',
        type: 'networking'
      });

      await newMessage.save();

      res.json({ message: 'Message sent successfully' });
    } catch (error) {
      res.status(500).json({ message: 'Error sending message', error });
    }
  }

  // Get enhanced member profile with complete contact information
  async getMemberProfile(req: AuthRequest, res: Response) {
    try {
      const { memberId } = req.params;
      const requesterId = req.user?.id;

      const profile = await ProfileSyncService.getEnhancedMemberProfile(memberId, requesterId);
      res.json(profile);
    } catch (error) {
      res.status(500).json({ message: 'Error fetching member profile', error });
    }
  }

  // Join a networking group
  async joinGroup(req: AuthRequest, res: Response) {
    try {
      const { groupId } = req.params;
      const userId = req.user?.id;

      if (!userId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }

      const group = await NetworkingGroup.findById(groupId);
      if (!group) {
        return res.status(404).json({ message: 'Group not found' });
      }

      // Prevent joining default groups
      if (group.isDefault) {
        return res.status(400).json({ message: 'Cannot join default groups. You are automatically added to your class group.' });
      }

      if (group.members.includes(userId as any)) {
        return res.status(400).json({ message: 'Already a member' });
      }

      const user = await User.findById(userId);
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      // Use ProfileSyncService to add user with complete profile data
      await ProfileSyncService.addUserToGroupDirectory(userId, groupId);

      res.json({ message: 'Successfully joined group' });
    } catch (error) {
      res.status(500).json({ message: 'Error joining group', error });
    }
  }

  // Search members across groups
  async searchMembers(req: AuthRequest, res: Response) {
    try {
      const { query, skills, department, graduationYear } = req.query;
      const userId = req.user?.id;

      if (!userId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }

      // Get user's groups to search within
      const userGroups = await NetworkingGroup.find({
        members: userId,
        isActive: true
      });

      const searchResults: any[] = [];
      
      for (const group of userGroups) {
        let filteredDirectory = group.memberDirectory.filter(member => 
          member.user.toString() !== userId
        );

        if (query) {
          filteredDirectory = filteredDirectory.filter(member =>
            member.name.toLowerCase().includes((query as string).toLowerCase()) ||
            member.currentCompany?.toLowerCase().includes((query as string).toLowerCase()) ||
            member.currentRole?.toLowerCase().includes((query as string).toLowerCase())
          );
        }

        if (skills) {
          const skillsArray = (skills as string).split(',');
          filteredDirectory = filteredDirectory.filter(member =>
            skillsArray.some(skill =>
              member.skills.some(memberSkill =>
                memberSkill.toLowerCase().includes(skill.toLowerCase())
              )
            )
          );
        }

        if (department) {
          filteredDirectory = filteredDirectory.filter(member =>
            member.department.toLowerCase().includes((department as string).toLowerCase())
          );
        }

        if (graduationYear) {
          filteredDirectory = filteredDirectory.filter(member =>
            member.graduationYear === parseInt(graduationYear as string)
          );
        }

        filteredDirectory.forEach(member => {
          searchResults.push({
            ...member,
            groupName: group.name,
            groupId: group._id
          });
        });
      }

      // Remove duplicates and limit results
      const uniqueResults = searchResults.filter((member, index, self) =>
        index === self.findIndex(m => m.user.toString() === member.user.toString())
      ).slice(0, 50);

      res.json(uniqueResults);
    } catch (error) {
      res.status(500).json({ message: 'Error searching members', error });
    }
  }

  // Update user's social media visibility
  async updateSocialMediaVisibility(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      const { linkedin, github, twitter, portfolio } = req.body;

      if (!userId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }

      await User.findByIdAndUpdate(userId, {
        socialMediaVisibility: {
          linkedin: linkedin || false,
          github: github || false,
          twitter: twitter || false,
          portfolio: portfolio || false
        }
      });

      // Auto-sync profile changes to all groups
      await ProfileSyncService.syncUserProfileToGroups(userId);

      res.json({ message: 'Social media visibility updated' });
    } catch (error) {
      res.status(500).json({ message: 'Error updating visibility', error });
    }
  }
}

export default new NetworkingController();