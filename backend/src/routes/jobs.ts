import express from 'express';
import auth from '../middleware/auth';
import {
  createJob,
  getJobs,
  createIndustryGroup,
  getIndustryGroups,
  joinIndustryGroup
} from '../controllers/jobController';

const router = express.Router();

// Job opportunities
router.post('/', auth, createJob);
router.get('/', auth, getJobs);

// Industry groups
router.post('/groups', auth, createIndustryGroup);
router.get('/groups', auth, getIndustryGroups);
router.post('/groups/:groupId/join', auth, joinIndustryGroup);

export default router;