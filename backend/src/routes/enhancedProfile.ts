import express from 'express';
import enhancedProfileController from '../controllers/enhancedProfileController';
import { authenticateToken } from '../middleware/auth';

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

// Update complete profile with auto-sync
router.put('/update', enhancedProfileController.updateProfile);

// Get complete profile for editing
router.get('/complete', enhancedProfileController.getCompleteProfile);

// Update privacy settings
router.put('/privacy', enhancedProfileController.updatePrivacySettings);

// Get enhanced member profile
router.get('/member/:memberId', enhancedProfileController.getEnhancedMemberProfile);

// Migration helper (admin only)
router.post('/migrate', enhancedProfileController.migrateExistingProfiles);

export default router;