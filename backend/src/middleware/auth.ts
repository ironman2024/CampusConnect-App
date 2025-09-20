import { Request, Response, NextFunction } from 'express';
import * as jwt from 'jsonwebtoken';
import User from '../models/User';

interface DecodedToken {
  userId: string;
  iat?: number;
  exp?: number;
}

// Optional authentication middleware
const auth = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');

    if (!token) {
      return next();
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || 'campus_connect_b2c77d8e9a4f5c6b3a2e1d'
    ) as DecodedToken;

    if (decoded?.userId) {
      const user = await User.findById(decoded.userId);
      if (user) {
        (req as any).user = {
          _id: user._id,
          id: user._id.toString(),
          role: user.role,
          userType: user.role
        };
      }
    }
    
    next();
  } catch (error) {
    next();
  }
};

// Required authentication middleware
const requireAuth = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');

    if (!token) {
      return res.status(401).json({ message: 'Access denied. No token provided.' });
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || 'campus_connect_b2c77d8e9a4f5c6b3a2e1d'
    ) as DecodedToken;

    const user = await User.findById(decoded.userId);
    if (!user) {
      return res.status(401).json({ message: 'Invalid token. User not found.' });
    }

    (req as any).user = {
      _id: user._id,
      id: user._id.toString(),
      role: user.role,
      userType: user.role
    };
    
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid token.' });
  }
};

export default auth;
export const authenticateToken = auth;
export { requireAuth };
