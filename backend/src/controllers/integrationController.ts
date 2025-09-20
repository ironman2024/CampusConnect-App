import { Request, Response } from 'express';
import { AuthRequest } from '../types/auth';
import Integration from '../models/Integration';
import { SISIntegrationService } from '../services/SISIntegrationService';
import { CRMIntegrationService } from '../services/CRMIntegrationService';
import { PaymentIntegrationService } from '../services/PaymentIntegrationService';
import { LinkedInIntegrationService } from '../services/LinkedInIntegrationService';
import multer from 'multer';

const upload = multer({ dest: 'uploads/' });

class IntegrationController {
  async createIntegration(req: AuthRequest, res: Response) {
    try {
      const { type, provider, config } = req.body;
      const institutionId = req.user?.institutionId;

      const integration = new Integration({
        institutionId,
        type,
        provider,
        config,
        status: 'inactive'
      });

      await integration.save();
      res.status(201).json({ message: 'Integration created', integration });
    } catch (error: any) {
      res.status(500).json({ message: 'Failed to create integration', error: error.message });
    }
  }

  async syncSIS(req: AuthRequest, res: Response) {
    try {
      const { integrationId } = req.params;
      const integration = await Integration.findById(integrationId);
      
      if (!integration) {
        return res.status(404).json({ message: 'Integration not found' });
      }

      let syncCount;
      if (integration.provider === 'csv') {
        // Handle CSV upload
        syncCount = await SISIntegrationService.syncFromCSV(req.file?.path!, integration.institutionId.toString());
      } else {
        syncCount = await SISIntegrationService.syncFromAPI(integration);
      }

      res.json({ message: `Synced ${syncCount} records`, syncCount });
    } catch (error: any) {
      res.status(500).json({ message: 'SIS sync failed', error: error.message });
    }
  }

  async syncCRM(req: AuthRequest, res: Response) {
    try {
      const { integrationId } = req.params;
      const integration = await Integration.findById(integrationId);
      
      if (!integration) {
        return res.status(404).json({ message: 'Integration not found' });
      }

      if (integration.provider === 'salesforce') {
        await CRMIntegrationService.syncSalesforce(integration);
      } else if (integration.provider === 'zoho') {
        await CRMIntegrationService.syncZoho(integration);
      }

      res.json({ message: 'CRM sync completed' });
    } catch (error: any) {
      res.status(500).json({ message: 'CRM sync failed', error: error.message });
    }
  }

  async createPayment(req: Request, res: Response) {
    try {
      const { amount, campaignId, donorId, method } = req.body;

      let result;
      switch (method) {
        case 'stripe':
          result = await PaymentIntegrationService.createStripePayment(amount, campaignId, donorId);
          break;
        case 'paypal':
          result = await PaymentIntegrationService.createPayPalPayment(amount, campaignId);
          break;
        case 'upi':
          result = await PaymentIntegrationService.createUPIPayment(amount, campaignId, donorId);
          break;
        default:
          return res.status(400).json({ message: 'Unsupported payment method' });
      }

      res.json(result);
    } catch (error: any) {
      res.status(500).json({ message: 'Payment creation failed', error: error.message });
    }
  }

  async linkedinAuth(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      const authUrl = LinkedInIntegrationService.generateLinkedInAuthUrl(userId!);
      res.json({ authUrl });
    } catch (error: any) {
      res.status(500).json({ message: 'LinkedIn auth failed', error: error.message });
    }
  }

  async linkedinCallback(req: Request, res: Response) {
    try {
      const { code, state } = req.query;
      const userId = state as string;

      const tokenData = await LinkedInIntegrationService.exchangeCodeForToken(code as string);
      await LinkedInIntegrationService.syncCareerData(userId, tokenData.access_token);

      res.redirect(`${process.env.FRONTEND_URL}/profile?linkedin=connected`);
    } catch (error: any) {
      res.status(500).json({ message: 'LinkedIn callback failed', error: error.message });
    }
  }

  async webhookStripe(req: Request, res: Response) {
    try {
      await PaymentIntegrationService.handleStripeWebhook(req.body);
      res.json({ received: true });
    } catch (error: any) {
      res.status(400).json({ message: 'Webhook failed', error: error.message });
    }
  }
}

export default new IntegrationController();