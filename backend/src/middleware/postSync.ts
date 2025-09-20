import { Request, Response, NextFunction } from 'express';
import PostProfileSyncService from '../services/PostProfileSyncService';

interface AuthRequest extends Request {
  user?: { _id: string; id: string };
}

/**
 * Middleware to automatically sync posts to user profiles
 */
export const autoSyncPostToProfile = async (req: AuthRequest, res: Response, next: NextFunction) => {
  // Store original res.json to intercept successful responses
  const originalJson = res.json;
  
  res.json = function(data: any) {
    // Only sync if the post was created successfully (status 201)
    if (res.statusCode === 201 && req.user?._id && req.body?.content) {
      // Async sync - don't block the response
      PostProfileSyncService.syncPostToProfile(req.user._id, {
        content: req.body.content,
        type: req.body.type || 'general',
        createdAt: new Date()
      }).catch(error => {
        console.error('Background post sync failed:', error);
      });
    }
    
    // Call original json method
    return originalJson.call(this, data);
  };
  
  next();
};

export default autoSyncPostToProfile;