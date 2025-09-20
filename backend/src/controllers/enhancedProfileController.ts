import { Request, Response } from 'express';
import User from '../models/User';
import ProfileSyncService from '../services/ProfileSyncService';

interface AuthRequest extends Request {
  user?: { id: string };
}

class EnhancedProfileController {
  /**
   * Update user profile with social media and contact information
   */
  async updateProfile(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }

      const {
        linkedin,
        github,
        twitter,
        portfolioUrl,
        whatsappNumber,
        additionalLinks,
        socialMediaVisibility,
        currentPosition,
        currentCompany,
        bio,
        skills
      } = req.body;

      // Update user profile
      const updateData: any = {};
      
      if (linkedin !== undefined) updateData.linkedin = linkedin;
      if (github !== undefined) updateData.github = github;
      if (twitter !== undefined) updateData.twitter = twitter;
      if (portfolioUrl !== undefined) updateData.portfolioUrl = portfolioUrl;
      if (whatsappNumber !== undefined) updateData.whatsappNumber = whatsappNumber;
      if (additionalLinks !== undefined) updateData.additionalLinks = additionalLinks;
      if (socialMediaVisibility !== undefined) updateData.socialMediaVisibility = socialMediaVisibility;
      if (currentPosition !== undefined) updateData.currentPosition = currentPosition;
      if (currentCompany !== undefined) updateData.currentCompany = currentCompany;
      if (bio !== undefined) updateData.bio = bio;
      if (skills !== undefined) updateData.skills = skills;

      await User.findByIdAndUpdate(userId, updateData, { new: true });

      // Auto-sync to all networking groups
      try {
        await ProfileSyncService.syncUserProfileToGroups(userId);
        res.json({ 
          message: 'Profile updated and synced to all groups successfully',
          autoSynced: true
        });
      } catch (syncError) {
        console.error('Sync error:', syncError);
        res.json({ 
          message: 'Profile updated but sync to groups failed',
          autoSynced: false,
          syncError: 'Sync failed'
        });
      }
    } catch (error) {
      console.error('Profile update error:', error);
      res.status(500).json({ message: 'Error updating profile', error });
    }
  }

  /**
   * Get complete user profile for editing
   */
  async getCompleteProfile(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }

      const user = await User.findById(userId).select(
        'name email graduationYear department currentPosition currentCompany linkedin github twitter portfolioUrl whatsappNumber additionalLinks socialMediaVisibility bio avatar skills'
      );

      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      res.json({ profile: user });
    } catch (error) {
      console.error('Error fetching complete profile:', error);
      res.status(500).json({ message: 'Error fetching profile', error });
    }
  }

  /**
   * Update privacy settings for social media visibility
   */
  async updatePrivacySettings(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }

      const { socialMediaVisibility } = req.body;

      try {
        await ProfileSyncService.updatePrivacySettings(userId, socialMediaVisibility);
        res.json({ 
          message: 'Privacy settings updated and synced to all groups',
          autoSynced: true
        });
      } catch (syncError) {
        console.error('Privacy sync error:', syncError);
        res.json({ 
          message: 'Privacy settings updated but sync failed',
          autoSynced: false,
          syncError: 'Sync failed'
        });
      }
    } catch (error) {
      console.error('Privacy settings update error:', error);
      res.status(500).json({ message: 'Error updating privacy settings', error });
    }
  }

  /**
   * Get enhanced member profile with all visible contact information
   */
  async getEnhancedMemberProfile(req: AuthRequest, res: Response) {
    try {
      const { memberId } = req.params;
      const requesterId = req.user?.id;

      const profile = await ProfileSyncService.getEnhancedMemberProfile(memberId, requesterId);

      res.json({ profile });
    } catch (error) {
      console.error('Error fetching enhanced member profile:', error);
      res.status(500).json({ message: 'Error fetching member profile', error });
    }
  }

  /**
   * Bulk update profiles for existing users (migration helper)
   */
  async migrateExistingProfiles(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      const user = await User.findById(userId);
      
      if (!user || user.role !== 'faculty') {
        return res.status(403).json({ message: 'Admin access required' });
      }

      // Find all users without proper social media visibility settings
      const usersToUpdate = await User.find({
        $or: [
          { 'socialMediaVisibility.whatsapp': { $exists: false } },
          { 'socialMediaVisibility.additionalLinks': { $exists: false } }
        ]
      });

      let updatedCount = 0;

      for (const user of usersToUpdate) {
        await User.findByIdAndUpdate(user._id, {
          $set: {
            'socialMediaVisibility.whatsapp': false,
            'socialMediaVisibility.additionalLinks': true
          }
        });

        // Sync to groups if user is alumni
        if (user.role === 'alumni') {
          try {
            await ProfileSyncService.syncUserProfileToGroups(user._id.toString());
          } catch (syncError) {
            console.error(`Sync error for user ${user._id}:`, syncError);
          }
        }

        updatedCount++;
      }

      res.json({ 
        message: `Migration completed. Updated ${updatedCount} user profiles.`,
        updatedCount
      });
    } catch (error) {
      console.error('Migration error:', error);
      res.status(500).json({ message: 'Error during migration', error });
    }
  }
}

export default new EnhancedProfileController();