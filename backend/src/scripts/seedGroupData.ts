import mongoose from 'mongoose';
import User from '../models/User';
import NetworkingGroup from '../models/NetworkingGroup';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://atharvakarval2022comp:NXMO8DFyV5LuCyTf@ac-vqntsmq-shard-00-00.r9nhw2d.mongodb.net:27017,ac-vqntsmq-shard-00-01.r9nhw2d.mongodb.net:27017,ac-vqntsmq-shard-00-02.r9nhw2d.mongodb.net:27017/?replicaSet=atlas-34lqwf-shard-0&ssl=true&authSource=admin&retryWrites=true&w=majority&appName=Cluster0';

async function seedGroupData() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    // Create sample users if they don't exist
    const sampleUsers = [
      {
        email: 'john.doe@example.com',
        password: 'password123',
        name: 'John Doe',
        role: 'alumni',
        graduationYear: 2020,
        department: 'Computer Science',
        currentPosition: 'Senior Software Engineer',
        currentCompany: 'Google',
        skills: [
          { name: 'JavaScript', proficiency: 5 },
          { name: 'React', proficiency: 4 },
          { name: 'Node.js', proficiency: 4 },
          { name: 'Python', proficiency: 3 }
        ],
        linkedin: 'https://linkedin.com/in/johndoe',
        github: 'https://github.com/johndoe',
        portfolioUrl: 'https://johndoe.dev',
        isEmailVerified: true,
        socialMediaVisibility: {
          linkedin: true,
          github: true,
          twitter: false,
          portfolio: true,
          whatsapp: false,
          additionalLinks: true
        }
      },
      {
        email: 'jane.smith@example.com',
        password: 'password123',
        name: 'Jane Smith',
        role: 'alumni',
        graduationYear: 2019,
        department: 'Computer Science',
        currentPosition: 'Product Manager',
        currentCompany: 'Microsoft',
        skills: [
          { name: 'Product Management', proficiency: 5 },
          { name: 'Agile', proficiency: 4 },
          { name: 'Data Analysis', proficiency: 4 }
        ],
        linkedin: 'https://linkedin.com/in/janesmith',
        portfolioUrl: 'https://janesmith.com',
        isEmailVerified: true,
        socialMediaVisibility: {
          linkedin: true,
          github: false,
          twitter: false,
          portfolio: true,
          whatsapp: false,
          additionalLinks: true
        }
      },
      {
        email: 'mike.johnson@example.com',
        password: 'password123',
        name: 'Mike Johnson',
        role: 'alumni',
        graduationYear: 2021,
        department: 'Computer Science',
        currentPosition: 'Full Stack Developer',
        currentCompany: 'Startup Inc',
        skills: [
          { name: 'Vue.js', proficiency: 4 },
          { name: 'Django', proficiency: 4 },
          { name: 'PostgreSQL', proficiency: 3 },
          { name: 'AWS', proficiency: 3 }
        ],
        linkedin: 'https://linkedin.com/in/mikejohnson',
        github: 'https://github.com/mikejohnson',
        isEmailVerified: true,
        socialMediaVisibility: {
          linkedin: true,
          github: true,
          twitter: false,
          portfolio: false,
          whatsapp: false,
          additionalLinks: true
        }
      },
      {
        email: 'sarah.wilson@example.com',
        password: 'password123',
        name: 'Sarah Wilson',
        role: 'alumni',
        graduationYear: 2018,
        department: 'Computer Science',
        currentPosition: 'Tech Lead',
        currentCompany: 'Amazon',
        skills: [
          { name: 'Java', proficiency: 5 },
          { name: 'Spring Boot', proficiency: 4 },
          { name: 'Microservices', proficiency: 4 },
          { name: 'Kubernetes', proficiency: 3 }
        ],
        linkedin: 'https://linkedin.com/in/sarahwilson',
        github: 'https://github.com/sarahwilson',
        twitter: 'https://twitter.com/sarahwilson',
        isEmailVerified: true,
        socialMediaVisibility: {
          linkedin: true,
          github: true,
          twitter: true,
          portfolio: false,
          whatsapp: false,
          additionalLinks: true
        }
      },
      {
        email: 'david.brown@example.com',
        password: 'password123',
        name: 'David Brown',
        role: 'alumni',
        graduationYear: 2022,
        department: 'Computer Science',
        currentPosition: 'Frontend Developer',
        currentCompany: 'Meta',
        skills: [
          { name: 'React', proficiency: 5 },
          { name: 'TypeScript', proficiency: 4 },
          { name: 'GraphQL', proficiency: 3 },
          { name: 'Next.js', proficiency: 4 }
        ],
        linkedin: 'https://linkedin.com/in/davidbrown',
        github: 'https://github.com/davidbrown',
        portfolioUrl: 'https://davidbrown.dev',
        isEmailVerified: true,
        socialMediaVisibility: {
          linkedin: true,
          github: true,
          twitter: false,
          portfolio: true,
          whatsapp: false,
          additionalLinks: true
        }
      }
    ];

    const createdUsers = [];
    for (const userData of sampleUsers) {
      let user = await User.findOne({ email: userData.email });
      if (!user) {
        user = new User(userData);
        await user.save();
        console.log(`Created user: ${user.name}`);
      }
      createdUsers.push(user);
    }

    // Create networking groups
    const groupsData = [
      {
        name: 'Computer Science - Class of 2020',
        description: 'Alumni from Computer Science who graduated in 2020',
        type: 'default_class',
        criteria: {
          graduationYear: 2020,
          department: 'Computer Science'
        },
        isDefault: true
      },
      {
        name: 'Computer Science - Class of 2019',
        description: 'Alumni from Computer Science who graduated in 2019',
        type: 'default_class',
        criteria: {
          graduationYear: 2019,
          department: 'Computer Science'
        },
        isDefault: true
      },
      {
        name: 'Software Engineers Alumni',
        description: 'A group for software engineering alumni to connect and share opportunities.',
        type: 'industry',
        criteria: {
          industry: 'Technology'
        },
        isDefault: false
      },
      {
        name: 'AI & Machine Learning Enthusiasts',
        description: 'Connect with alumni working in AI and ML fields.',
        type: 'interest',
        criteria: {},
        isDefault: false
      }
    ];

    for (const groupData of groupsData) {
      let group = await NetworkingGroup.findOne({ name: groupData.name });
      if (!group) {
        // Find users that match this group's criteria
        const matchingUsers = createdUsers.filter(user => {
          if (groupData.criteria.graduationYear && user.graduationYear !== groupData.criteria.graduationYear) {
            return false;
          }
          if (groupData.criteria.department && user.department !== groupData.criteria.department) {
            return false;
          }
          return true;
        });

        const memberDirectory = matchingUsers.map(user => ({
          user: user._id,
          name: user.name,
          graduationYear: user.graduationYear || new Date().getFullYear(),
          department: user.department || 'Not specified',
          currentRole: user.currentPosition || 'Alumni',
          currentCompany: user.currentCompany || 'Not specified',
          skills: user.skills?.map(skill => skill.name) || [],
          socialLinks: {
            linkedin: user.socialMediaVisibility?.linkedin ? user.linkedin : undefined,
            github: user.socialMediaVisibility?.github ? user.github : undefined,
            twitter: user.socialMediaVisibility?.twitter ? user.twitter : undefined,
            portfolio: user.socialMediaVisibility?.portfolio ? user.portfolioUrl : undefined
          },
          joinedAt: new Date(),
          lastUpdated: new Date()
        }));

        group = new NetworkingGroup({
          ...groupData,
          members: matchingUsers.map(user => user._id),
          admins: matchingUsers.length > 0 ? [matchingUsers[0]._id] : [],
          memberCount: matchingUsers.length,
          memberDirectory,
          isActive: true
        });

        await group.save();
        console.log(`Created group: ${group.name} with ${group.memberCount} members`);
      }
    }

    console.log('Data seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding data:', error);
    process.exit(1);
  }
}

seedGroupData();