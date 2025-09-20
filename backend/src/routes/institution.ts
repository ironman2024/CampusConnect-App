import express from 'express';
import auth from '../middleware/auth';
import upload from '../middleware/upload';
import {
  createInstitution,
  updateBranding,
  addAcademicRecord,
  getTranscript,
  migrateData,
  getInstitutionStats
} from '../controllers/institutionController';

const router = express.Router();

router.post('/', auth, createInstitution);
router.put('/:institutionId/branding', auth, updateBranding);
router.post('/academic-records', auth, addAcademicRecord);
router.get('/transcript', auth, getTranscript);
router.post('/migrate', auth, upload.single('file'), migrateData);
router.get('/:institutionId/stats', auth, getInstitutionStats);

export default router;