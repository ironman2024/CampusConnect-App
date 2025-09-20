import admin from 'firebase-admin';
import PushNotification from '../models/PushNotification';
import logger from './logger';

class PushNotificationService {
  private initialized = false;

  constructor() {
    this.initializeFirebase();
  }

  private initializeFirebase() {
    try {
      if (!admin.apps.length && process.env.FIREBASE_SERVICE_ACCOUNT) {
        const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
        admin.initializeApp({
          credential: admin.credential.cert(serviceAccount)
        });
        this.initialized = true;
      }
    } catch (error) {
      logger.error('Failed to initialize Firebase:', error);
    }
  }

  // Register device token
  async registerDevice(userId: string, deviceToken: string, platform: 'ios' | 'android' | 'web') {
    try {
      await PushNotification.findOneAndUpdate(
        { user: userId, deviceToken },
        { platform, isActive: true, lastUsed: new Date() },
        { upsert: true, new: true }
      );
      return { success: true };
    } catch (error) {
      throw new Error('Failed to register device');
    }
  }

  // Send notification to user
  async sendNotificationToUser(userId: string, notification: any) {
    if (!this.initialized) return { success: false, error: 'Firebase not initialized' };

    try {
      const devices = await PushNotification.find({ 
        user: userId, 
        isActive: true 
      });

      if (devices.length === 0) {
        return { success: false, error: 'No devices registered' };
      }

      const tokens = devices.map(device => device.deviceToken);
      
      const message = {
        notification: {
          title: notification.title,
          body: notification.body
        },
        data: notification.data || {}
      };

      // Send to each token individually
      const results = await Promise.allSettled(
        tokens.map(token => 
          admin.messaging().send({ ...message, token })
        )
      );

      const successCount = results.filter(r => r.status === 'fulfilled').length;
      const failureCount = results.filter(r => r.status === 'rejected').length;

      // Handle failed tokens
      if (failureCount > 0) {
        const failedTokens: string[] = [];
        results.forEach((result, idx) => {
          if (result.status === 'rejected') {
            failedTokens.push(tokens[idx]);
          }
        });

        // Deactivate failed tokens
        await PushNotification.updateMany(
          { deviceToken: { $in: failedTokens } },
          { isActive: false }
        );
      }

      return { 
        success: true, 
        successCount,
        failureCount 
      };
    } catch (error) {
      logger.error('Failed to send push notification:', error);
      throw new Error('Failed to send notification');
    }
  }

  // Send bulk notifications
  async sendBulkNotifications(userIds: string[], notification: any) {
    const results = await Promise.allSettled(
      userIds.map(userId => this.sendNotificationToUser(userId, notification))
    );

    const successful = results.filter(r => r.status === 'fulfilled').length;
    const failed = results.filter(r => r.status === 'rejected').length;

    return { successful, failed, total: userIds.length };
  }

  // Send event notification
  async sendEventNotification(eventId: string, type: 'reminder' | 'update' | 'cancellation') {
    try {
      const Event = require('../models/Event').default;
      const event = await Event.findById(eventId).populate('registrations.leader', '_id');
      
      if (!event) return;

      const userIds = event.registrations.map((reg: any) => reg.leader._id.toString());
      
      const notifications = {
        reminder: {
          title: 'Event Reminder',
          body: `Don't forget: ${event.title} is starting soon!`,
          data: { eventId, type: 'event_reminder' }
        },
        update: {
          title: 'Event Updated',
          body: `${event.title} has been updated. Check for details.`,
          data: { eventId, type: 'event_update' }
        },
        cancellation: {
          title: 'Event Cancelled',
          body: `${event.title} has been cancelled.`,
          data: { eventId, type: 'event_cancellation' }
        }
      };

      return this.sendBulkNotifications(userIds, notifications[type]);
    } catch (error) {
      logger.error('Failed to send event notification:', error);
    }
  }

  // Send message notification
  async sendMessageNotification(recipientId: string, senderName: string, messagePreview: string) {
    const notification = {
      title: `New message from ${senderName}`,
      body: messagePreview.substring(0, 100),
      data: { type: 'new_message', senderId: senderName }
    };

    return this.sendNotificationToUser(recipientId, notification);
  }
}

export default new PushNotificationService();