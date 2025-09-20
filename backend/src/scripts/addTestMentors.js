const mongoose = require('mongoose');
const path = require('path');
require('ts-node/register');
const User = require('../models/User.ts').default;

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/campus-connect', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

const testMentors = [
  {
    name: 'Dr. Sarah Johnson',
    email: 'sarah.johnson@university.edu',
    role: 'faculty',
    department: 'Computer Science',
    bio: 'Professor of Computer Science with 15+ years of experience in AI and Machine Learning.',
    areasOfExpertise: [
      { name: 'Machine Learning', level: 'expert', yearsOfExperience: 12 },
      { name: 'Data Science', level: 'expert', yearsOfExperience: 10 },
      { name: 'Python', level: 'expert', yearsOfExperience: 15 }
    ],
    skills: [
      { name: 'Python', proficiency: 5 },
      { name: 'TensorFlow', proficiency: 5 },
      { name: 'Research', proficiency: 5 }
    ],
    mentorRating: 4.8,
    totalRatings: 25,
    mentorshipAvailability: true,
    isEmailVerified: true,
    authProvider: 'local'
  },
  {
    name: 'John Smith',
    email: 'john.smith@techcorp.com',
    role: 'alumni',
    department: 'Software Engineering',
    yearOfGraduation: 2018,
    bio: 'Senior Software Engineer at Google with expertise in full-stack development.',
    areasOfExpertise: [
      { name: 'Web Development', level: 'expert', yearsOfExperience: 6 },
      { name: 'React', level: 'expert', yearsOfExperience: 5 },
      { name: 'Node.js', level: 'advanced', yearsOfExperience: 6 }
    ],
    skills: [
      { name: 'JavaScript', proficiency: 5 },
      { name: 'React', proficiency: 5 },
      { name: 'Node.js', proficiency: 4 }
    ],
    mentorRating: 4.6,
    totalRatings: 18,
    mentorshipAvailability: true,
    isEmailVerified: true,
    authProvider: 'local'
  }
];

async function addTestMentors() {
  try {
    for (const mentorData of testMentors) {
      const existingMentor = await User.findOne({ email: mentorData.email });
      if (!existingMentor) {
        const mentor = new User(mentorData);
        await mentor.save();
        console.log(`Added mentor: ${mentorData.name}`);
      } else {
        console.log(`Mentor already exists: ${mentorData.name}`);
      }
    }
    
    console.log('Test mentors added successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error adding test mentors:', error);
    process.exit(1);
  }
}

addTestMentors();