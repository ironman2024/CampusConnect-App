import NetworkingGroup from '../models/NetworkingGroup';
import User from '../models/User';
import Alumni from '../models/Alumni';

class DefaultGroupService {
  // Create default groups for graduation year and department
  async createDefaultGroups(graduationYear: number, department: string) {
    const groupName = `Class of ${graduationYear} - ${department}`;
    
    const existingGroup = await NetworkingGroup.findOne({
      name: groupName,
      isDefault: true
    });

    if (existingGroup) {
      return existingGroup;
    }

    const defaultGroup = new NetworkingGroup({
      name: groupName,
      type: 'graduation_year',
      criteria: {
        graduationYear,
        department
      },
      description: `Official group for ${department} graduates of ${graduationYear}. Connect with your batchmates and build lasting professional relationships.`,
      isDefault: true,
      isActive: true,
      members: [],
      admins: [],
      memberDirectory: [],
      memberCount: 0
    });

    await defaultGroup.save();
    return defaultGroup;
  }

  // Auto-add user to their default group
  async addUserToDefaultGroup(userId: string) {
    const user = await User.findById(userId);
    if (!user || !user.graduationYear || !user.department) {
      return null;
    }

    // Create default group if it doesn't exist
    const defaultGroup = await this.createDefaultGroups(user.graduationYear, user.department);

    // Check if user is already a member
    if (defaultGroup.members.includes(userId as any)) {
      return defaultGroup;
    }

    // Add user to group and directory
    const memberDirectoryEntry = {
      user: userId as any,
      name: user.name,
      graduationYear: user.graduationYear,
      department: user.department,
      currentRole: user.currentPosition,
      currentCompany: user.currentCompany,
      skills: user.skills?.map(skill => skill.name) || [],
      socialLinks: {
        linkedin: user.socialMediaVisibility?.linkedin ? user.linkedin : undefined,
        github: user.socialMediaVisibility?.github ? user.github : undefined,
        twitter: user.socialMediaVisibility?.twitter ? user.twitter : undefined,
        portfolio: user.socialMediaVisibility?.portfolio ? user.portfolioUrl : undefined
      },
      joinedAt: new Date()
    };

    await NetworkingGroup.findByIdAndUpdate(defaultGroup._id, {
      $addToSet: { 
        members: userId,
        memberDirectory: memberDirectoryEntry
      },
      $inc: { memberCount: 1 }
    });

    return defaultGroup;
  }

  // Update user's directory entry when profile changes
  async updateUserDirectoryEntry(userId: string) {
    const user = await User.findById(userId);
    if (!user) return;

    const groups = await NetworkingGroup.find({
      'memberDirectory.user': userId
    });

    for (const group of groups) {
      await NetworkingGroup.updateOne(
        { 
          _id: group._id,
          'memberDirectory.user': userId
        },
        {
          $set: {
            'memberDirectory.$.name': user.name,
            'memberDirectory.$.currentRole': user.currentPosition,
            'memberDirectory.$.currentCompany': user.currentCompany,
            'memberDirectory.$.skills': user.skills?.map(skill => skill.name) || [],
            'memberDirectory.$.socialLinks': {
              linkedin: user.socialMediaVisibility?.linkedin ? user.linkedin : undefined,
              github: user.socialMediaVisibility?.github ? user.github : undefined,
              twitter: user.socialMediaVisibility?.twitter ? user.twitter : undefined,
              portfolio: user.socialMediaVisibility?.portfolio ? user.portfolioUrl : undefined
            }
          }
        }
      );
    }
  }

  // Get group member directory with filtering
  async getGroupDirectory(groupId: string, filters?: {
    department?: string;
    graduationYear?: number;
    skills?: string[];
    company?: string;
  }) {
    const group = await NetworkingGroup.findById(groupId);
    if (!group) return null;

    let directory = group.memberDirectory;

    if (filters) {
      if (filters.department) {
        directory = directory.filter(member => 
          member.department.toLowerCase().includes(filters.department!.toLowerCase())
        );
      }
      if (filters.graduationYear) {
        directory = directory.filter(member => 
          member.graduationYear === filters.graduationYear
        );
      }
      if (filters.skills && filters.skills.length > 0) {
        directory = directory.filter(member =>
          filters.skills!.some(skill => 
            member.skills.some(memberSkill => 
              memberSkill.toLowerCase().includes(skill.toLowerCase())
            )
          )
        );
      }
      if (filters.company) {
        directory = directory.filter(member =>
          member.currentCompany?.toLowerCase().includes(filters.company!.toLowerCase())
        );
      }
    }

    return {
      group: {
        _id: group._id,
        name: group.name,
        description: group.description,
        memberCount: group.memberCount
      },
      directory: directory.sort((a, b) => a.name.localeCompare(b.name))
    };
  }

  // Get all default groups for a user
  async getUserDefaultGroups(userId: string) {
    const user = await User.findById(userId);
    if (!user) return [];

    return NetworkingGroup.find({
      members: userId,
      isDefault: true,
      isActive: true
    }).select('name description memberCount type criteria');
  }
}

export default new DefaultGroupService();