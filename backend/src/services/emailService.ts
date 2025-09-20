import nodemailer from 'nodemailer';
import * as jwt from 'jsonwebtoken';
import logger from './logger';

class EmailService {
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: parseInt(process.env.EMAIL_PORT || '587'),
      secure: false,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });
  }

  async sendVerificationEmail(email: string, name: string, userId: string): Promise<boolean> {
    try {
      const secret = process.env.EMAIL_VERIFICATION_SECRET || 'default_email_secret';
      const verificationToken = jwt.sign(
        { userId, email, type: 'email_verification' },
        secret
      );

      const verificationUrl = `${process.env.FRONTEND_URL}/verify-email?token=${verificationToken}`;

      const mailOptions = {
        from: process.env.EMAIL_FROM,
        to: email,
        subject: 'Verify Your Campus Connect Account',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #333;">Welcome to Campus Connect!</h2>
            <p>Hi ${name},</p>
            <p>Thank you for registering with Campus Connect. Please verify your email address to complete your registration.</p>
            <div style="text-align: center; margin: 30px 0;">
              <a href="${verificationUrl}" 
                 style="background-color: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">
                Verify Email Address
              </a>
            </div>
            <p>If the button doesn't work, copy and paste this link into your browser:</p>
            <p style="word-break: break-all; color: #666;">${verificationUrl}</p>
            <p>This link will expire in 24 hours.</p>
            <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
            <p style="color: #666; font-size: 12px;">
              If you didn't create an account with Campus Connect, please ignore this email.
            </p>
          </div>
        `,
      };

      await this.transporter.sendMail(mailOptions);
      logger.info(`Verification email sent to ${email}`);
      return true;
    } catch (error) {
      logger.error('Failed to send verification email:', error);
      return false;
    }
  }

  async sendPasswordResetEmail(email: string, name: string, resetToken: string): Promise<boolean> {
    try {
      const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;

      const mailOptions = {
        from: process.env.EMAIL_FROM,
        to: email,
        subject: 'Reset Your Campus Connect Password',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #333;">Password Reset Request</h2>
            <p>Hi ${name},</p>
            <p>You requested to reset your password for your Campus Connect account.</p>
            <div style="text-align: center; margin: 30px 0;">
              <a href="${resetUrl}" 
                 style="background-color: #dc3545; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">
                Reset Password
              </a>
            </div>
            <p>If the button doesn't work, copy and paste this link into your browser:</p>
            <p style="word-break: break-all; color: #666;">${resetUrl}</p>
            <p>This link will expire in 1 hour.</p>
            <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
            <p style="color: #666; font-size: 12px;">
              If you didn't request a password reset, please ignore this email.
            </p>
          </div>
        `,
      };

      await this.transporter.sendMail(mailOptions);
      logger.info(`Password reset email sent to ${email}`);
      return true;
    } catch (error) {
      logger.error('Failed to send password reset email:', error);
      return false;
    }
  }

  async sendBulkEmail(email: string, name: string, title: string, content: string): Promise<boolean> {
    try {
      const mailOptions = {
        from: process.env.EMAIL_FROM,
        to: email,
        subject: title,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #333;">${title}</h2>
            <p>Hi ${name},</p>
            <div style="margin: 20px 0; line-height: 1.6;">
              ${content.replace(/\n/g, '<br>')}
            </div>
            <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
            <p style="color: #666; font-size: 12px;">
              This message was sent from Campus Connect Alumni Network.
            </p>
          </div>
        `,
      };

      await this.transporter.sendMail(mailOptions);
      logger.info(`Bulk email sent to ${email}`);
      return true;
    } catch (error) {
      logger.error('Failed to send bulk email:', error);
      return false;
    }
  }

  async sendDonationReceipt(email: string, name: string, amount: number, campaignTitle: string, donationId: string): Promise<boolean> {
    try {
      const mailOptions = {
        from: process.env.EMAIL_FROM,
        to: email,
        subject: 'Donation Receipt - Thank You!',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #333;">Thank You for Your Donation!</h2>
            <p>Dear ${name},</p>
            <p>Thank you for your generous donation to <strong>${campaignTitle}</strong>.</p>
            <div style="background-color: #f5f5f5; padding: 20px; margin: 20px 0; border-radius: 5px;">
              <h3>Donation Details:</h3>
              <p><strong>Amount:</strong> $${amount.toFixed(2)}</p>
              <p><strong>Campaign:</strong> ${campaignTitle}</p>
              <p><strong>Donation ID:</strong> ${donationId}</p>
              <p><strong>Date:</strong> ${new Date().toLocaleDateString()}</p>
            </div>
            <p>Your contribution makes a real difference in our community.</p>
            <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
            <p style="color: #666; font-size: 12px;">
              This is your official donation receipt. Please keep it for your records.
            </p>
          </div>
        `,
      };

      await this.transporter.sendMail(mailOptions);
      logger.info(`Donation receipt sent to ${email}`);
      return true;
    } catch (error) {
      logger.error('Failed to send donation receipt:', error);
      return false;
    }
  }

  async verifyEmailExists(email: string): Promise<boolean> {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  async sendWelcomeEmail(email: string, name: string): Promise<boolean> {
    try {
      const mailOptions = {
        from: process.env.EMAIL_FROM,
        to: email,
        subject: '🎉 Welcome to Mentor Match - Your Journey Starts Now!',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #2196f3;">Welcome to Mentor Match, ${name}! 🚀</h2>
            <p>You've just joined a community of amazing mentors and learners!</p>
            
            <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; border-radius: 10px; margin: 20px 0;">
              <h3 style="margin: 0 0 10px 0;">🎯 3 Mentors Ready to Help You</h3>
              <p style="margin: 0;">Based on your interests, we've found perfect mentor matches waiting to connect!</p>
            </div>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${process.env.FRONTEND_URL}/mentors" 
                 style="background-color: #ff9800; color: white; padding: 15px 30px; text-decoration: none; border-radius: 25px; display: inline-block; font-weight: bold;">
                View Your Mentor Matches
              </a>
            </div>
            
            <div style="background-color: #f0f8f0; padding: 15px; border-radius: 8px; margin: 20px 0;">
              <h4 style="color: #4caf50; margin: 0 0 10px 0;">💡 Quick Tip:</h4>
              <p style="margin: 0;">Complete your profile in the next 24 hours to unlock 3 free mentor credits!</p>
            </div>
            
            <p>Ready to accelerate your growth? Your mentors are waiting!</p>
          </div>
        `,
      };

      await this.transporter.sendMail(mailOptions);
      logger.info(`Welcome email sent to ${email}`);
      return true;
    } catch (error) {
      logger.error('Failed to send welcome email:', error);
      return false;
    }
  }

  async sendOnboardingNudge(email: string, name: string, completeness: number): Promise<boolean> {
    try {
      const mailOptions = {
        from: process.env.EMAIL_FROM,
        to: email,
        subject: `${name}, you're ${completeness}% done! Unlock your mentors 🔓`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #ff9800;">Almost there, ${name}! 🎯</h2>
            <p>You're making great progress on your Mentor Match profile!</p>
            
            <div style="background-color: #fff3e0; padding: 20px; border-radius: 10px; margin: 20px 0; border-left: 4px solid #ff9800;">
              <div style="display: flex; align-items: center; margin-bottom: 15px;">
                <div style="background-color: #ff9800; color: white; width: 40px; height: 40px; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin-right: 15px;">
                  ${completeness}%
                </div>
                <div>
                  <h3 style="margin: 0; color: #ff9800;">Profile Progress</h3>
                  <p style="margin: 0; color: #666;">Just a few more steps to go!</p>
                </div>
              </div>
              <div style="background-color: #e0e0e0; height: 8px; border-radius: 4px; overflow: hidden;">
                <div style="background-color: #ff9800; height: 100%; width: ${completeness}%; transition: width 0.3s ease;"></div>
              </div>
            </div>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${process.env.FRONTEND_URL}/onboarding" 
                 style="background-color: #4caf50; color: white; padding: 15px 30px; text-decoration: none; border-radius: 25px; display: inline-block; font-weight: bold;">
                Complete Profile & Earn 3 Credits
              </a>
            </div>
            
            <p style="text-align: center; color: #666;">⏰ Complete in the next 2 hours and get a bonus mentor introduction!</p>
          </div>
        `,
      };

      await this.transporter.sendMail(mailOptions);
      logger.info(`Onboarding nudge sent to ${email}`);
      return true;
    } catch (error) {
      logger.error('Failed to send onboarding nudge:', error);
      return false;
    }
  }

  async sendMail(mailOptions: any): Promise<any> {
    return await this.transporter.sendMail(mailOptions);
  }
}

export default new EmailService();