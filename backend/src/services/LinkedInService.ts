import axios from 'axios';
import Integration from '../models/Integration';
import User from '../models/User';

class LinkedInService {
  private clientId = process.env.LINKEDIN_CLIENT_ID;
  private clientSecret = process.env.LINKEDIN_CLIENT_SECRET;
  private redirectUri = process.env.LINKEDIN_REDIRECT_URI;

  // Exchange authorization code for access token
  async exchangeCodeForToken(code: string) {
    try {
      const response = await axios.post('https://www.linkedin.com/oauth/v2/accessToken', {
        grant_type: 'authorization_code',
        code,
        client_id: this.clientId,
        client_secret: this.clientSecret,
        redirect_uri: this.redirectUri
      }, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
      });

      return response.data;
    } catch (error) {
      throw new Error('Failed to exchange LinkedIn code for token');
    }
  }

  // Get LinkedIn profile data
  async getProfile(accessToken: string) {
    try {
      const response = await axios.get('https://api.linkedin.com/v2/people/~', {
        headers: { Authorization: `Bearer ${accessToken}` },
        params: {
          projection: '(id,firstName,lastName,headline,summary,positions,educations,skills,profilePicture(displayImage~:playableStreams))'
        }
      });

      return response.data;
    } catch (error) {
      throw new Error('Failed to fetch LinkedIn profile');
    }
  }

  // Sync LinkedIn profile with user data
  async syncProfile(userId: string, accessToken: string) {
    try {
      const profileData = await this.getProfile(accessToken);
      
      // Store integration
      await Integration.findOneAndUpdate(
        { user: userId, platform: 'linkedin' },
        {
          accessToken,
          profileData,
          isActive: true,
          lastSync: new Date()
        },
        { upsert: true, new: true }
      );

      // Update user profile with LinkedIn data
      const updateData: any = {};
      
      if (profileData.firstName && profileData.lastName) {
        updateData.name = `${profileData.firstName.localized.en_US} ${profileData.lastName.localized.en_US}`;
      }
      
      if (profileData.headline) {
        updateData.headline = profileData.headline.localized.en_US;
      }

      if (profileData.positions && profileData.positions.elements.length > 0) {
        const currentPosition = profileData.positions.elements[0];
        updateData.industry = currentPosition.companyName;
      }

      if (Object.keys(updateData).length > 0) {
        await User.findByIdAndUpdate(userId, updateData);
      }

      return { success: true, profileData };
    } catch (error) {
      throw new Error('Failed to sync LinkedIn profile');
    }
  }

  // Get authorization URL
  getAuthUrl() {
    if (!this.clientId || !this.redirectUri) {
      throw new Error('LinkedIn integration not configured. Please set LINKEDIN_CLIENT_ID and LINKEDIN_REDIRECT_URI environment variables.');
    }
    const scope = 'r_liteprofile r_emailaddress';
    return `https://www.linkedin.com/oauth/v2/authorization?response_type=code&client_id=${this.clientId}&redirect_uri=${encodeURIComponent(this.redirectUri)}&scope=${encodeURIComponent(scope)}`;
  }
}

export default new LinkedInService();