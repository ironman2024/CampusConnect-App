import FundraisingCampaign from '../models/FundraisingCampaign';
import Donation from '../models/Donation';
import Notification from '../models/Notification';
import emailService from './emailService';
import logger from './logger';

class FundraisingService {
  // Create fundraising campaign
  async createCampaign(campaignData: any, creatorId: string) {
    const campaign = new FundraisingCampaign({
      ...campaignData,
      createdBy: creatorId
    });

    await campaign.save();
    return campaign;
  }

  // Process donation
  async processDonation(donationData: any) {
    const donation = new Donation(donationData);
    await donation.save();

    // Update campaign totals
    await this.updateCampaignTotals(donation.campaign.toString());
    
    // Check milestones
    await this.checkMilestones(donation.campaign.toString());

    // Send confirmation
    await this.sendDonationConfirmation(donation);

    return donation;
  }

  // Update campaign totals
  async updateCampaignTotals(campaignId: string) {
    const mongoose = require('mongoose');
    const donations = await Donation.aggregate([
      { $match: { campaign: new mongoose.Types.ObjectId(campaignId), status: 'completed' } },
      { 
        $group: { 
          _id: null, 
          totalAmount: { $sum: '$amount' },
          donorCount: { $sum: 1 }
        }
      }
    ]);

    const totals = donations[0] || { totalAmount: 0, donorCount: 0 };
    
    await FundraisingCampaign.findByIdAndUpdate(campaignId, {
      currentAmount: totals.totalAmount,
      donorCount: totals.donorCount
    });

    return totals;
  }

  // Check and update milestones
  async checkMilestones(campaignId: string) {
    const campaign = await FundraisingCampaign.findById(campaignId);
    if (!campaign) return;

    let updated = false;
    for (const milestone of campaign.milestones) {
      if (!milestone.achieved && campaign.currentAmount >= milestone.amount) {
        milestone.achieved = true;
        milestone.achievedAt = new Date();
        updated = true;

        // Create notification
        await new Notification({
          recipient: campaign.createdBy,
          type: 'general',
          title: 'Milestone Achieved!',
          message: `Campaign "${campaign.title}" reached ${milestone.description}`
        }).save();
      }
    }

    if (updated) {
      await campaign.save();
    }
  }

  // Send donation confirmation
  async sendDonationConfirmation(donation: any) {
    try {
      const populatedDonation = await Donation.findById(donation._id)
        .populate('campaign', 'title')
        .populate('donor', 'name email');

      if (populatedDonation && populatedDonation.donor) {
        const donor = populatedDonation.donor as any;
        const campaign = populatedDonation.campaign as any;
        
        await emailService.sendDonationReceipt(
          donor.email,
          donor.name,
          populatedDonation.amount,
          campaign.title,
          populatedDonation._id
        );
      }
    } catch (error) {
      logger.error('Failed to send donation confirmation:', error);
    }
  }

  // Get campaign analytics
  async getCampaignAnalytics(campaignId: string) {
    const campaign = await FundraisingCampaign.findById(campaignId);
    if (!campaign) throw new Error('Campaign not found');

    const donations = await Donation.find({ 
      campaign: campaignId, 
      status: 'completed' 
    }).sort({ createdAt: -1 });

    const analytics = {
      totalRaised: campaign.currentAmount,
      goalAmount: campaign.goalAmount,
      progressPercentage: (campaign.currentAmount / campaign.goalAmount) * 100,
      donorCount: campaign.donorCount,
      averageDonation: campaign.donorCount > 0 ? campaign.currentAmount / campaign.donorCount : 0,
      daysRemaining: Math.max(0, Math.ceil((campaign.endDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24))),
      recentDonations: donations.slice(0, 10),
      milestones: campaign.milestones
    };

    return analytics;
  }

  // Get donation history for user
  async getUserDonations(userId: string) {
    return Donation.find({ donor: userId })
      .populate('campaign', 'title category')
      .sort({ createdAt: -1 });
  }

  // Generate donation report
  async generateDonationReport(campaignId?: string, startDate?: Date, endDate?: Date) {
    const query: any = { status: 'completed' };
    
    if (campaignId) query.campaign = campaignId;
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = startDate;
      if (endDate) query.createdAt.$lte = endDate;
    }

    const donations = await Donation.find(query)
      .populate('campaign', 'title category')
      .populate('donor', 'name email')
      .sort({ createdAt: -1 });

    const summary = await Donation.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          totalAmount: { $sum: '$amount' },
          totalDonations: { $sum: 1 },
          averageDonation: { $avg: '$amount' }
        }
      }
    ]);

    return {
      donations,
      summary: summary[0] || { totalAmount: 0, totalDonations: 0, averageDonation: 0 }
    };
  }
}

export default new FundraisingService();