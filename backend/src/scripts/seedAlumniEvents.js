const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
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
  organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

const AlumniEvent = mongoose.model('AlumniEvent', eventSchema);

const eventsData = [
  {
    title: 'Alumni Networking Night',
    description: 'Connect with fellow alumni in your area. Great opportunity to expand your professional network.',
    eventType: 'networking',
    date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    location: 'Campus Center, Main Hall',
    isVirtual: false,
    maxAttendees: 50,
    registeredAttendees: [],
    organizer: new mongoose.Types.ObjectId()
  },
  {
    title: 'Career Development Workshop',
    description: 'Learn about career advancement strategies, resume building, and interview skills.',
    eventType: 'workshop',
    date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    location: 'Virtual - Zoom Meeting',
    isVirtual: true,
    maxAttendees: 100,
    registeredAttendees: [],
    organizer: new mongoose.Types.ObjectId()
  },
  {
    title: 'Tech Industry Meetup',
    description: 'Alumni working in tech companies share their experiences and insights.',
    eventType: 'career',
    date: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000),
    location: 'Innovation Hub, Building A',
    isVirtual: false,
    maxAttendees: 30,
    registeredAttendees: [],
    organizer: new mongoose.Types.ObjectId()
  }
];

async function seedAlumniEvents() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/mentor-match');
    console.log('Connected to MongoDB');
    
    const existingEvents = await AlumniEvent.countDocuments();
    if (existingEvents > 0) {
      console.log(`Found ${existingEvents} existing events. Skipping seed.`);
      process.exit(0);
    }
    
    const createdEvents = await AlumniEvent.insertMany(eventsData);
    console.log(`Created ${createdEvents.length} alumni events`);
    
    console.log('Alumni events seeded successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding alumni events:', error);
    process.exit(1);
  }
}

seedAlumniEvents();