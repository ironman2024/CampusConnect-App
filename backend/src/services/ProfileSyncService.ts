import User from '../models/User';
import NetworkingGroup from '../models/NetworkingGroup';
import { AlumniGroup } from '../models/AlumniGroup';

class ProfileSyncService {
  /**
   * Auto-sync user profile changes to all networking groups they belong to
   */
  async syncUserProfileToGroups(userId: string) {
    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      // Prepare updated member directory entry
      const updatedMemberData = {
        name: user.name,
        graduationYear: user.graduationYear || new Date().getFullYear(),
        department: user.department || 'Not specified',
        currentRole: user.currentPosition,
        currentCompany: user.currentCompany,
        skills: user.skills?.map(skill => skill.name) || [],
        socialLinks: this.buildSocialLinks(user),
        lastUpdated: new Date()
      };

      // Update NetworkingGroup collections
      await NetworkingGroup.updateMany(
        { 'memberDirectory.user': userId },
        {
          $set: {
            'memberDirectory.$.name': updatedMemberData.name,
            'memberDirectory.$.graduationYear': updatedMemberData.graduationYear,
            'memberDirectory.$.department': updatedMemberData.department,
            'memberDirectory.$.currentRole': updatedMemberData.currentRole,
            'memberDirectory.$.currentCompany': updatedMemberData.currentCompany,
            'memberDirectory.$.skills': updatedMemberData.skills,
            'memberDirectory.$.socialLinks': updatedMemberData.socialLinks,
            'memberDirectory.$.lastUpdated': updatedMemberData.lastUpdated
          }
        }
      );

      // Update AlumniGroup collections (if they exist)
      await AlumniGroup.updateMany(
        { members: userId },
        {
          $set: {
            lastUpdated: new Date()
          }
        }
      );

      return { success: true, message: 'Profile synced to all groups' };
    } catch (error) {
      console.error('Profile sync error:', error);
      throw error;
    }
  }

  /**
   * Build social links object based on user privacy settings
   */
  private buildSocialLinks(user: any) {
    const socialLinks: any = {};

    if (user.socialMediaVisibility?.linkedin && user.linkedin) {
      socialLinks.linkedin = user.linkedin;
    }
    if (user.socialMediaVisibility?.github && user.github) {
      socialLinks.github = user.github;
    }
    if (user.socialMediaVisibility?.twitter && user.twitter) {
      socialLinks.twitter = user.twitter;
    }
    if (user.socialMediaVisibility?.portfolio && user.portfolioUrl) {
      socialLinks.portfolio = user.portfolioUrl;
    }
    if (user.socialMediaVisibility?.whatsapp && user.whatsappNumber) {
      socialLinks.whatsapp = user.whatsappNumber;
    }
    if (user.socialMediaVisibility?.additionalLinks && user.additionalLinks) {
      socialLinks.additionalLinks = {};
      Object.keys(user.additionalLinks).forEach(key => {
        if (user.additionalLinks[key]) {
          socialLinks.additionalLinks[key] = user.additionalLinks[key];
        }
      });
    }

    return socialLinks;
  }

  /**
   * Add user to networking group with complete profile data
   */
  async addUserToGroupDirectory(userId: string, groupId: string) {
    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      const memberDirectoryEntry = {
        user: userId,
        name: user.name,
        graduationYear: user.graduationYear || new Date().getFullYear(),
        department: user.department || 'Not specified',
        currentRole: user.currentPosition,
        currentCompany: user.currentCompany,
        skills: user.skills?.map(skill => skill.name) || [],
        socialLinks: this.buildSocialLinks(user),
        joinedAt: new Date(),
        lastUpdated: new Date()
      };

      await NetworkingGroup.findByIdAndUpdate(groupId, {
        $addToSet: { 
          members: userId,
          memberDirectory: memberDirectoryEntry
        },
        $inc: { memberCount: 1 }
      });

      return { success: true, memberData: memberDirectoryEntry };
    } catch (error) {
      console.error('Error adding user to group directory:', error);
      throw error;
    }
  }

  /**
   * Update privacy settings and re-sync all groups
   */
  async updatePrivacySettings(userId: string, privacySettings: any) {
    try {
      await User.findByIdAndUpdate(userId, {
        socialMediaVisibility: privacySettings
      });

      // Re-sync to all groups with new privacy settings
      await this.syncUserProfileToGroups(userId);

      return { success: true, message: 'Privacy settings updated and synced' };
    } catch (error) {
      console.error('Error updating privacy settings:', error);
      throw error;
    }
  }

  /**
   * Get enhanced member profile with all contact information
   */
  async getEnhancedMemberProfile(memberId: string, requesterId?: string) {
    try {
      const member = await User.findById(memberId).select(
        'name graduationYear department currentPosition currentCompany skills linkedin github twitter portfolioUrl whatsappNumber additionalLinks socialMediaVisibility bio avatar'
      );

      if (!member) {
        throw new Error('Member not found');
      }

      // Build complete social links based on privacy settings
      const socialLinks = this.buildSocialLinks(member);

      const profile = {
        _id: member._id,
        name: member.name,
        graduationYear: member.graduationYear,
        department: member.department,
        currentRole: member.currentPosition,
        currentCompany: member.currentCompany,
        skills: member.skills?.map(skill => skill.name) || [],
        socialLinks,
        bio: member.bio,
        avatar: member.avatar,
        whatsappLink: socialLinks.whatsapp ? `https://wa.me/${socialLinks.whatsapp.replace(/[^0-9]/g, '')}` : null
      };

      return profile;
    } catch (error) {
      console.error('Error fetching enhanced member profile:', error);
      throw error;
    }
  }
}

export default new ProfileSyncService();