import { Request, Response, NextFunction } from 'express';
import AuditLog from '../models/AuditLog';

export const auditMiddleware = (action: string, resource: string) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const originalSend = res.send;
    let oldData: any = null;

    // Capture old data for updates
    if (req.method === 'PUT' || req.method === 'PATCH') {
      try {
        // Store original data before modification
        oldData = req.body.originalData || null;
      } catch (error) {
        // Continue without old data
      }
    }

    res.send = function(data) {
      // Log the action
      AuditLog.create({
        userId: (req as any).user?.id,
        action: `${req.method}_${action}`,
        resource,
        resourceId: req.params.id,
        oldData,
        newData: req.method !== 'GET' ? req.body : null,
        ipAddress: req.ip || req.connection.remoteAddress,
        userAgent: req.get('User-Agent') || 'Unknown'
      }).catch(console.error);

      return originalSend.call(this, data);
    };

    next();
  };
};