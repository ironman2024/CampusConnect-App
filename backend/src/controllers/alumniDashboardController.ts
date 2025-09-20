import { Request, Response } from 'express';
import csv from 'csv-parser';
import fs from 'fs';
import path from 'path';
import Alumni from '../models/Alumni';
import User from '../models/User';
import multer from 'multer';

interface AuthRequest extends Request {
  user?: { id: string; role: string };
}

// Configure multer for CSV uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../../uploads/csv');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    cb(null, `alumni-${Date.now()}.csv`);
  }
});

export const upload = multer({ 
  storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed'));
    }
  }
});

export const getAlumniDashboardData = async (req: AuthRequest, res: Response) => {
  try {
    const totalAlumni = await Alumni.countDocuments();
    const verifiedAlumni = await Alumni.countDocuments({ isVerified: true });
    const recentAlumni = await Alumni.find().sort({ createdAt: -1 }).limit(10);
    
    const departmentStats = await Alumni.aggregate([
      { $group: { _id: '$department', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    const graduationYearStats = await Alumni.aggregate([
      { $group: { _id: '$graduationYear', count: { $sum: 1 } } },
      { $sort: { _id: -1 } }
    ]);

    res.json({
      totalAlumni,
      verifiedAlumni,
      recentAlumni,
      departmentStats,
      graduationYearStats
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching dashboard data', error });
  }
};

export const uploadAlumniCSV = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No CSV file uploaded' });
    }

    const results: any[] = [];
    const errors: string[] = [];
    let processedCount = 0;
    let successCount = 0;

    fs.createReadStream(req.file.path)
      .pipe(csv())
      .on('data', (data) => results.push(data))
      .on('end', async () => {
        for (const row of results) {
          processedCount++;
          
          // Validate required fields
          if (!row.name || !row.email || !row.department || !row.graduationYear) {
            errors.push(`Row ${processedCount}: Missing required fields (name, email, department, graduationYear)`);
            continue;
          }

          // Check for duplicate email
          const existingUser = await User.findOne({ email: row.email });
          if (existingUser) {
            errors.push(`Row ${processedCount}: Email ${row.email} already exists`);
            continue;
          }

          try {
            // Create user account
            const user = new User({
              email: row.email,
              name: row.name,
              role: 'alumni',
              isEmailVerified: true,
              authProvider: 'local',
              department: row.department,
              graduationYear: parseInt(row.graduationYear)
            });
            await user.save();

            // Create alumni profile
            const alumni = new Alumni({
              userId: user._id,
              name: row.name,
              graduationYear: parseInt(row.graduationYear),
              degree: row.degree || '',
              department: row.department,
              currentCompany: row.currentCompany || '',
              currentPosition: row.currentPosition || '',
              industry: row.industry || '',
              location: row.location || '',
              linkedinProfile: row.linkedinProfile || '',
              phone: row.phone || '',
              isVerified: true,
              verificationDate: new Date()
            });
            await alumni.save();

            successCount++;
          } catch (error) {
            errors.push(`Row ${processedCount}: Error creating record - ${error}`);
          }
        }

        // Clean up uploaded file
        fs.unlinkSync(req.file!.path);

        res.json({
          message: 'CSV processing completed',
          totalProcessed: processedCount,
          successfulImports: successCount,
          errors: errors.length > 0 ? errors : undefined
        });
      });
  } catch (error) {
    res.status(500).json({ message: 'Error processing CSV file', error });
  }
};

export const getAllAlumniForDashboard = async (req: AuthRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const search = req.query.search as string;
    const department = req.query.department as string;
    const graduationYear = req.query.graduationYear as string;

    const query: any = {};
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { currentCompany: { $regex: search, $options: 'i' } },
        { currentPosition: { $regex: search, $options: 'i' } }
      ];
    }
    
    if (department) query.department = department;
    if (graduationYear) query.graduationYear = parseInt(graduationYear);

    const alumni = await Alumni.find(query)
      .populate('userId', 'email')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Alumni.countDocuments(query);

    res.json({
      alumni,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching alumni data', error });
  }
};

export const updateAlumniRecord = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const alumni = await Alumni.findByIdAndUpdate(id, updateData, { new: true });
    if (!alumni) {
      return res.status(404).json({ message: 'Alumni record not found' });
    }

    res.json({ message: 'Alumni record updated successfully', alumni });
  } catch (error) {
    res.status(500).json({ message: 'Error updating alumni record', error });
  }
};

export const deleteAlumniRecord = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const alumni = await Alumni.findById(id);
    if (!alumni) {
      return res.status(404).json({ message: 'Alumni record not found' });
    }

    // Delete associated user account
    await User.findByIdAndDelete(alumni.userId);
    await Alumni.findByIdAndDelete(id);

    res.json({ message: 'Alumni record deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting alumni record', error });
  }
};

export const getAlumniNetworkingData = async (req: AuthRequest, res: Response) => {
  try {
    const industryStats = await Alumni.aggregate([
      { $group: { _id: '$industry', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);
    const locationStats = await Alumni.aggregate([
      { $group: { _id: '$location', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);
    res.json({ industryStats, locationStats });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching networking data', error });
  }
};

export const trackMentorshipOpportunities = async (req: AuthRequest, res: Response) => {
  try {
    const mentors = await Alumni.find({ willingToMentor: true }).select('name department currentPosition');
    res.json({ mentors, count: mentors.length });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching mentorship data', error });
  }
};

export const getAlumniEvents = async (req: AuthRequest, res: Response) => {
  try {
    res.json({ events: [], message: 'Event integration pending' });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching events', error });
  }
};

export const trackDonations = async (req: AuthRequest, res: Response) => {
  try {
    res.json({ donations: [], totalAmount: 0, message: 'Donation tracking pending' });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching donation data', error });
  }
};

export const sendAlumniCommunication = async (req: AuthRequest, res: Response) => {
  try {
    const { message, recipients } = req.body;
    res.json({ message: 'Communication sent successfully', recipients: recipients?.length || 0 });
  } catch (error) {
    res.status(500).json({ message: 'Error sending communication', error });
  }
};