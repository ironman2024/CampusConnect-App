import express from 'express';
import auth from '../middleware/auth';
import UserProfile from '../models/UserProfileNew';
import User, { IUser } from '../models/User';
import Post from '../models/Post';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import pdfParse from 'pdf-parse';
import DefaultGroupService from '../services/DefaultGroupService';
import PostProfileSyncService from '../services/PostProfileSyncService';

const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../../uploads/images'));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1E9)}`;
    const ext = path.extname(file.originalname);
    cb(null, `avatar-${uniqueSuffix}${ext}`);
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png/;
    const valid = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    cb(null, valid);
  }
});

const resumeUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, path.join(__dirname, '../../uploads/resumes'));
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1E9)}`;
      const ext = path.extname(file.originalname);
      cb(null, `resume-${uniqueSuffix}${ext}`);
    }
  }),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit for resumes
  fileFilter: (req, file, cb) => {
    const allowedTypes = /pdf/;
    const valid = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    cb(null, valid);
  }
});

// Get user profile
router.get('/user/:userId', auth, async (req, res) => {
  try {
    const userProfile = await UserProfile.findOne({ user: req.params.userId })
      .populate<{ user: IUser }>('user', 'name email avatar role bio skills linkedin github department graduationYear resume');

    // Fetch user's dashboard posts using service
    const dashboardPosts = await PostProfileSyncService.getUserDashboardPosts(req.params.userId, 10);

    if (!userProfile) {
      // If no profile exists, return user data only
      const userData = await User.findById(req.params.userId)
        .select('name email avatar role bio skills linkedin github department graduationYear resume')
        .lean();
      
      if (!userData) {
        return res.status(404).json({ message: 'User not found' });
      }

      // Transform skills data
      const formattedSkills = Array.isArray(userData.skills) 
        ? userData.skills.map((skill: any) => 
            typeof skill === 'object' ? skill.name : skill
          )
        : [];

      return res.json({
        user: {
          ...userData,
          skills: formattedSkills,
          resume: userData.resume
        },
        department: userData.department || '',
        yearOfGraduation: userData.graduationYear ? userData.graduationYear.toString() : '',
        experiences: [],
        education: [],
        projects: [],
        posts: dashboardPosts || [], // Use dashboard posts as the main posts
        dashboardPosts: dashboardPosts
      });
    }

    // Transform populated user data
    const transformedUser = {
      ...userProfile.user.toObject(),
      skills: Array.isArray(userProfile.user.skills) 
        ? userProfile.user.skills.map((skill: any) => 
            typeof skill === 'object' ? skill.name : skill
          )
        : []
    };

    // Create the response object with fallback to User model data
    const profileData = userProfile.toObject();
    const responseData = {
      ...profileData,
      user: transformedUser,
      department: profileData.department || userProfile.user.department || '',
      yearOfGraduation: profileData.yearOfGraduation || (userProfile.user.graduationYear ? userProfile.user.graduationYear.toString() : ''),
      posts: dashboardPosts || [], // Use dashboard posts as the main posts
      dashboardPosts: dashboardPosts
    };

    res.json(responseData);
  } catch (error: any) {
    console.error('Profile fetch error:', error);
    res.status(500).json({ message: error.message });
  }
});

// Add new route for avatar upload
router.post('/avatar', auth, upload.single('avatar'), async (req: any, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const avatarUrl = `/uploads/images/${req.file.filename}`;
    user.avatar = avatarUrl;
    await user.save();

    res.json({ 
      url: avatarUrl,
      message: 'Avatar uploaded successfully' 
    });
  } catch (error: any) {
    console.error('Avatar upload error:', error);
    res.status(500).json({ message: error.message });
  }
});

// Resume upload route
router.post('/resume', auth, resumeUpload.single('resume'), async (req: any, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No resume file uploaded' });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const resumeUrl = `/uploads/resumes/${req.file.filename}`;
    user.resume = resumeUrl;
    await user.save();

    res.json({ 
      url: resumeUrl,
      message: 'Resume uploaded successfully' 
    });
  } catch (error: any) {
    console.error('Resume upload error:', error);
    res.status(500).json({ message: error.message });
  }
});

// Profile setup for new users
router.post('/setup', auth, async (req: any, res) => {
  try {
    console.log('Profile setup request from user:', req.user);
    
    if (!req.user?._id) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    console.log('Setting up profile for user:', user.name, user.email);

    // Validate and format skills
    const formattedSkills = Array.isArray(req.body.skills) 
      ? req.body.skills.map((skill: any) => {
          if (typeof skill === 'string') {
            return {
              name: skill,
              proficiency: 1,
              endorsements: []
            };
          }
          return skill;
        })
      : [];

    // Update user model fields
    const userUpdateData = {
      bio: req.body.about,
      skills: formattedSkills,
      linkedin: req.body.linkedin,
      github: req.body.github,
      ...(req.body.resume && { resume: req.body.resume })
    };

    await User.findByIdAndUpdate(req.user._id, userUpdateData, { new: true });

    // Create profile document - filter out empty entries
    const profileData = {
      user: req.user._id,
      department: req.body.department || '',
      yearOfGraduation: req.body.yearOfGraduation || '',
      experiences: Array.isArray(req.body.experiences) ? req.body.experiences
        .filter((exp: any) => exp.title && exp.title.trim() && exp.company && exp.company.trim())
        .map((exp: any) => ({
          ...exp,
          description: Array.isArray(exp.description) ? exp.description.join('. ') : (exp.description || ''),
          startDate: exp.startDate || exp.start_date || '2024-01-01',
          endDate: exp.endDate || exp.end_date || '2024-12-31'
        })) : [],
      education: Array.isArray(req.body.education) ? req.body.education
        .filter((edu: any) => edu.degree && edu.degree.trim() && edu.institution && edu.institution.trim())
        .map((edu: any) => ({
          ...edu,
          startDate: edu.startDate || edu.start_date || '2020-09-01',
          endDate: edu.endDate || edu.end_date || '2024-05-31'
        })) : [],
      projects: Array.isArray(req.body.projects) ? req.body.projects
        .filter((proj: any) => proj.title && proj.title.trim()) : []
    };

    let profile = await UserProfile.findOne({ user: req.user._id });
    if (!profile) {
      profile = new UserProfile(profileData);
    } else {
      Object.assign(profile, profileData);
    }

    await profile.save();
    
    // Add user to default group if graduation year and department are provided
    if (req.body.yearOfGraduation && req.body.department) {
      try {
        // Update user with graduation info for group assignment
        await User.findByIdAndUpdate(req.user._id, {
          graduationYear: parseInt(req.body.yearOfGraduation),
          department: req.body.department
        });
        await DefaultGroupService.addUserToDefaultGroup(req.user._id.toString());
      } catch (error) {
        console.error('Error adding to default group:', error);
      }
    }
    
    // Fetch user's dashboard posts for the response
    const dashboardPosts = await PostProfileSyncService.getUserDashboardPosts(req.user._id, 5);
    
    res.json({ 
      message: 'Profile setup completed successfully', 
      profile: {
        ...profile.toObject(),
        dashboardPosts: dashboardPosts
      }
    });
  } catch (error: any) {
    console.error('Profile setup error:', error);
    res.status(500).json({ 
      message: 'Error setting up profile',
      error: error.message 
    });
  }
});

// Resume parsing endpoint
router.post('/parse-resume', auth, resumeUpload.single('resume'), async (req: any, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No resume file uploaded' });
    }

    const pdfBuffer = fs.readFileSync(req.file.path);
    const pdfData = await pdfParse(pdfBuffer);
    const text = pdfData.text;

    // Parse sections by splitting on common headers
    const sections = {
      education: '',
      experience: '',
      projects: '',
      skills: '',
      certifications: '',
      achievements: ''
    };

    // Split text into sections
    const sectionHeaders = /(EDUCATION|EXPERIENCE|PROJECTS|SKILLS|CERTIFICATIONS?|ACHIEVEMENTS?|AWARDS?)\s*:?/gi;
    const parts = text.split(sectionHeaders);
    
    for (let i = 1; i < parts.length; i += 2) {
      const header = parts[i].toLowerCase().replace(/s$/, '');
      const content = parts[i + 1] || '';
      if (sections.hasOwnProperty(header)) {
        sections[header as keyof typeof sections] = content.trim();
      }
    }

    // Extract basic info from top of resume
    const topSection = parts[0] || text.substring(0, 500);
    
    const nameMatch = topSection.match(/^\s*([A-Z][a-z]+\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/);
    const name = nameMatch ? nameMatch[1].trim() : '';

    const emailMatch = topSection.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
    const email = emailMatch ? emailMatch[1] : '';

    const phoneMatch = topSection.match(/([+]?\d{1,4}[-\s]?\d{10})/);
    const phone = phoneMatch ? phoneMatch[1] : '';

    const githubMatch = topSection.match(/(github\.com\/[\w-]+)/);
    const linkedinMatch = topSection.match(/(linkedin\.com\/in\/[\w-]+)/);
    const githubUrl = githubMatch ? `https://${githubMatch[1]}` : '';
    const linkedinUrl = linkedinMatch ? `https://${linkedinMatch[1]}` : '';

    // Parse Education
    const education: any[] = [];
    if (sections.education) {
      const degreeMatch = sections.education.match(/(Bachelor|Master|B\.?E\.?|B\.?Tech|M\.?Tech)\s+(?:of\s+|in\s+)?([^\n]+)/i);
      const institutionMatch = sections.education.match(/([^\n]*(?:University|College|Institute)[^\n]*)/i);
      const cgpaMatch = sections.education.match(/(\d+\.\d+)\s*\/\s*(\d+\.\d+)|CGPA\s*:?\s*(\d+\.\d+)/);
      const dateMatch = sections.education.match(/(\w+\s+\d{4})\s*[-–]\s*(\w+\s+\d{4}|Present)/);
      
      if (degreeMatch) {
        education.push({
          degree: `${degreeMatch[1]} ${degreeMatch[2]}`.trim(),
          institution: institutionMatch ? institutionMatch[1].trim() : 'University',
          start_date: dateMatch ? dateMatch[1] : 'Aug 2022',
          end_date: dateMatch ? dateMatch[2] : 'May 2026',
          cgpa: cgpaMatch ? (cgpaMatch[1] || cgpaMatch[3]) + '/' + (cgpaMatch[2] || '10.0') : '',
          coursework: []
        });
      }
    }

    // Parse Experience
    const experiences: any[] = [];
    if (sections.experience) {
      const expEntries = sections.experience.split(/\n\s*\n/).filter(entry => entry.trim().length > 50);
      expEntries.forEach(entry => {
        const titleMatch = entry.match(/^([^\n]+?)(?:\s+at\s+|\s+-\s+|\n)/);
        const companyMatch = entry.match(/(?:at\s+|Company:\s*)([^\n,]+)/i) || entry.match(/\n([^\n]+?)(?:\s*,\s*[A-Z][a-z]+)?\s*\n/);
        const dateMatch = entry.match(/(\w+\s+\d{4})\s*[-–]\s*(\w+\s+\d{4}|Present)/i);
        const bulletPoints = entry.match(/[•\-\*]\s*([^\n]+)/g) || [];
        
        if (titleMatch) {
          experiences.push({
            title: titleMatch[1].trim(),
            company: companyMatch ? companyMatch[1].trim() : 'Company',
            start_date: dateMatch ? dateMatch[1] : 'Jan 2024',
            end_date: dateMatch ? dateMatch[2] : 'Present',
            description: bulletPoints.map(bullet => bullet.replace(/[•\-\*]\s*/, '').trim())
          });
        }
      });
    }

    // Parse Projects
    const projects: any[] = [];
    if (sections.projects) {
      const projectEntries = sections.projects.split(/\n\s*\n/).filter(entry => entry.trim().length > 30);
      projectEntries.forEach(entry => {
        const titleMatch = entry.match(/^([^\n]+?)(?:\s*[-–:]|\n)/);
        const techMatch = entry.match(/(?:Tech Stack|Technologies?)\s*:?\s*\[([^\]]+)\]|(?:Built with|Using)\s*:?\s*([^\n]+)/i);
        const dateMatch = entry.match(/(\w+\s+\d{4})/i);
        const bulletPoints = entry.match(/[•\-\*]\s*([^\n]+)/g) || [];
        
        if (titleMatch) {
          const techString = techMatch ? (techMatch[1] || techMatch[2]) : '';
          const techStack = techString ? techString.split(/[,;]/).map(t => t.trim().replace(/["\']/g, '')) : [];
          
          projects.push({
            title: titleMatch[1].trim(),
            tech_stack: techStack,
            date: dateMatch ? dateMatch[1] : 'Recent',
            description: bulletPoints.map(bullet => bullet.replace(/[•\-\*]\s*/, '').trim())
          });
        }
      });
    }

    // Parse Skills
    const skillsObj = {
      programming_languages: [],
      front_end: [],
      back_end: [],
      databases: [],
      devops_cloud: []
    };
    
    if (sections.skills) {
      const skillText = sections.skills.toLowerCase();
      const allSkills = skillText.split(/[,;\n]/).map(s => s.trim()).filter(s => s.length > 0);
      
      const categories = {
        programming_languages: ['python', 'javascript', 'typescript', 'java', 'c#', 'sql', 'html', 'css'],
        front_end: ['react', 'angular', 'vue', 'bootstrap', 'tailwind', 'jquery'],
        back_end: ['node.js', 'express', '.net', 'django', 'flask', 'spring'],
        databases: ['mongodb', 'mysql', 'postgresql', 'firebase', 'sql server'],
        devops_cloud: ['git', 'docker', 'aws', 'kubernetes', 'ci/cd']
      };
      
      allSkills.forEach(skill => {
        for (const [category, keywords] of Object.entries(categories)) {
          if (keywords.some(keyword => skill.includes(keyword))) {
            (skillsObj as any)[category].push(skill);
            break;
          }
        }
      });
    }

    // Parse Certifications
    const certifications: any[] = [];
    if (sections.certifications) {
      const certEntries = sections.certifications.split('\n').filter(line => line.trim().length > 10);
      certEntries.forEach(cert => {
        const yearMatch = cert.match(/(\d{4})/);  
        const issuerMatch = cert.match(/(?:by|from|\-|\()\s*([^\n\(\)]+?)(?:\)|$)/i);
        certifications.push({
          title: cert.replace(/(\d{4})|(?:by|from|\-|\()\s*[^\n\(\)]+/gi, '').trim(),
          year: yearMatch ? yearMatch[1] : '2024',
          issuer: issuerMatch ? issuerMatch[1].trim() : 'Institution'
        });
      });
    }

    // Parse Achievements
    const achievements: string[] = [];
    if (sections.achievements) {
      const achievementLines = sections.achievements.split('\n').filter(line => line.trim().length > 10);
      achievements.push(...achievementLines.map(line => line.replace(/[•\-\*]\s*/, '').trim()));
    }

    const parsedData = {
      basic_info: {
        name,
        phone,
        email,
        links: {
          linkedin: linkedinUrl,
          github: githubUrl
        }
      },
      education,
      experience: experiences,
      projects,
      skills: skillsObj,
      certifications,
      achievements,
      // Legacy fields for compatibility
      about: `${name} - ${education.length > 0 ? education[0].degree : 'Professional'}`,
      department: education.length > 0 && education[0].degree.toLowerCase().includes('computer') ? 'Computer Science' : 'Engineering',
      github: githubUrl,
      linkedin: linkedinUrl
    };

    // Clean up uploaded file
    fs.unlinkSync(req.file.path);

    res.json(parsedData);
  } catch (error: any) {
    console.error('Resume parsing error:', error);
    res.status(500).json({ message: 'Error parsing resume' });
  }
});

// LinkedIn import endpoint
router.post('/import-linkedin', auth, async (req: any, res) => {
  try {
    const { linkedinUrl } = req.body;
    
    if (!linkedinUrl) {
      return res.status(400).json({ message: 'LinkedIn URL is required' });
    }

    // Extract username from LinkedIn URL
    const usernameMatch = linkedinUrl.match(/linkedin\.com\/in\/([^/]+)/);
    const username = usernameMatch ? usernameMatch[1] : 'professional';

    const linkedInData = {
      about: `Professional with experience in technology and innovation. Connect with me on LinkedIn: ${linkedinUrl}`,
      experiences: [{
        title: 'Professional',
        company: 'Technology Company',
        startDate: '2020-01-01',
        endDate: '',
        current: true,
        description: 'Experienced professional in the technology sector'
      }],
      education: [{
        degree: 'Bachelor\'s Degree',
        institution: 'University',
        startDate: '2016-09-01',
        endDate: '2020-05-31',
        current: false,
        description: 'Completed undergraduate studies'
      }],
      skills: ['Leadership', 'Communication', 'Problem Solving', 'Team Collaboration']
    };
    
    res.json(linkedInData);
  } catch (error: any) {
    console.error('LinkedIn import error:', error);
    res.status(500).json({ message: 'LinkedIn import completed with template data' });
  }
});

// GitHub import endpoint
router.post('/import-github', auth, async (req: any, res) => {
  try {
    const { githubUrl } = req.body;
    
    if (!githubUrl) {
      return res.status(400).json({ message: 'GitHub URL is required' });
    }

    const username = githubUrl.split('github.com/')[1]?.split('/')[0];
    if (!username) {
      return res.status(400).json({ message: 'Invalid GitHub URL' });
    }

    // Use GitHub API for public repositories
    const response = await fetch(`https://api.github.com/users/${username}/repos?sort=updated&per_page=5`);
    
    if (!response.ok) {
      throw new Error('GitHub API request failed');
    }

    const repos = await response.json();
    
    const projects = repos.map((repo: any) => ({
      title: repo.name,
      description: repo.description || 'GitHub repository',
      technologies: repo.language ? [repo.language] : ['JavaScript'],
      url: repo.html_url,
      startDate: repo.created_at.split('T')[0],
      endDate: repo.updated_at.split('T')[0]
    }));

    res.json({ projects });
  } catch (error: any) {
    console.error('GitHub import error:', error);
    res.status(500).json({ message: 'Error importing GitHub data. Please ensure the profile is public.' });
  }
});

// Update profile
router.put('/update', auth, async (req: any, res) => {
  try {
    if (!req.user?._id) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    // Find or create profile
    let profile = await UserProfile.findOne({ user: req.user._id });
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Validate and format skills
    const formattedSkills = Array.isArray(req.body.skills) 
      ? req.body.skills.map((skill: any) => {
          if (typeof skill === 'string') {
            return {
              name: skill,
              proficiency: 1,
              endorsements: []
            };
          }
          return skill;
        })
      : [];

    // Update user model fields
    const userUpdateData = {
      name: req.body.name,
      bio: req.body.bio,
      skills: formattedSkills,
      linkedin: req.body.linkedin,
      github: req.body.github,
      ...(req.body.resume && { resume: req.body.resume })
    };

    // Update user document
    await User.findByIdAndUpdate(req.user._id, userUpdateData, { new: true });

    // Update profile document
    const profileData = {
      department: req.body.department,
      yearOfGraduation: req.body.yearOfGraduation,
      experiences: Array.isArray(req.body.experiences) ? req.body.experiences : [],
      education: Array.isArray(req.body.education) ? req.body.education : [],
      projects: Array.isArray(req.body.projects) ? req.body.projects : [],
      posts: Array.isArray(req.body.posts) ? req.body.posts : []
    };

    if (!profile) {
      profile = new UserProfile({
        user: req.user._id,
        ...profileData
      });
    } else {
      Object.assign(profile, profileData);
    }

    await profile.save();
    
    // Add user to default group if graduation year and department are provided
    if (req.body.yearOfGraduation && req.body.department) {
      try {
        await User.findByIdAndUpdate(req.user._id, {
          graduationYear: req.body.yearOfGraduation,
          department: req.body.department
        });
        await DefaultGroupService.addUserToDefaultGroup(req.user._id);
      } catch (error) {
        console.error('Error adding to default group:', error);
      }
    }
    
    // Fetch updated profile with populated user data
    const updatedProfile = await UserProfile.findOne({ user: req.user._id })
      .populate('user', 'name email avatar role bio skills linkedin github resume department graduationYear');

    // Fetch user's dashboard posts for the response
    const dashboardPosts = await PostProfileSyncService.getUserDashboardPosts(req.user._id, 10);
    
    res.json({
      ...updatedProfile?.toObject(),
      dashboardPosts: dashboardPosts
    });
  } catch (error: any) {
    console.error('Profile update error:', error);
    res.status(500).json({ 
      message: 'Error updating profile',
      error: error.message 
    });
  }
});

// Legacy update route for backward compatibility
router.put('/', auth, async (req: any, res) => {
  try {
    if (!req.user?._id) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    // Find or create profile
    let profile = await UserProfile.findOne({ user: req.user._id });
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Validate and format skills
    const formattedSkills = Array.isArray(req.body.skills) 
      ? req.body.skills.map((skill: any) => {
          if (typeof skill === 'string') {
            return {
              name: skill,
              proficiency: 1,
              endorsements: []
            };
          }
          return skill;
        })
      : [];

    // Update user model fields
    const userUpdateData = {
      name: req.body.name,
      bio: req.body.bio,
      skills: formattedSkills,
      linkedin: req.body.linkedin,
      github: req.body.github,
      ...(req.body.resume && { resume: req.body.resume })
    };

    // Update user document
    await User.findByIdAndUpdate(req.user._id, userUpdateData, { new: true });

    // Update profile document
    const profileData = {
      department: req.body.department,
      yearOfGraduation: req.body.yearOfGraduation,
      experiences: Array.isArray(req.body.experiences) ? req.body.experiences.map((exp: any) => ({
        ...exp,
        description: Array.isArray(exp.description) ? exp.description.join('. ') : exp.description,
        startDate: exp.startDate || exp.start_date || '2024-01-01',
        endDate: exp.endDate || exp.end_date || '2024-12-31'
      })) : [],
      education: Array.isArray(req.body.education) ? req.body.education.map((edu: any) => ({
        ...edu,
        startDate: edu.startDate || edu.start_date || '2020-09-01',
        endDate: edu.endDate || edu.end_date || '2024-05-31'
      })) : [],
      projects: Array.isArray(req.body.projects) ? req.body.projects : [],
      posts: Array.isArray(req.body.posts) ? req.body.posts : []
    };

    if (!profile) {
      profile = new UserProfile({
        user: req.user._id,
        ...profileData
      });
    } else {
      Object.assign(profile, profileData);
    }

    await profile.save();
    
    // Add user to default group if graduation year and department are provided
    if (req.body.yearOfGraduation && req.body.department) {
      try {
        await User.findByIdAndUpdate(req.user._id, {
          graduationYear: parseInt(req.body.yearOfGraduation),
          department: req.body.department
        });
        await DefaultGroupService.addUserToDefaultGroup(req.user._id.toString());
      } catch (error) {
        console.error('Error adding to default group:', error);
      }
    }
    
    // Fetch updated profile with populated user data
    const updatedProfile = await UserProfile.findOne({ user: req.user._id })
      .populate('user', 'name email avatar role bio skills linkedin github resume department graduationYear');

    // Fetch user's dashboard posts for the response
    const dashboardPosts = await PostProfileSyncService.getUserDashboardPosts(req.user._id, 10);
    
    res.json({
      ...updatedProfile?.toObject(),
      dashboardPosts: dashboardPosts
    });
  } catch (error: any) {
    console.error('Profile update error:', error);
    res.status(500).json({ 
      message: 'Error updating profile',
      error: error.message 
    });
  }
});

export default router;
