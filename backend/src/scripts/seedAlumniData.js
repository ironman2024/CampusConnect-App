const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const alumniData = [
  {
    name: 'Sarah Chen',
    email: 'sarah.chen@example.com',
    role: 'alumni',
    graduationYear: 2020,
    degree: 'Computer Science',
    department: 'Engineering',
    currentCompany: 'Google',
    currentPosition: 'Senior Software Engineer',
    industry: 'Technology',
    location: 'San Francisco, CA',
    mentorshipAvailable: true,
    rating: 4.8,
    skills: [
      { name: 'React', proficiency: 5 },
      { name: 'Python', proficiency: 4 },
      { name: 'Machine Learning', proficiency: 4 }
    ],
    bio: 'Passionate about building scalable web applications and mentoring junior developers.',
    profilePicture: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=150&h=150&fit=crop&crop=face'
  },
  {
    name: 'Michael Rodriguez',
    email: 'michael.rodriguez@example.com',
    role: 'alumni',
    graduationYear: 2019,
    degree: 'Business Administration',
    department: 'Business',
    currentCompany: 'Microsoft',
    currentPosition: 'Product Manager',
    industry: 'Technology',
    location: 'Seattle, WA',
    mentorshipAvailable: true,
    rating: 4.9,
    skills: [
      { name: 'Product Strategy', proficiency: 5 },
      { name: 'Data Analysis', proficiency: 4 },
      { name: 'Leadership', proficiency: 5 }
    ],
    bio: 'Product leader with experience in enterprise software and cloud platforms.',
    profilePicture: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face'
  },
  {
    name: 'Emily Johnson',
    email: 'emily.johnson@example.com',
    role: 'alumni',
    graduationYear: 2021,
    degree: 'Mechanical Engineering',
    department: 'Engineering',
    currentCompany: 'Tesla',
    currentPosition: 'Design Engineer',
    industry: 'Automotive',
    location: 'Austin, TX',
    mentorshipAvailable: true,
    rating: 4.7,
    skills: [
      { name: 'CAD Design', proficiency: 5 },
      { name: 'Manufacturing', proficiency: 4 },
      { name: 'Innovation', proficiency: 4 }
    ],
    bio: 'Mechanical engineer focused on sustainable transportation and clean energy solutions.',
    profilePicture: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop&crop=face'
  },
  {
    name: 'David Kim',
    email: 'david.kim@example.com',
    role: 'alumni',
    graduationYear: 2018,
    degree: 'Computer Science',
    department: 'Engineering',
    currentCompany: 'Apple',
    currentPosition: 'iOS Developer',
    industry: 'Technology',
    location: 'Cupertino, CA',
    mentorshipAvailable: true,
    rating: 4.6,
    skills: [
      { name: 'Swift', proficiency: 5 },
      { name: 'iOS Development', proficiency: 5 },
      { name: 'UI/UX Design', proficiency: 3 }
    ],
    bio: 'Mobile app developer with a passion for creating intuitive user experiences.',
    profilePicture: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face'
  },
  {
    name: 'Jessica Martinez',
    email: 'jessica.martinez@example.com',
    role: 'alumni',
    graduationYear: 2020,
    degree: 'Data Science',
    department: 'Engineering',
    currentCompany: 'Amazon',
    currentPosition: 'Data Scientist',
    industry: 'Technology',
    location: 'Seattle, WA',
    mentorshipAvailable: false,
    rating: 4.5,
    skills: [
      { name: 'Python', proficiency: 5 },
      { name: 'Machine Learning', proficiency: 5 },
      { name: 'Statistics', proficiency: 4 }
    ],
    bio: 'Data scientist specializing in recommendation systems and predictive analytics.',
    profilePicture: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&h=150&fit=crop&crop=face'
  },
  {
    name: 'Robert Thompson',
    email: 'robert.thompson@example.com',
    role: 'alumni',
    graduationYear: 2017,
    degree: 'Finance',
    department: 'Business',
    currentCompany: 'Goldman Sachs',
    currentPosition: 'Investment Analyst',
    industry: 'Finance',
    location: 'New York, NY',
    mentorshipAvailable: true,
    rating: 4.4,
    skills: [
      { name: 'Financial Analysis', proficiency: 5 },
      { name: 'Risk Management', proficiency: 4 },
      { name: 'Excel', proficiency: 5 }
    ],
    bio: 'Investment professional with expertise in equity research and portfolio management.',
    profilePicture: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150&h=150&fit=crop&crop=face'
  }
];

// User schema definition
const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  password: String,
  role: { type: String, required: true, enum: ['student', 'alumni', 'faculty', 'club'] },
  name: { type: String, required: true },
  graduationYear: Number,
  degree: String,
  department: String,
  currentCompany: String,
  currentPosition: String,
  industry: String,
  location: String,
  profilePicture: String,
  mentorshipAvailable: Boolean,
  rating: { type: Number, default: 0 },
  skills: [{
    name: String,
    proficiency: { type: Number, min: 1, max: 5 }
  }],
  bio: String,
  authProvider: { type: String, default: 'local' },
  isEmailVerified: { type: Boolean, default: true }
}, { timestamps: true });

const User = mongoose.model('User', userSchema);

async function seedAlumniData() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/mentor-match');
    console.log('Connected to MongoDB');
    
    // Check if alumni already exist
    const existingAlumni = await User.countDocuments({ role: 'alumni' });
    if (existingAlumni > 0) {
      console.log(`Found ${existingAlumni} existing alumni. Skipping seed.`);
      process.exit(0);
    }
    
    const createdAlumni = await User.insertMany(alumniData);
    console.log(`Created ${createdAlumni.length} alumni records`);
    
    console.log('Alumni data seeded successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding alumni data:', error);
    process.exit(1);
  }
}

// Run the seeding function
seedAlumniData();