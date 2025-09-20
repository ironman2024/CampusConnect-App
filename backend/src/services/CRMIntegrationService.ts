import Integration from '../models/Integration';
import Alumni from '../models/Alumni';
import Donation from '../models/Donation';

export class CRMIntegrationService {
  static async syncSalesforce(integration: any) {
    const { config } = integration;
    
    try {
      // Get Salesforce access token
      const tokenResponse = await fetch(`${config.endpoint}/services/oauth2/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'client_credentials',
          client_id: config.apiKey,
          client_secret: config.apiSecret
        })
      });
      
      const { access_token } = await tokenResponse.json();
      
      // Sync contacts (alumni)
      await this.syncSalesforceContacts(access_token, config.endpoint, integration.institutionId);
      
      // Sync donations
      await this.syncSalesforceDonations(access_token, config.endpoint, integration.institutionId);
      
      integration.lastSync = new Date();
      integration.status = 'active';
      await integration.save();
      
    } catch (error) {
      integration.status = 'error';
      integration.errorLog.push(`Salesforce sync failed: ${error instanceof Error ? error.message : String(error)}`);
      await integration.save();
      throw error;
    }
  }

  static async syncZoho(integration: any) {
    const { config } = integration;
    
    try {
      const response = await fetch(`${config.endpoint}/crm/v2/Contacts`, {
        headers: {
          'Authorization': `Zoho-oauthtoken ${config.apiKey}`,
          'Content-Type': 'application/json'
        }
      });
      
      const { data } = await response.json();
      
      for (const contact of data) {
        await this.updateAlumniFromCRM(contact, integration.institutionId);
      }
      
      integration.lastSync = new Date();
      integration.status = 'active';
      await integration.save();
      
    } catch (error) {
      integration.status = 'error';
      integration.errorLog.push(`Zoho sync failed: ${error instanceof Error ? error.message : String(error)}`);
      await integration.save();
      throw error;
    }
  }

  private static async syncSalesforceContacts(token: string, endpoint: string, institutionId: string) {
    const response = await fetch(`${endpoint}/services/data/v52.0/query/?q=SELECT Id,Email,Name,Phone,Title,Company FROM Contact`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    const { records } = await response.json();
    
    for (const contact of records) {
      await this.updateAlumniFromCRM(contact, institutionId);
    }
  }

  private static async syncSalesforceDonations(token: string, endpoint: string, institutionId: string) {
    const response = await fetch(`${endpoint}/services/data/v52.0/query/?q=SELECT Id,Amount,CloseDate,ContactId FROM Opportunity WHERE StageName='Closed Won'`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    const { records } = await response.json();
    
    for (const donation of records) {
      await this.createDonationRecord(donation, institutionId);
    }
  }

  private static async updateAlumniFromCRM(crmData: any, institutionId: string) {
    const alumni = await Alumni.findOne({ 
      email: crmData.Email || crmData.email 
    });
    
    if (alumni) {
      await Alumni.findByIdAndUpdate(alumni._id, {
        currentCompany: crmData.Company || crmData.Account_Name,
        currentPosition: crmData.Title || crmData.designation,
        phone: crmData.Phone || crmData.phone,
        crmId: crmData.Id || crmData.id
      });
    }
  }

  private static async createDonationRecord(crmDonation: any, institutionId: string) {
    const alumni = await Alumni.findOne({ crmId: crmDonation.ContactId });
    
    if (alumni) {
      await Donation.findOneAndUpdate(
        { crmId: crmDonation.Id },
        {
          donor: alumni.userId,
          amount: crmDonation.Amount,
          date: new Date(crmDonation.CloseDate),
          crmId: crmDonation.Id,
          institutionId
        },
        { upsert: true }
      );
    }
  }
}