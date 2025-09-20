import cron from 'node-cron';
import Integration from '../models/Integration';
import { SISIntegrationService } from './SISIntegrationService';
import { CRMIntegrationService } from './CRMIntegrationService';
import { LinkedInIntegrationService } from './LinkedInIntegrationService';

export class IntegrationSyncService {
  static startScheduledSync() {
    // Run every hour
    cron.schedule('0 * * * *', async () => {
      console.log('Starting scheduled integration sync...');
      await this.syncAllActiveIntegrations();
    });

    // Daily LinkedIn sync
    cron.schedule('0 2 * * *', async () => {
      console.log('Starting daily LinkedIn sync...');
      await this.syncLinkedInProfiles();
    });
  }

  static async syncAllActiveIntegrations() {
    const integrations = await Integration.find({ 
      status: 'active',
      $expr: {
        $lt: [
          { $add: ['$lastSync', { $multiply: ['$syncFrequency', 60000] }] },
          new Date()
        ]
      }
    });

    for (const integration of integrations) {
      try {
        await this.syncIntegration(integration);
      } catch (error) {
        console.error(`Sync failed for integration ${integration._id}:`, error);
      }
    }
  }

  private static async syncIntegration(integration: any) {
    switch (integration.type) {
      case 'sis':
        if (integration.provider !== 'csv') {
          await SISIntegrationService.syncFromAPI(integration);
        }
        break;
      
      case 'crm':
        if (integration.provider === 'salesforce') {
          await CRMIntegrationService.syncSalesforce(integration);
        } else if (integration.provider === 'zoho') {
          await CRMIntegrationService.syncZoho(integration);
        }
        break;
    }
  }

  private static async syncLinkedInProfiles() {
    const institutions = await Integration.distinct('institutionId', { 
      type: 'linkedin', 
      status: 'active' 
    });

    for (const institutionId of institutions) {
      try {
        await LinkedInIntegrationService.batchSyncAlumni(institutionId);
      } catch (error) {
        console.error(`LinkedIn sync failed for institution ${institutionId}:`, error);
      }
    }
  }
}