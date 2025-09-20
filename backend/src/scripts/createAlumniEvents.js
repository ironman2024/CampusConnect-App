const mongoose = require('mongoose');
const path = require('path');

// Define schemas directly
const alumniEventSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  eventType: { 
    type: String, 
    enum: ['networking', 'workshop', 'reunion', 'career', 'social'],
    required: true 
  },
  date: { type: Date, required: true },
  location: { type: String, required: true },
  isVirtual: { type: Boolean, default: false },
  maxAttendees: { type: Number },
  registeredAttendees: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  registrations: [{
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true },
    mobile: { type: String, required: true },
    registrationDate: { type: Date, default: Date.now }
  }],
  organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['student', 'alumni', 'faculty', 'admin'], required: true },
  graduationYear: { type: Number },
  degree: { type: String }
}, { timestamps: true });

const AlumniEvent = mongoose.model('AlumniEvent', alumniEventSchema);
const User = mongoose.model('User', userSchema);

async function createAlumniEvents() {
  try {
    // Connect to MongoDB
    await mongoose.connect('mongodb://localhost:27017/campus-connect');
    
    // Check if events already exist
    const existingEvents = await AlumniEvent.find({});
    if (existingEvents.length > 0) {
      console.log('Alumni events already exist');
      process.exit(0);
    }
    
    // Find an organizer (alumni or faculty)
    let organizer = await User.findOne({ role: { $in: ['alumni', 'faculty'] } });
    
    // If no organizer exists, create one
    if (!organizer) {
      organizer = new User({
        name: 'Event Organizer',
        email: 'organizer@example.com',
        password: 'password123',
        role: 'alumni',
        graduationYear: 2020,
        degree: 'Computer Science'
      });
      await organizer.save();
    }
    
    // Create sample events
    const events = [
      {
        title: 'Alumni Networking Night',
        description: 'Connect with fellow alumni in your area',
        eventType: 'networking',
        date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        location: 'Campus Center',
        isVirtual: false,
        organizer: organizer._id,
        registeredAttendees: [],
        registrations: []
      },
      {
        title: 'Career Development Workshop',
        description: 'Learn about career advancement strategies',
        eventType: 'workshop',
        date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        location: 'Virtual',
        isVirtual: true,
        organizer: organizer._id,
        registeredAttendees: [],
        registrations: []
      }
    ];
    
    const createdEvents = await AlumniEvent.insertMany(events);
    console.log('Created alumni events:', createdEvents.map(e => ({ id: e._id, title: e.title })));
    
    process.exit(0);
  } catch (error) {
    console.error('Error creating alumni events:', error);
    process.exit(1);
  }
}

createAlumniEvents();