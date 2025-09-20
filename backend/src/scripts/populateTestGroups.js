const mongoose = require('mongoose');
const path = require('path');
require('ts-node/register');
const NetworkingGroup = require('../models/NetworkingGroup.ts').default;

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://atharvakarval2022comp:NXMO8DFyV5LuCyTf@ac-vqntsmq-shard-00-00.r9nhw2d.mongodb.net:27017,ac-vqntsmq-shard-00-01.r9nhw2d.mongodb.net:27017,ac-vqntsmq-shard-00-02.r9nhw2d.mongodb.net:27017/?replicaSet=atlas-34lqwf-shard-0&ssl=true&authSource=admin&retryWrites=true&w=majority&appName=Cluster0');

async function populateTestGroups() {
  try {
    // Check if the specific group exists
    const existingGroup = await NetworkingGroup.findById('68c7df92f709fd9beac51de2');
    
    if (!existingGroup) {
      console.log('Creating test group with ID: 68c7df92f709fd9beac51de2');
      
      const testGroup = new NetworkingGroup({
        _id: new mongoose.Types.ObjectId('68c7df92f709fd9beac51de2'),
        name: 'Software Engineers Alumni',
        type: 'industry',
        criteria: {
          industry: 'Technology'
        },
        description: 'A group for software engineering alumni to connect and share opportunities.',
        isActive: true,
        memberCount: 5,
        isDefault: false,
        members: [],
        admins: [],
        memberDirectory: [
          {
            user: new mongoose.Types.ObjectId(),
            name: 'John Doe',
            graduationYear: 2020,
            department: 'Computer Science',
            currentRole: 'Senior Software Engineer',
            currentCompany: 'Google',
            skills: ['JavaScript', 'React', 'Node.js', 'Python'],
            socialLinks: {
              linkedin: 'https://linkedin.com/in/johndoe',
              github: 'https://github.com/johndoe',
              portfolio: 'https://johndoe.dev'
            },
            joinedAt: new Date(),
            lastUpdated: new Date()
          },
          {
            user: new mongoose.Types.ObjectId(),
            name: 'Jane Smith',
            graduationYear: 2019,
            department: 'Computer Science',
            currentRole: 'Product Manager',
            currentCompany: 'Microsoft',
            skills: ['Product Management', 'Agile', 'Data Analysis'],
            socialLinks: {
              linkedin: 'https://linkedin.com/in/janesmith',
              portfolio: 'https://janesmith.com'
            },
            joinedAt: new Date(),
            lastUpdated: new Date()
          },
          {
            user: new mongoose.Types.ObjectId(),
            name: 'Mike Johnson',
            graduationYear: 2021,
            department: 'Computer Science',
            currentRole: 'Full Stack Developer',
            currentCompany: 'Startup Inc',
            skills: ['Vue.js', 'Django', 'PostgreSQL', 'AWS'],
            socialLinks: {
              linkedin: 'https://linkedin.com/in/mikejohnson',
              github: 'https://github.com/mikejohnson'
            },
            joinedAt: new Date(),
            lastUpdated: new Date()
          },
          {
            user: new mongoose.Types.ObjectId(),
            name: 'Sarah Wilson',
            graduationYear: 2018,
            department: 'Computer Science',
            currentRole: 'Tech Lead',
            currentCompany: 'Amazon',
            skills: ['Java', 'Spring Boot', 'Microservices', 'Kubernetes'],
            socialLinks: {
              linkedin: 'https://linkedin.com/in/sarahwilson',
              github: 'https://github.com/sarahwilson',
              twitter: 'https://twitter.com/sarahwilson'
            },
            joinedAt: new Date(),
            lastUpdated: new Date()
          },
          {
            user: new mongoose.Types.ObjectId(),
            name: 'David Brown',
            graduationYear: 2022,
            department: 'Computer Science',
            currentRole: 'Frontend Developer',
            currentCompany: 'Meta',
            skills: ['React', 'TypeScript', 'GraphQL', 'Next.js'],
            socialLinks: {
              linkedin: 'https://linkedin.com/in/davidbrown',
              github: 'https://github.com/davidbrown',
              portfolio: 'https://davidbrown.dev'
            },
            joinedAt: new Date(),
            lastUpdated: new Date()
          }
        ]
      });
      
      await testGroup.save();
      console.log('✅ Test group created successfully');
    } else {
      console.log('✅ Test group already exists');
    }
    
    // Create a few more test groups
    const additionalGroups = [
      {
        name: 'Data Science Alumni',
        type: 'industry',
        criteria: { industry: 'Data Science' },
        description: 'Connect with fellow data science graduates.',
        memberCount: 3,
        memberDirectory: [
          {
            user: new mongoose.Types.ObjectId(),
            name: 'Alice Chen',
            graduationYear: 2020,
            department: 'Data Science',
            currentRole: 'Data Scientist',
            currentCompany: 'Netflix',
            skills: ['Python', 'Machine Learning', 'TensorFlow', 'SQL'],
            socialLinks: {
              linkedin: 'https://linkedin.com/in/alicechen'
            },
            joinedAt: new Date(),
            lastUpdated: new Date()
          }
        ]
      },
      {
        name: 'Class of 2020',
        type: 'graduation_year',
        criteria: { graduationYear: 2020 },
        description: 'Alumni who graduated in 2020.',
        memberCount: 8,
        memberDirectory: []
      }
    ];
    
    for (const groupData of additionalGroups) {
      const existingGroup = await NetworkingGroup.findOne({ name: groupData.name });
      if (!existingGroup) {
        const group = new NetworkingGroup({
          ...groupData,
          isActive: true,
          isDefault: false,
          members: [],
          admins: []
        });
        await group.save();
        console.log(`✅ Created group: ${groupData.name}`);
      }
    }
    
    console.log('🎉 Test data population completed');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error populating test groups:', error);
    process.exit(1);
  }
}

populateTestGroups();