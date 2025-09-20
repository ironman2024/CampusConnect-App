import { Request, Response } from 'express';
import { ProfileAutoFillService } from '../services/ProfileAutoFillService';
import User from '../models/User';
import UserProfile from '../models/UserProfile';
import multer from 'multer';
import path from 'path';

// Configure multer for resume uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../../uploads/resumes'));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1E9)}`;
    const ext = path.extname(file.originalname);
    cb(null, `resume-${uniqueSuffix}${ext}`);
  }
});

export const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /pdf|doc|docx/;
    const valid = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    cb(null, valid);
  }
});

// Parse resume and return extracted data
export const parseResume = async (req: any, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No resume file uploaded' });
    }

    const filePath = req.file.path;
    const extractedData = await ProfileAutoFillService.parseResume(filePath);

    res.json({
      success: true,
      data: extractedData,
      message: 'Resume parsed successfully'
    });
  } catch (error: any) {
    console.error('Resume parsing error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to parse resume'
    });
  }
};

// Fetch LinkedIn profile data
export const fetchLinkedInData = async (req: Request, res: Response) => {
  try {
    const { profileUrl } = req.body;

    if (!profileUrl) {
      return res.status(400).json({ message: 'LinkedIn profile URL is required' });
    }

    const extractedData = await ProfileAutoFillService.fetchLinkedInData(profileUrl);

    res.json({
      success: true,
      data: extractedData,
      message: 'LinkedIn data fetched successfully'
    });
  } catch (error: any) {
    console.error('LinkedIn fetch error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch LinkedIn data'
    });
  }
};

// Fetch GitHub profile data
export const fetchGitHubData = async (req: Request, res: Response) => {
  try {
    const { profileUrl } = req.body;

    if (!profileUrl) {
      return res.status(400).json({ message: 'GitHub profile URL is required' });
    }

    const extractedData = await ProfileAutoFillService.fetchGitHubData(profileUrl);

    res.json({
      success: true,
      data: extractedData,
      message: 'GitHub data fetched successfully'
    });
  } catch (error: any) {
    console.error('GitHub fetch error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch GitHub data'
    });
  }
};

// Auto-fill profile with merged data from multiple sources
export const autoFillProfile = async (req: any, res: Response) => {
  try {
    const userId = req.user._id;
    const { resumeData, linkedinData, githubData, applyChanges = false } = req.body;

    // Merge all available data sources
    const dataSources = [resumeData, linkedinData, githubData].filter(Boolean);
    const mergedData = ProfileAutoFillService.mergeProfileData(...dataSources);

    if (applyChanges) {
      // Update user profile with merged data
      const user = await User.findById(userId);
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      // Update user fields
      if (mergedData.name) user.name = mergedData.name;
      if (mergedData.bio) user.bio = mergedData.bio;
      if (mergedData.linkedin) user.linkedin = mergedData.linkedin;
      if (mergedData.github) user.github = mergedData.github;
      if (mergedData.location) user.location = mergedData.location;
      if (mergedData.currentPosition) user.currentPosition = mergedData.currentPosition;
      if (mergedData.currentCompany) user.currentCompany = mergedData.currentCompany;

      // Update skills
      if (mergedData.skills && mergedData.skills.length > 0) {
        user.skills = mergedData.skills.map(skill => ({
          name: skill,
          proficiency: 3, // Default to intermediate
          endorsements: []
        }));
      }

      // Update experiences
      if (mergedData.experiences && mergedData.experiences.length > 0) {
        user.experiences = mergedData.experiences;
      }

      // Update projects
      if (mergedData.projects && mergedData.projects.length > 0) {
        user.projects = mergedData.projects.map(project => ({
          ...project,
          startDate: new Date(),
          status: 'completed' as const,
          visibility: 'public' as const
        }));
      }

      await user.save();

      // Update or create user profile
      let userProfile = await UserProfile.findOne({ userId });
      if (!userProfile) {
        userProfile = new UserProfile({ userId });
      }

      await userProfile.save();

      res.json({
        success: true,
        data: mergedData,
        message: 'Profile updated successfully with auto-filled data'
      });
    } else {
      // Just return the merged data for preview
      res.json({
        success: true,
        data: mergedData,
        message: 'Data merged successfully (preview mode)'
      });
    }
  } catch (error: any) {
    console.error('Auto-fill profile error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to auto-fill profile'
    });
  }
};

// Get auto-fill suggestions based on existing profile data
export const getAutoFillSuggestions = async (req: any, res: Response) => {
  try {
    const userId = req.user._id;
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const suggestions = {
      missingFields: [] as any[],
      recommendations: [] as any[]
    };

    // Check for missing essential fields
    const essentialFields = [
      { field: 'bio', label: 'Bio/Summary' },
      { field: 'linkedin', label: 'LinkedIn Profile' },
      { field: 'github', label: 'GitHub Profile' },
      { field: 'location', label: 'Location' },
      { field: 'currentPosition', label: 'Current Position' },
      { field: 'currentCompany', label: 'Current Company' }
    ];

    for (const { field, label } of essentialFields) {
      if (!user[field as keyof typeof user]) {
        suggestions.missingFields.push({
          field,
          label,
          suggestion: `Add your ${label.toLowerCase()} to improve profile completeness`
        });
      }
    }

    // Check for missing skills
    if (!user.skills || user.skills.length === 0) {
      suggestions.missingFields.push({
        field: 'skills',
        label: 'Skills',
        suggestion: 'Upload your resume or connect GitHub to auto-populate skills'
      });
    }

    // Check for missing experiences
    if (!user.experiences || user.experiences.length === 0) {
      suggestions.missingFields.push({
        field: 'experiences',
        label: 'Work Experience',
        suggestion: 'Upload your resume to auto-populate work experience'
      });
    }

    // Check for missing projects
    if (!user.projects || user.projects.length === 0) {
      suggestions.missingFields.push({
        field: 'projects',
        label: 'Projects',
        suggestion: 'Connect your GitHub account to showcase your projects'
      });
    }

    res.json({
      success: true,
      suggestions,
      profileCompleteness: Math.round(((6 - suggestions.missingFields.length) / 6) * 100)
    });
  } catch (error: any) {
    console.error('Get suggestions error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to get auto-fill suggestions'
    });
  }
};