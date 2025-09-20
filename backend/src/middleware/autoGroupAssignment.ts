import { Request, Response, NextFunction } from 'express';
import DefaultGroupService from '../services/DefaultGroupService';

interface AuthRequest extends Request {
  user?: { id: string };
}

// Middleware to automatically assign users to default groups after profile updates
export const autoAssignToDefaultGroups = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;
    const { graduationYear, department } = req.body;

    // Only proceed if graduation year and department are provided
    if (userId && graduationYear && department) {
      // Add user to default group asynchronously (don't block the response)
      DefaultGroupService.addUserToDefaultGroup(userId).catch(error => {
        console.error('Error auto-assigning to default group:', error);
      });
    }

    next();
  } catch (error) {
    // Don't block the main request if group assignment fails
    console.error('Error in auto group assignment middleware:', error);
    next();
  }
};

// Middleware to update directory entries when user profile changes
export const updateDirectoryEntries = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;

    if (userId) {
      // Update directory entries asynchronously
      DefaultGroupService.updateUserDirectoryEntry(userId).catch(error => {
        console.error('Error updating directory entries:', error);
      });
    }

    next();
  } catch (error) {
    console.error('Error in directory update middleware:', error);
    next();
  }
};