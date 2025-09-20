import nodemailer from 'nodemailer';
import User from '../models/User';
import emailService from './emailService';
import logger from './logger';

class EmailOutreachService {
  // Send personalized outreach email
  async sendOutreachEmail(senderId: string, recipientId: string, subject: string, message: string) {
    try {
      const [sender, recipient] = await Promise.all([
        User.findById(senderId),
        User.findById(recipientId)
      ]);

      if (!sender || !recipient) {
        throw new Error('Sender or recipient not found');
      }

      const emailContent = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Message from ${sender.name}</h2>
          <p>Hi ${recipient.name},</p>
          <div style="background-color: #f5f5f5; padding: 20px; margin: 20px 0; border-radius: 5px;">
            ${message.replace(/\n/g, '<br>')}
          </div>
          <p>Best regards,<br>${sender.name}</p>
          <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
          <p style="color: #666; font-size: 12px;">
            This message was sent through Campus Connect Alumni Network.
            <br>Reply directly to this email to respond to ${sender.name}.
          </p>
        </div>
      `;

      const mailOptions = {
        from: process.env.EMAIL_FROM,
        to: recipient.email,
        replyTo: sender.email,
        subject: `[Campus Connect] ${subject}`,
        html: emailContent
      };

      await emailService.sendMail(mailOptions);
      logger.info(`Outreach email sent from ${sender.email} to ${recipient.email}`);
      
      return { success: true };
    } catch (error) {
      logger.error('Failed to send outreach email:', error);
      throw new Error('Failed to send outreach email');
    }
  }

  // Send bulk outreach emails
  async sendBulkOutreach(senderId: string, recipientIds: string[], subject: string, message: string) {
    const results = await Promise.allSettled(
      recipientIds.map(recipientId => 
        this.sendOutreachEmail(senderId, recipientId, subject, message)
      )
    );

    const successful = results.filter(r => r.status === 'fulfilled').length;
    const failed = results.filter(r => r.status === 'rejected').length;

    return { successful, failed, total: recipientIds.length };
  }

  // Send event invitation email
  async sendEventInvitation(eventId: string, recipientEmails: string[], personalMessage?: string) {
    try {
      const Event = require('../models/Event').default;
      const event = await Event.findById(eventId).populate('organizer', 'name email');
      
      if (!event) throw new Error('Event not found');

      const emailContent = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">You're Invited: ${event.title}</h2>
          <div style="background-color: #f8f9fa; padding: 20px; margin: 20px 0; border-radius: 5px;">
            <h3>${event.title}</h3>
            <p><strong>Date:</strong> ${new Date(event.date).toLocaleDateString()}</p>
            <p><strong>Location:</strong> ${event.location}</p>
            <p><strong>Organizer:</strong> ${event.organizer.name}</p>
            <p><strong>Description:</strong></p>
            <p>${event.description}</p>
          </div>
          ${personalMessage ? `
            <div style="background-color: #e3f2fd; padding: 15px; margin: 20px 0; border-radius: 5px;">
              <p><strong>Personal Message:</strong></p>
              <p>${personalMessage}</p>
            </div>
          ` : ''}
          <div style="text-align: center; margin: 30px 0;">
            <a href="${process.env.FRONTEND_URL}/events" 
               style="background-color: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">
              View Event Details
            </a>
          </div>
          <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
          <p style="color: #666; font-size: 12px;">
            This invitation was sent through Campus Connect Alumni Network.
          </p>
        </div>
      `;

      const emailPromises = recipientEmails.map(email => 
        emailService.sendMail({
          from: process.env.EMAIL_FROM,
          to: email,
          replyTo: event.organizer.email,
          subject: `Invitation: ${event.title}`,
          html: emailContent
        })
      );

      await Promise.allSettled(emailPromises);
      return { success: true, sent: recipientEmails.length };
    } catch (error) {
      logger.error('Failed to send event invitations:', error);
      throw new Error('Failed to send event invitations');
    }
  }

  // Send networking introduction email
  async sendNetworkingIntroduction(introducerId: string, person1Id: string, person2Id: string, message: string) {
    try {
      const [introducer, person1, person2] = await Promise.all([
        User.findById(introducerId),
        User.findById(person1Id),
        User.findById(person2Id)
      ]);

      if (!introducer || !person1 || !person2) {
        throw new Error('One or more users not found');
      }

      const emailContent = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Introduction from ${introducer.name}</h2>
          <p>Hi ${person1.name} and ${person2.name},</p>
          <p>I'd like to introduce you both:</p>
          <div style="background-color: #f5f5f5; padding: 20px; margin: 20px 0; border-radius: 5px;">
            ${message.replace(/\n/g, '<br>')}
          </div>
          <p>I think you both would benefit from connecting. Please feel free to reach out to each other!</p>
          <p>Best regards,<br>${introducer.name}</p>
          <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
          <p style="color: #666; font-size: 12px;">
            This introduction was facilitated through Campus Connect Alumni Network.
          </p>
        </div>
      `;

      await Promise.all([
        emailService.sendMail({
          from: process.env.EMAIL_FROM,
          to: [person1.email, person2.email],
          cc: introducer.email,
          subject: `Introduction: ${person1.name} <> ${person2.name}`,
          html: emailContent
        })
      ]);

      return { success: true };
    } catch (error) {
      logger.error('Failed to send networking introduction:', error);
      throw new Error('Failed to send networking introduction');
    }
  }
}

export default new EmailOutreachService();