import { Request, Response } from 'express';
import Institution from '../models/Institution';
import AcademicRecord from '../models/AcademicRecord';
import User from '../models/User';
import csv from 'csv-parser';
import fs from 'fs';

export const createInstitution = async (req: Request, res: Response) => {
  try {
    const institution = new Institution(req.body);
    await institution.save();
    res.status(201).json(institution);
  } catch (error) {
    res.status(500).json({ message: 'Error creating institution', error });
  }
};

export const updateBranding = async (req: Request, res: Response) => {
  try {
    const { institutionId } = req.params;
    const { logo, primaryColor, secondaryColor } = req.body;
    
    const institution = await Institution.findByIdAndUpdate(
      institutionId,
      { logo, primaryColor, secondaryColor },
      { new: true }
    );
    
    res.json(institution);
  } catch (error) {
    res.status(500).json({ message: 'Error updating branding', error });
  }
};

export const addAcademicRecord = async (req: Request, res: Response) => {
  try {
    const record = new AcademicRecord({
      ...req.body,
      userId: (req as any).user?.id
    });
    await record.save();
    res.status(201).json(record);
  } catch (error) {
    res.status(500).json({ message: 'Error adding academic record', error });
  }
};

export const getTranscript = async (req: Request, res: Response) => {
  try {
    const record = await AcademicRecord.findOne({ userId: (req as any).user?.id })
      .populate('institutionId', 'name logo');
    res.json(record);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching transcript', error });
  }
};

export const migrateData = async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const results: any[] = [];
    const errors: any[] = [];

    fs.createReadStream(req.file.path)
      .pipe(csv())
      .on('data', (data) => results.push(data))
      .on('end', async () => {
        for (const row of results) {
          try {
            // Create user if not exists
            let user = await User.findOne({ email: row.email });
            if (!user) {
              user = new User({
                email: row.email,
                name: row.name,
                role: row.role || 'student',
                institutionId: row.institutionId
              });
              await user.save();
            }

            // Create academic record
            if (row.studentId) {
              const record = new AcademicRecord({
                userId: user._id,
                institutionId: row.institutionId,
                studentId: row.studentId,
                overallGPA: parseFloat(row.gpa) || 0,
                graduationDate: row.graduationDate ? new Date(row.graduationDate) : undefined
              });
              await record.save();
            }
          } catch (error) {
            errors.push({ row, error: (error as any).message });
          }
        }

        fs.unlinkSync(req.file!.path);
        res.json({
          message: 'Data migration completed',
          migrated: results.length - errors.length,
          errors: errors.length
        });
      });
  } catch (error) {
    res.status(500).json({ message: 'Error migrating data', error });
  }
};

export const getInstitutionStats = async (req: Request, res: Response) => {
  try {
    const { institutionId } = req.params;
    
    const totalUsers = await User.countDocuments({ institutionId });
    const totalRecords = await AcademicRecord.countDocuments({ institutionId });
    const avgGPA = await AcademicRecord.aggregate([
      { $match: { institutionId: institutionId } },
      { $group: { _id: null, avgGPA: { $avg: '$overallGPA' } } }
    ]);

    res.json({
      totalUsers,
      totalRecords,
      avgGPA: avgGPA[0]?.avgGPA || 0
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching stats', error });
  }
};