const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/campus-connect', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['student', 'alumni', 'faculty'], default: 'student' },
  profilePicture: String,
  graduationYear: Number,
  degree: String,
  department: String,
  currentCompany: String,
  currentPosition: String,
  industry: String,
  location: String,
  skills: [String],
  mentorshipAvailable: { type: Boolean, default: false },
  rating: { type: Number, default: 4.0 },
  bio: String,
  linkedinProfile: String,
  phone: String,
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);

const alumniData = [
  {
    name: "Sarah Chen",
    email: "sarah.chen@example.com",
    password: "password123",
    role: "alumni",
    profilePicture: "https://images.unsplash.com/photo-1494790108755-2616b612b786?w=150&h=150&fit=crop&crop=face",
    graduationYear: 2020,
    degree: "Computer Science",
    department: "Engineering",
    currentCompany: "Google",
    currentPosition: "Senior Software Engineer",
    industry: "Technology",
    location: "San Francisco, CA",
    skills: ["React", "Python", "Machine Learning", "JavaScript", "Node.js"],
    mentorshipAvailable: true,
    rating: 4.8,
    bio: "Passionate software engineer with 4+ years of experience in full-stack development.",
    linkedinProfile: "https://linkedin.com/in/sarahchen",
    phone: "+1-555-0101"
  },
  {
    name: "Michael Rodriguez",
    email: "michael.rodriguez@example.com",
    password: "password123",
    role: "alumni",
    profilePicture: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face",
    graduationYear: 2019,
    degree: "Business Administration",
    department: "Business",
    currentCompany: "Microsoft",
    currentPosition: "Product Manager",
    industry: "Technology",
    location: "Seattle, WA",
    skills: ["Product Strategy", "Data Analysis", "Leadership", "Agile", "SQL"],
    mentorshipAvailable: true,
    rating: 4.9,
    bio: "Product manager with expertise in driving product strategy and cross-functional collaboration.",
    linkedinProfile: "https://linkedin.com/in/michaelrodriguez",
    phone: "+1-555-0102"
  },
  {
    name: "Emily Johnson",
    email: "emily.johnson@example.com",
    password: "password123",
    role: "alumni",
    profilePicture: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop&crop=face",
    graduationYear: 2021,
    degree: "Marketing",
    department: "Business",
    currentCompany: "Apple",
    currentPosition: "Marketing Manager",
    industry: "Technology",
    location: "Cupertino, CA",
    skills: ["Digital Marketing", "Brand Strategy", "Content Creation", "Analytics", "SEO"],
    mentorshipAvailable: true,
    rating: 4.7,
    bio: "Creative marketing professional with a passion for brand storytelling and digital innovation.",
    linkedinProfile: "https://linkedin.com/in/emilyjohnson",
    phone: "+1-555-0103"
  },
  {
    name: "David Kim",
    email: "david.kim@example.com",
    password: "password123",
    role: "alumni",
    profilePicture: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face",
    graduationYear: 2018,
    degree: "Mechanical Engineering",
    department: "Engineering",
    currentCompany: "Tesla",
    currentPosition: "Senior Design Engineer",
    industry: "Automotive",
    location: "Austin, TX",
    skills: ["CAD Design", "Project Management", "Manufacturing", "Innovation", "Team Leadership"],
    mentorshipAvailable: true,
    rating: 4.6,
    bio: "Mechanical engineer passionate about sustainable technology and innovative design solutions.",
    linkedinProfile: "https://linkedin.com/in/davidkim",
    phone: "+1-555-0104"
  },
  {
    name: "Jessica Williams",
    email: "jessica.williams@example.com",
    password: "password123",
    role: "alumni",
    profilePicture: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&h=150&fit=crop&crop=face",
    graduationYear: 2022,
    degree: "Data Science",
    department: "Engineering",
    currentCompany: "Netflix",
    currentPosition: "Data Scientist",
    industry: "Entertainment",
    location: "Los Angeles, CA",
    skills: ["Python", "Machine Learning", "Statistics", "SQL", "Data Visualization"],
    mentorshipAvailable: true,
    rating: 4.8,
    bio: "Data scientist specializing in recommendation systems and predictive analytics.",
    linkedinProfile: "https://linkedin.com/in/jessicawilliams",
    phone: "+1-555-0105"
  },
  {
    name: "Robert Brown",
    email: "robert.brown@example.com",
    password: "password123",
    role: "alumni",
    profilePicture: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&h=150&fit=crop&crop=face",
    graduationYear: 2017,
    degree: "Finance",
    department: "Business",
    currentCompany: "Goldman Sachs",
    currentPosition: "Investment Analyst",
    industry: "Finance",
    location: "New York, NY",
    skills: ["Financial Analysis", "Investment Strategy", "Risk Management", "Excel", "Bloomberg"],
    mentorshipAvailable: false,
    rating: 4.5,
    bio: "Investment analyst with expertise in equity research and portfolio management.",
    linkedinProfile: "https://linkedin.com/in/robertbrown",
    phone: "+1-555-0106"
  },
  {
    name: "Amanda Davis",
    email: "amanda.davis@example.com",
    password: "password123",
    role: "alumni",
    profilePicture: "https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=150&h=150&fit=crop&crop=face",
    graduationYear: 2020,
    degree: "Biomedical Engineering",
    department: "Engineering",
    currentCompany: "Johnson & Johnson",
    currentPosition: "Biomedical Engineer",
    industry: "Healthcare",
    location: "New Brunswick, NJ",
    skills: ["Medical Devices", "Research", "FDA Regulations", "MATLAB", "Clinical Trials"],
    mentorshipAvailable: true,
    rating: 4.7,
    bio: "Biomedical engineer focused on developing innovative medical devices and technologies.",
    linkedinProfile: "https://linkedin.com/in/amandadavis",
    phone: "+1-555-0107"
  },
  {
    name: "James Wilson",
    email: "james.wilson@example.com",
    password: "password123",
    role: "alumni",
    profilePicture: "https://images.unsplash.com/photo-1519244703995-f4e0f30006d5?w=150&h=150&fit=crop&crop=face",
    graduationYear: 2019,
    degree: "Computer Science",
    department: "Engineering",
    currentCompany: "Amazon",
    currentPosition: "Software Development Engineer",
    industry: "Technology",
    location: "Seattle, WA",
    skills: ["Java", "AWS", "Distributed Systems", "Microservices", "Docker"],
    mentorshipAvailable: true,
    rating: 4.6,
    bio: "Software engineer with expertise in cloud computing and scalable system design.",
    linkedinProfile: "https://linkedin.com/in/jameswilson",
    phone: "+1-555-0108"
  }
];

async function seedAlumni() {
  try {
    // Clear existing alumni
    await User.deleteMany({ role: 'alumni' });
    console.log('Cleared existing alumni data');

    // Hash passwords and insert new alumni
    for (const alumnus of alumniData) {
      const hashedPassword = await bcrypt.hash(alumnus.password, 10);
      alumnus.password = hashedPassword;
    }

    await User.insertMany(alumniData);
    console.log(`Successfully seeded ${alumniData.length} alumni users`);

    // Display summary
    const totalAlumni = await User.countDocuments({ role: 'alumni' });
    const mentorsAvailable = await User.countDocuments({ role: 'alumni', mentorshipAvailable: true });
    
    console.log(`\nSummary:`);
    console.log(`Total Alumni: ${totalAlumni}`);
    console.log(`Available Mentors: ${mentorsAvailable}`);
    
    mongoose.connection.close();
  } catch (error) {
    console.error('Error seeding alumni data:', error);
    mongoose.connection.close();
  }
}

seedAlumni();