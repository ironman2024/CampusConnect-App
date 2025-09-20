import mongoose from 'mongoose';
import NetworkingGroup from '../models/NetworkingGroup';
import User from '../models/User';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://atharvakarval2022comp:NXMO8DFyV5LuCyTf@ac-vqntsmq-shard-00-00.r9nhw2d.mongodb.net:27017,ac-vqntsmq-shard-00-01.r9nhw2d.mongodb.net:27017,ac-vqntsmq-shard-00-02.r9nhw2d.mongodb.net:27017/?replicaSet=atlas-34lqwf-shard-0&ssl=true&authSource=admin&retryWrites=true&w=majority&appName=Cluster0';

async function seedGroups() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing groups
    await NetworkingGroup.deleteMany({});
    console.log('Cleared existing groups');

    // Get some users to add as members
    const users = await User.find({}).limit(10);
    console.log(`Found ${users.length} users`);

    const groups = [
      {
        name: 'Class of 2024 - Computer Science',
        type: 'graduation_year',
        description: 'Official group for Computer Science graduates of 2024',
        criteria: { graduationYear: 2024, department: 'Computer Science' },
        members: users.slice(0, 3).map(u => u._id),
        admins: users.slice(0, 1).map(u => u._id),
        isActive: true,
        memberCount: 3,
        isDefault: true
      },
      {
        name: 'AI Innovators Network',
        type: 'industry',
        description: 'Connect with AI professionals and enthusiasts',
        criteria: { industry: 'Artificial Intelligence' },
        members: users.slice(0, 4).map(u => u._id),
        admins: users.slice(0, 1).map(u => u._id),
        isActive: true,
        memberCount: 4
      },
      {
        name: 'Product Managers Hub',
        type: 'industry',
        description: 'Network of product managers sharing insights',
        criteria: { industry: 'Product Management' },
        members: users.slice(1, 4).map(u => u._id),
        admins: users.slice(1, 2).map(u => u._id),
        isActive: true,
        memberCount: 3
      },
      {
        name: 'Startup Founders Circle',
        type: 'interest',
        description: 'Alumni entrepreneurs and startup enthusiasts',
        criteria: { interests: ['entrepreneurship', 'startups'] },
        members: users.slice(2, 5).map(u => u._id),
        admins: users.slice(2, 3).map(u => u._id),
        isActive: true,
        memberCount: 3
      }
    ];

    // Create groups with member directories
    for (const groupData of groups) {
      const memberDirectory = [];
      
      for (const memberId of groupData.members) {
        const user = users.find(u => u._id.equals(memberId));
        if (user) {
          memberDirectory.push({
            user: user._id,
            name: user.name || 'Alumni Member',
            graduationYear: user.graduationYear || 2024,
            department: user.department || 'Computer Science',
            currentRole: user.currentPosition || 'Software Engineer',
            currentCompany: user.currentCompany || 'Tech Company',
            skills: user.skills || ['JavaScript', 'React', 'Node.js'],
            socialLinks: {
              linkedin: user.linkedin || '',
              github: user.github || '',
              twitter: user.twitter || '',
              portfolio: user.portfolioUrl || '',
              whatsapp: user.whatsappNumber || ''
            },
            joinedAt: new Date(),
            lastUpdated: new Date()
          });
        }
      }

      const group = new NetworkingGroup({
        ...groupData,
        memberDirectory
      });

      await group.save();
      console.log(`Created group: ${group.name} with ${memberDirectory.length} members`);
    }

    console.log('Groups seeded successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding groups:', error);
    process.exit(1);
  }
}

seedGroups();