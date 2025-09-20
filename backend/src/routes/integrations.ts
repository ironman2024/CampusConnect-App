import express from 'express';
import integrationController from '../controllers/integrationController';
import { authenticateToken } from '../middleware/auth';
import multer from 'multer';

const upload = multer({ dest: 'uploads/' });
const router = express.Router();

// Integration Management
router.post('/', authenticateToken, integrationController.createIntegration);

// SIS Integration
router.post('/sis/:integrationId/sync', authenticateToken, upload.single('csvFile'), integrationController.syncSIS);

// CRM Integration  
router.post('/crm/:integrationId/sync', authenticateToken, integrationController.syncCRM);

// Payment Integration
router.post('/payment/create', integrationController.createPayment);
router.post('/webhooks/stripe', integrationController.webhookStripe);

// LinkedIn Integration
router.get('/linkedin/auth', authenticateToken, integrationController.linkedinAuth);
router.get('/linkedin/callback', integrationController.linkedinCallback);

export default router;