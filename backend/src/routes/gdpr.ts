import express from 'express';
import auth from '../middleware/auth';
import { auditMiddleware } from '../middleware/audit';
import {
  grantConsent,
  exportUserData,
  deleteUserData,
  anonymizeData,
  getAuditLogs,
  scheduleDataCleanup
} from '../controllers/gdprController';

const router = express.Router();

router.post('/consent', auth, auditMiddleware('consent', 'user'), grantConsent);
router.get('/export', auth, auditMiddleware('export', 'user'), exportUserData);
router.delete('/delete', auth, auditMiddleware('delete', 'user'), deleteUserData);
router.post('/anonymize/:userId', auth, auditMiddleware('anonymize', 'user'), anonymizeData);
router.get('/audit-logs', auth, getAuditLogs);
router.post('/cleanup', auth, scheduleDataCleanup);

export default router;