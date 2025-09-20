import mongoose from 'mongoose';
import NetworkingGroup from '../models/NetworkingGroup';

const MONGODB_URI = 'mongodb://atharvakarval2022comp:NXMO8DFyV5LuCyTf@ac-vqntsmq-shard-00-00.r9nhw2d.mongodb.net:27017,ac-vqntsmq-shard-00-01.r9nhw2d.mongodb.net:27017,ac-vqntsmq-shard-00-02.r9nhw2d.mongodb.net:27017/?replicaSet=atlas-34lqwf-shard-0&ssl=true&authSource=admin&retryWrites=true&w=majority&appName=Cluster0';

async function aggressiveCleanup() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    // Delete ALL groups first
    await NetworkingGroup.deleteMany({});
    console.log('Deleted all existing groups');

    // Create only unique groups
    const uniqueGroups = [
      {
        name: 'Class of 2023 - Computer Science',
        type: 'graduation_year',
        description: 'Official group for Computer Science graduates of 2023. Connect with your batchmates and build lasting professional relationships.',
        criteria: { graduationYear: 2023, department: 'Computer Science' },
        isDefault: true,
        isActive: true,
        members: [],
        admins: [],
        memberDirectory: [],
        memberCount: 0
      },
      {
        name: 'Class of 2024 - Computer Science',
        type: 'graduation_year',
        description: 'Official group for Computer Science graduates of 2024. Connect with your batchmates and build lasting professional relationships.',
        criteria: { graduationYear: 2024, department: 'Computer Science' },
        isDefault: true,
        isActive: true,
        members: [],
        admins: [],
        memberDirectory: [],
        memberCount: 0
      },
      {
        name: 'Class of 2025 - Civil',
        type: 'graduation_year',
        description: 'Official group for Civil graduates of 2025. Connect with your batchmates and build lasting professional relationships.',
        criteria: { graduationYear: 2025, department: 'Civil' },
        isDefault: true,
        isActive: true,
        members: [],
        admins: [],
        memberDirectory: [],
        memberCount: 0
      },
      {
        name: 'AI Innovators Network',
        type: 'industry',
        description: 'Connect with AI professionals and enthusiasts',
        criteria: { industry: 'Artificial Intelligence' },
        isDefault: false,
        isActive: true,
        members: [],
        admins: [],
        memberDirectory: [],
        memberCount: 0
      },
      {
        name: 'Product Managers Hub',
        type: 'industry',
        description: 'Network of product managers sharing insights',
        criteria: { industry: 'Product Management' },
        isDefault: false,
        isActive: true,
        members: [],
        admins: [],
        memberDirectory: [],
        memberCount: 0
      },
      {
        name: 'Startup Founders Circle',
        type: 'interest',
        description: 'Alumni entrepreneurs and startup enthusiasts',
        criteria: { interests: ['entrepreneurship', 'startups'] },
        isDefault: false,
        isActive: true,
        members: [],
        admins: [],
        memberDirectory: [],
        memberCount: 0
      }
    ];

    for (const groupData of uniqueGroups) {
      const group = new NetworkingGroup(groupData);
      await group.save();
      console.log(`Created: ${group.name}`);
    }

    console.log('\nCleanup completed! All groups recreated without duplicates.');
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

aggressiveCleanup();