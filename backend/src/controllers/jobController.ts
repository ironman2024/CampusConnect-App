import { Request, Response } from 'express';
import JobOpportunity from '../models/JobOpportunity';
import IndustryGroup from '../models/IndustryGroup';

export const createJob = async (req: Request, res: Response) => {
  try {
    const job = new JobOpportunity({
      ...req.body,
      postedBy: (req as any).user?.id
    });
    await job.save();
    res.status(201).json(job);
  } catch (error) {
    res.status(500).json({ message: 'Error creating job', error });
  }
};

export const getJobs = async (req: Request, res: Response) => {
  try {
    const { industry, type, location } = req.query;
    const filter: any = { isActive: true, expiresAt: { $gt: new Date() } };
    
    if (industry) filter.industry = industry;
    if (type) filter.type = type;
    if (location) filter.location = new RegExp(location as string, 'i');

    const jobs = await JobOpportunity.find(filter)
      .populate('postedBy', 'userId')
      .sort({ createdAt: -1 });
    
    res.json(jobs);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching jobs', error });
  }
};

export const createIndustryGroup = async (req: Request, res: Response) => {
  try {
    const group = new IndustryGroup({
      ...req.body,
      moderators: [(req as any).user?.id]
    });
    await group.save();
    res.status(201).json(group);
  } catch (error) {
    res.status(500).json({ message: 'Error creating group', error });
  }
};

export const getIndustryGroups = async (req: Request, res: Response) => {
  try {
    const groups = await IndustryGroup.find({ isActive: true })
      .populate('moderators', 'userId')
      .sort({ createdAt: -1 });
    res.json(groups);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching groups', error });
  }
};

export const joinIndustryGroup = async (req: Request, res: Response) => {
  try {
    const { groupId } = req.params;
    await IndustryGroup.findByIdAndUpdate(
      groupId,
      { $addToSet: { members: (req as any).user?.id } }
    );
    res.json({ message: 'Joined group successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error joining group', error });
  }
};