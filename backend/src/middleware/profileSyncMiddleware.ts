import { Request, Response, NextFunction } from 'express';
import ProfileSyncService from '../services/ProfileSyncService';

interface AuthRequest extends Request {
  user?: { id: string };
}

/**
 * Middleware to automatically sync profile changes to networking groups
 */
export const autoSyncProfile = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    // Store original res.json to intercept successful responses
    const originalJson = res.json;
    
    res.json = (body: any) => {
      // Only sync if the request was successful (status 200-299)
      if (res.statusCode >= 200 && res.statusCode < 300 && req.user?.id) {
        // Async sync without blocking the response
        ProfileSyncService.syncUserProfileToGroups(req.user.id)
          .then(() => {
            console.log(`Profile auto-synced for user ${req.user?.id}`);
          })
          .catch((error) => {
            console.error(`Profile sync failed for user ${req.user?.id}:`, error);
          });
      }
      
      // Call original json method
      return originalJson.call(res, body);
    };
    
    next();
  } catch (error) {
    console.error('Profile sync middleware error:', error);
    next(); // Continue without blocking the request
  }
};

/**
 * Middleware specifically for profile update routes that need immediate sync
 */
export const syncProfileOnUpdate = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    // Store original res.json to intercept successful responses
    const originalJson = res.json;
    
    res.json = (body: any) => {
      // Only sync if the request was successful and user exists
      if (res.statusCode >= 200 && res.statusCode < 300 && req.user?.id) {
        // Immediate sync for profile updates
        ProfileSyncService.syncUserProfileToGroups(req.user.id)
          .then(() => {
            // Modify response to indicate auto-sync occurred
            if (typeof body === 'object' && body !== null) {
              body.autoSynced = true;
              body.syncMessage = 'Profile automatically synced to all networking groups';
            }
            return originalJson.call(res, body);
          })
          .catch((error) => {
            console.error(`Profile sync failed for user ${req.user?.id}:`, error);
            // Still return success but indicate sync failure
            if (typeof body === 'object' && body !== null) {
              body.autoSynced = false;
              body.syncError = 'Profile updated but sync to groups failed';
            }
            return originalJson.call(res, body);
          });
      } else {
        // Call original json method if no sync needed
        return originalJson.call(res, body);
      }
    };
    
    next();
  } catch (error) {
    console.error('Profile sync middleware error:', error);
    next(); // Continue without blocking the request
  }
};

export default { autoSyncProfile, syncProfileOnUpdate };