import express from 'express';
import authController from '../controllers/authController';
import { authenticateToken, requireAuth } from '../middleware/auth';
import upload from '../middleware/upload';

const router = express.Router();

// Auth routes
router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/social-login', authController.socialLogin);
router.post('/verify-email', authController.verifyEmail);
router.post('/resend-verification', authController.resendVerification);
router.post('/forgot-password', authController.forgotPassword);
router.post('/reset-password', authController.resetPassword);
router.post('/change-password', requireAuth, authController.changePassword);
router.get('/profile', requireAuth, authController.getProfile);
router.get('/me', requireAuth, authController.getProfile);
router.post('/refresh-token', requireAuth, authController.refreshToken);
router.post('/logout', authenticateToken, authController.logout);

export default router;