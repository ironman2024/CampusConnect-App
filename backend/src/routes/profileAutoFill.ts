import express from 'express';
import auth from '../middleware/auth';
import {
  parseResume,
  fetchLinkedInData,
  fetchGitHubData,
  autoFillProfile,
  getAutoFillSuggestions,
  upload
} from '../controllers/profileAutoFillController';

const router = express.Router();

// Parse resume and extract data
router.post('/parse-resume', auth, upload.single('resume'), parseResume);

// Fetch LinkedIn profile data
router.post('/fetch-linkedin', auth, fetchLinkedInData);

// Fetch GitHub profile data
router.post('/fetch-github', auth, fetchGitHubData);

// Auto-fill profile with merged data
router.post('/auto-fill', auth, autoFillProfile);

// Get auto-fill suggestions
router.get('/suggestions', auth, getAutoFillSuggestions);

export default router;