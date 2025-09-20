import express from 'express';
import mongoose from 'mongoose';
import User from '../models/User';
import NetworkingGroup from '../models/NetworkingGroup';
import auth from '../middleware/auth';

const router = express.Router();

// Get all networking groups
router.get('/groups/all', auth, async (req: any, res) => {
  try {
    const userId = req.user.id;
    
    // Get all groups
    const allGroups = await NetworkingGroup.find({})
      .select('name description memberCount type isDefault criteria members');
    
    // Add membership status for each group
    const groupsWithStatus = allGroups.map(group => ({
      ...group.toObject(),
      isJoined: group.members ? group.members.includes(userId) : false,
      coverImage: `https://picsum.photos/400/200?random=${group._id}`,
      activityStatus: 'Active today',
      tags: [`#${group.type}`, '#networking']
    }));
    
    res.json(groupsWithStatus);
  } catch (error) {
    console.error('Error fetching all groups:', error);
    res.status(500).json({ message: 'Error fetching all groups', error: (error as Error).message });
  }
});

// Get group directory with members (temporarily without auth for testing)
router.get('/groups/:groupId/directory', async (req: any, res) => {
  try {
    const { groupId } = req.params;
    console.log('=== GROUP DIRECTORY REQUEST ===');
    console.log('Group ID:', groupId);
    console.log('User ID:', req.user?.id || 'No auth');
    
    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(groupId)) {
      console.log('Invalid ObjectId format');
      return res.status(400).json({ message: 'Invalid group ID format' });
    }
    
    // Find the group first
    const group = await NetworkingGroup.findById(groupId);
    console.log('Group found:', !!group);
    
    if (!group) {
      console.log('Group not found in database');
      return res.status(404).json({ message: 'Group not found' });
    }
    
    console.log('Group name:', group.name);
    console.log('Group members count:', group.members.length);
    console.log('Group member IDs:', group.members);
    
    // Get all members
    const memberDirectory = [];
    
    for (const memberId of group.members) {
      console.log('Fetching member:', memberId);
      const member = await User.findById(memberId);
      
      if (member) {
        console.log('Member found:', member.name);
        memberDirectory.push({
          _id: member._id,
          name: member.name,
          graduationYear: member.graduationYear || new Date().getFullYear(),
          department: member.department || 'Not specified',
          currentRole: member.currentPosition || 'Alumni',
          currentCompany: member.currentCompany || 'Not specified',
          skills: member.skills?.map((skill: any) => skill.name || skill) || [],
          socialLinks: {
            linkedin: member.socialMediaVisibility?.linkedin ? member.linkedin : undefined,
            github: member.socialMediaVisibility?.github ? member.github : undefined,
            twitter: member.socialMediaVisibility?.twitter ? member.twitter : undefined,
            portfolio: member.socialMediaVisibility?.portfolio ? member.portfolioUrl : undefined,
            whatsapp: member.socialMediaVisibility?.whatsapp ? member.whatsappNumber : undefined
          }
        });
      } else {
        console.log('Member not found:', memberId);
      }
    }
    
    console.log(`Final member directory count: ${memberDirectory.length}`);
    
    const response = {
      _id: group._id,
      name: group.name,
      description: group.description,
      memberCount: memberDirectory.length,
      memberDirectory: memberDirectory
    };
    
    console.log('Sending response:', JSON.stringify(response, null, 2));
    res.json(response);
  } catch (error) {
    console.error('Error fetching group directory:', error);
    res.status(500).json({ message: 'Error fetching group directory', error: (error as Error).message });
  }
});

// Join a group
router.post('/groups/:groupId/join', auth, async (req: any, res) => {
  try {
    const { groupId } = req.params;
    const userId = req.user.id;
    
    if (!mongoose.Types.ObjectId.isValid(groupId)) {
      return res.status(400).json({ message: 'Invalid group ID format' });
    }
    
    const group = await NetworkingGroup.findById(groupId);
    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }
    
    if (group.members.includes(userId)) {
      return res.status(400).json({ message: 'Already a member of this group' });
    }
    
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Add user to group
    group.members.push(userId);
    group.memberCount = group.members.length;
    
    await group.save();
    
    res.json({ 
      message: 'Successfully joined group',
      memberCount: group.memberCount
    });
  } catch (error) {
    console.error('Error joining group:', error);
    res.status(500).json({ message: 'Error joining group', error: (error as Error).message });
  }
});

// Create a new group
router.post('/groups', auth, async (req: any, res) => {
  try {
    const { name, description, type, criteria } = req.body;
    const userId = req.user.id;
    
    const newGroup = new NetworkingGroup({
      name,
      description,
      type,
      criteria: criteria || {},
      members: [userId],
      admins: [userId],
      memberCount: 1,
      isActive: true,
      isDefault: false
    });
    
    await newGroup.save();
    
    res.json({
      _id: newGroup._id,
      name: newGroup.name,
      description: newGroup.description,
      type: newGroup.type,
      memberCount: newGroup.memberCount,
      isJoined: true
    });
  } catch (error) {
    console.error('Error creating group:', error);
    res.status(500).json({ message: 'Error creating group', error: (error as Error).message });
  }
});

// Get suggested groups
router.get('/groups/suggested', auth, async (req: any, res) => {
  try {
    const userId = req.user.id;
    
    // Get groups user is not a member of
    const suggestedGroups = await NetworkingGroup.find({
      members: { $ne: userId },
      isActive: true
    }).select('name type memberCount description').limit(5);
    
    res.json(suggestedGroups);
  } catch (error) {
    console.error('Error fetching suggested groups:', error);
    res.status(500).json({ message: 'Error fetching suggested groups', error: (error as Error).message });
  }
});

// Get user's groups
router.get('/groups', auth, async (req: any, res) => {
  try {
    const userId = req.user.id;
    
    const userGroups = await NetworkingGroup.find({
      members: userId
    }).select('name description memberCount type');
    
    res.json(userGroups);
  } catch (error) {
    console.error('Error fetching user groups:', error);
    res.status(500).json({ message: 'Error fetching user groups', error: (error as Error).message });
  }
});

// Auto-join default group
router.post('/auto-join-default', auth, async (req: any, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId);
    
    if (!user || !user.graduationYear || !user.department) {
      return res.json({ message: 'No default group created - missing graduation year or department' });
    }
    
    const defaultGroupName = `${user.department} - Class of ${user.graduationYear}`;
    
    let defaultGroup = await NetworkingGroup.findOne({
      name: defaultGroupName,
      type: 'default_class'
    });
    
    if (!defaultGroup) {
      defaultGroup = new NetworkingGroup({
        name: defaultGroupName,
        description: `Alumni from ${user.department} who graduated in ${user.graduationYear}`,
        type: 'default_class',
        criteria: {
          graduationYear: user.graduationYear,
          department: user.department
        },
        members: [userId],
        admins: [userId],
        memberCount: 1,
        isDefault: true,
        isActive: true
      });
      
      await defaultGroup.save();
    } else if (!defaultGroup.members.includes(userId)) {
      defaultGroup.members.push(userId);
      defaultGroup.memberCount = defaultGroup.members.length;
      await defaultGroup.save();
    }
    
    res.json({ 
      message: 'Added to default group', 
      group: { name: defaultGroup.name, id: defaultGroup._id } 
    });
  } catch (error) {
    console.error('Error adding to default group:', error);
    res.status(500).json({ message: 'Error adding to default group', error: (error as Error).message });
  }
});

// Get member profile
router.get('/members/:memberId', auth, async (req: any, res) => {
  try {
    const { memberId } = req.params;
    
    const member = await User.findById(memberId)
      .select('name graduationYear department currentPosition currentCompany skills linkedin github twitter portfolioUrl whatsappNumber socialMediaVisibility');
    
    if (!member) {
      return res.status(404).json({ message: 'Member not found' });
    }
    
    const memberProfile = {
      _id: member._id,
      name: member.name,
      graduationYear: member.graduationYear,
      department: member.department,
      currentRole: member.currentPosition,
      currentCompany: member.currentCompany,
      skills: member.skills?.map((skill: any) => skill.name || skill) || [],
      socialLinks: {
        linkedin: member.socialMediaVisibility?.linkedin ? member.linkedin : undefined,
        github: member.socialMediaVisibility?.github ? member.github : undefined,
        twitter: member.socialMediaVisibility?.twitter ? member.twitter : undefined,
        portfolio: member.socialMediaVisibility?.portfolio ? member.portfolioUrl : undefined,
        whatsapp: member.socialMediaVisibility?.whatsapp ? member.whatsappNumber : undefined
      }
    };
    
    res.json(memberProfile);
  } catch (error) {
    console.error('Error fetching member profile:', error);
    res.status(500).json({ message: 'Error fetching member profile', error: (error as Error).message });
  }
});

// Send message to member
router.post('/members/:recipientId/message', auth, async (req: any, res) => {
  try {
    const { recipientId } = req.params;
    const { message } = req.body;
    const senderId = req.user.id;
    
    // In a real implementation, you would save this to a Message model
    console.log(`Message from ${senderId} to ${recipientId}: ${message}`);
    
    res.json({ 
      message: 'Message sent successfully',
      recipientId,
      senderId
    });
  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({ message: 'Error sending message', error: (error as Error).message });
  }
});

// Test endpoint without auth
router.get('/test/groups/:groupId/directory', async (req: any, res) => {
  try {
    const { groupId } = req.params;
    console.log('=== TEST GROUP DIRECTORY REQUEST ===');
    console.log('Group ID:', groupId);
    
    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(groupId)) {
      console.log('Invalid ObjectId format');
      return res.status(400).json({ message: 'Invalid group ID format' });
    }
    
    // Find the group first
    const group = await NetworkingGroup.findById(groupId);
    console.log('Group found:', !!group);
    
    if (!group) {
      console.log('Group not found in database');
      return res.status(404).json({ message: 'Group not found' });
    }
    
    console.log('Group name:', group.name);
    console.log('Group members count:', group.members.length);
    console.log('Group member IDs:', group.members);
    
    // Get all members
    const memberDirectory = [];
    
    for (const memberId of group.members) {
      console.log('Fetching member:', memberId);
      const member = await User.findById(memberId);
      
      if (member) {
        console.log('Member found:', member.name);
        memberDirectory.push({
          _id: member._id,
          name: member.name,
          graduationYear: member.graduationYear || new Date().getFullYear(),
          department: member.department || 'Not specified',
          currentRole: member.currentPosition || 'Alumni',
          currentCompany: member.currentCompany || 'Not specified',
          skills: member.skills?.map((skill: any) => skill.name || skill) || [],
          socialLinks: {
            linkedin: member.socialMediaVisibility?.linkedin ? member.linkedin : undefined,
            github: member.socialMediaVisibility?.github ? member.github : undefined,
            twitter: member.socialMediaVisibility?.twitter ? member.twitter : undefined,
            portfolio: member.socialMediaVisibility?.portfolio ? member.portfolioUrl : undefined,
            whatsapp: member.socialMediaVisibility?.whatsapp ? member.whatsappNumber : undefined
          }
        });
      } else {
        console.log('Member not found:', memberId);
      }
    }
    
    console.log(`Final member directory count: ${memberDirectory.length}`);
    
    const response = {
      _id: group._id,
      name: group.name,
      description: group.description,
      memberCount: memberDirectory.length,
      memberDirectory: memberDirectory
    };
    
    console.log('Sending response:', JSON.stringify(response, null, 2));
    res.json(response);
  } catch (error) {
    console.error('Error fetching group directory:', error);
    res.status(500).json({ message: 'Error fetching group directory', error: (error as Error).message });
  }
});

export default router;