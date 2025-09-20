import { Request, Response } from 'express';
import User from '../models/User';
import Alumni from '../models/Alumni';
import DataConsent from '../models/DataConsent';
import DataRetention from '../models/DataRetention';
import AuditLog from '../models/AuditLog';

export const grantConsent = async (req: Request, res: Response) => {
  try {
    const { consentType, granted } = req.body;
    
    await DataConsent.findOneAndUpdate(
      { userId: (req as any).user?.id, consentType },
      {
        granted,
        grantedAt: granted ? new Date() : undefined,
        revokedAt: !granted ? new Date() : undefined,
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      },
      { upsert: true }
    );
    
    res.json({ message: 'Consent updated successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error updating consent', error });
  }
};

export const exportUserData = async (req: Request, res: Response) => {
  try {
    const user = await User.findById((req as any).user?.id);
    const alumni = await Alumni.findOne({ userId: (req as any).user?.id });
    const consents = await DataConsent.find({ userId: (req as any).user?.id });
    
    const exportData = {
      user: user?.toObject(),
      alumni: alumni?.toObject(),
      consents: consents.map(c => c.toObject()),
      exportedAt: new Date()
    };
    
    res.json(exportData);
  } catch (error) {
    res.status(500).json({ message: 'Error exporting data', error });
  }
};

export const deleteUserData = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    
    // Anonymize instead of delete to maintain referential integrity
    await User.findByIdAndUpdate(userId, {
      name: 'Deleted User',
      email: `deleted_${userId}@anonymized.com`,
      isActive: false
    });
    
    await Alumni.findOneAndUpdate(
      { userId },
      { $unset: { linkedinProfile: 1, phone: 1, address: 1 } }
    );
    
    // Schedule data retention
    await DataRetention.create({
      userId,
      dataType: 'profile',
      retentionPeriod: 30,
      scheduledDeletion: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
    });
    
    res.json({ message: 'Data deletion initiated' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting data', error });
  }
};

export const anonymizeData = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    
    // Generate random anonymized data
    const randomId = Math.random().toString(36).substring(7);
    
    await User.findByIdAndUpdate(userId, {
      name: `User_${randomId}`,
      email: `user_${randomId}@anonymized.com`
    });
    
    await Alumni.findOneAndUpdate(
      { userId },
      {
        $unset: { 
          linkedinProfile: 1, 
          phone: 1, 
          address: 1,
          achievements: 1
        }
      }
    );
    
    res.json({ message: 'Data anonymized successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error anonymizing data', error });
  }
};

export const getAuditLogs = async (req: Request, res: Response) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    
    const logs = await AuditLog.find({ userId: (req as any).user?.id })
      .sort({ timestamp: -1 })
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit));
    
    res.json(logs);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching audit logs', error });
  }
};

export const scheduleDataCleanup = async (req: Request, res: Response) => {
  try {
    const expiredRetentions = await DataRetention.find({
      scheduledDeletion: { $lte: new Date() },
      isDeleted: false
    });
    
    for (const retention of expiredRetentions) {
      switch (retention.dataType) {
        case 'profile':
          await User.findByIdAndDelete(retention.userId);
          break;
        case 'academic':
          // Delete academic records
          break;
        case 'engagement':
          // Delete engagement data
          break;
      }
      
      retention.isDeleted = true;
      retention.deletedAt = new Date();
      await retention.save();
    }
    
    res.json({ message: 'Data cleanup completed', processed: expiredRetentions.length });
  } catch (error) {
    res.status(500).json({ message: 'Error during cleanup', error });
  }
};