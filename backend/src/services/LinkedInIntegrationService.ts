import User from '../models/User';
import Alumni from '../models/Alumni';

export class LinkedInIntegrationService {
  static async syncCareerData(userId: string, accessToken: string) {
    try {
      // Get basic profile
      const profileResponse = await fetch('https://api.linkedin.com/v2/people/~:(id,firstName,lastName,headline,positions)', {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });
      
      const profile = await profileResponse.json();
      
      // Update user profile
      await User.findByIdAndUpdate(userId, {
        linkedin: `https://linkedin.com/in/${profile.id}`,
        bio: profile.headline
      });
      
      // Update alumni career data
      if (profile.positions && profile.positions.values) {
        const currentPosition = profile.positions.values[0];
        
        await Alumni.findOneAndUpdate(
          { userId },
          {
            currentCompany: currentPosition.company?.name,
            currentPosition: currentPosition.title,
            careerMilestones: profile.positions.values.map((pos: any) => ({
              company: pos.company?.name,
              position: pos.title,
              startDate: new Date(pos.startDate?.year, pos.startDate?.month - 1),
              endDate: pos.endDate ? new Date(pos.endDate.year, pos.endDate.month - 1) : null,
              description: pos.summary
            }))
          },
          { upsert: true }
        );
      }
      
      return { success: true };
    } catch (error) {
      throw new Error(`LinkedIn sync failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  static async batchSyncAlumni(institutionId: string) {
    const alumni = await Alumni.find({ institutionId }).populate('userId');
    
    for (const alumnus of alumni) {
      const user = alumnus.userId as any;
      if (user.linkedin && user.linkedinAccessToken) {
        try {
          await this.syncCareerData(user._id, user.linkedinAccessToken);
          await new Promise(resolve => setTimeout(resolve, 1000)); // Rate limiting
        } catch (error) {
          console.log(`Failed to sync ${user.email}:`, error instanceof Error ? error.message : String(error));
        }
      }
    }
  }

  static generateLinkedInAuthUrl(state: string) {
    const params = new URLSearchParams({
      response_type: 'code',
      client_id: process.env.LINKEDIN_CLIENT_ID!,
      redirect_uri: `${process.env.BACKEND_URL}/api/integrations/linkedin/callback`,
      state,
      scope: 'r_liteprofile r_emailaddress w_member_social'
    });
    
    return `https://www.linkedin.com/oauth/v2/authorization?${params}`;
  }

  static async exchangeCodeForToken(code: string) {
    const response = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: `${process.env.BACKEND_URL}/api/integrations/linkedin/callback`,
        client_id: process.env.LINKEDIN_CLIENT_ID!,
        client_secret: process.env.LINKEDIN_CLIENT_SECRET!
      })
    });
    
    return await response.json();
  }
}