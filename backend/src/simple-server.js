const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Serve static files
app.use('/uploads', express.static('uploads'));
app.use('/api/uploads', express.static('uploads'));

// MongoDB Connection
mongoose.connect('mongodb://atharvakarval2022comp:NXMO8DFyV5LuCyTf@ac-vqntsmq-shard-00-00.r9nhw2d.mongodb.net:27017,ac-vqntsmq-shard-00-01.r9nhw2d.mongodb.net:27017,ac-vqntsmq-shard-00-02.r9nhw2d.mongodb.net:27017/?replicaSet=atlas-34lqwf-shard-0&ssl=true&authSource=admin&retryWrites=true&w=majority&appName=Cluster0')
  .then(() => console.log('✅ MongoDB Connected'))
  .catch(err => console.error('❌ MongoDB Error:', err));

// User Schema
const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  name: { type: String, required: true },
  role: { type: String, default: 'alumni' }
});

userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

const User = mongoose.model('User', userSchema);

// Event Schema
const eventSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  date: { type: Date, required: true },
  location: { type: String, required: true },
  organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  attendees: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  maxAttendees: { type: Number, default: 100 },
  category: { type: String, enum: ['networking', 'workshop', 'seminar', 'social'], default: 'networking' },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

const Event = mongoose.model('Event', eventSchema);

// Post Schema
const postSchema = new mongoose.Schema({
  content: { type: String, required: true },
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  image: String,
  likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  comments: [{
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    content: String,
    createdAt: { type: Date, default: Date.now }
  }],
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

const Post = mongoose.model('Post', postSchema);

// Routes
app.get('/api/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date() });
});

app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, name, role } = req.body;
    
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const user = new User({ email, password, name, role: role || 'alumni' });
    await user.save();

    const token = jwt.sign({ userId: user._id }, 'campus_connect_secret', { expiresIn: '7d' });

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: { id: user._id, email: user.email, name: user.name, role: user.role }
    });
  } catch (error) {
    res.status(500).json({ message: 'Registration failed', error: error.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    console.log('Login attempt:', email);

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign({ userId: user._id }, 'campus_connect_secret', { expiresIn: '7d' });

    res.json({
      message: 'Login successful',
      token,
      user: { id: user._id, email: user.email, name: user.name, role: user.role }
    });
  } catch (error) {
    res.status(500).json({ message: 'Login failed', error: error.message });
  }
});

app.get('/api/auth/profile', async (req, res) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ message: 'No token provided' });
    }

    const decoded = jwt.verify(token, 'campus_connect_secret');
    const user = await User.findById(decoded.userId);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ user: { id: user._id, email: user.email, name: user.name, role: user.role } });
  } catch (error) {
    res.status(401).json({ message: 'Invalid token' });
  }
});

// Events Routes - using proper Event model
app.get('/api/events', async (req, res) => {
  try {
    console.log('🔍 Fetching events from Event collection...');
    
    // Get all events from events collection
    const eventsCollection = mongoose.connection.db.collection('events');
    const events = await eventsCollection.find({}).sort({ date: 1 }).toArray();
    
    const formattedEvents = events.map(event => ({
      _id: event._id,
      title: event.title,
      description: event.description,
      date: event.date,
      location: event.location,
      category: event.type || event.eventType || 'hackathon',
      maxAttendees: event.capacity || 100,
      attendees: event.registrations || [],
      organizer: {
        _id: event.organizer,
        name: 'Event Organizer',
        email: 'organizer@example.com'
      },
      isActive: event.status === 'upcoming'
    }));
    
    console.log(`📊 Found ${formattedEvents.length} events`);
    res.json(formattedEvents);
    
  } catch (error) {
    console.error('❌ Events fetch error:', error);
    res.status(500).json({ message: 'Failed to fetch events', error: error.message });
  }
});

app.post('/api/events', async (req, res) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ message: 'No token provided' });
    }

    const decoded = jwt.verify(token, 'campus_connect_secret');
    const { title, description, date, location, category, maxAttendees } = req.body;

    const event = new Event({
      title,
      description,
      date: new Date(date),
      location,
      category,
      maxAttendees,
      organizer: decoded.userId
    });

    await event.save();
    await event.populate('organizer', 'name email');

    res.status(201).json({ message: 'Event created successfully', event });
  } catch (error) {
    res.status(500).json({ message: 'Failed to create event', error: error.message });
  }
});

// Add logging middleware for all requests
app.use('/api/events', (req, res, next) => {
  console.log(`${req.method} ${req.path} - Event API called`);
  next();
});

app.post('/api/events/:id/register', async (req, res) => {
  try {
    console.log('Registration request for event:', req.params.id);
    
    const token = req.header('Authorization')?.replace('Bearer ', '');
    if (!token) {
      console.log('No token provided');
      return res.status(401).json({ message: 'No token provided' });
    }

    const decoded = jwt.verify(token, 'campus_connect_secret');
    console.log('Decoded user ID:', decoded.userId);
    
    const user = await User.findById(decoded.userId);
    if (!user) {
      console.log('User not found:', decoded.userId);
      return res.status(401).json({ message: 'User not found' });
    }
    
    console.log('User found:', user.name, user.email);

    // Find event in events collection
    const eventsCollection = mongoose.connection.db.collection('events');
    const event = await eventsCollection.findOne({ _id: new mongoose.Types.ObjectId(req.params.id) });
    
    if (!event) {
      console.log('Event not found:', req.params.id);
      return res.status(404).json({ message: 'Event not found' });
    }
    
    console.log('Event found:', event.title);

    const registrations = event.registrations || [];
    const capacity = event.capacity || 100;
    
    console.log('Current registrations:', registrations.length, 'Capacity:', capacity);

    // Check if already registered
    const alreadyRegistered = registrations.some(reg => {
      const isLeader = reg.leader?.toString() === decoded.userId;
      const inEmails = reg.memberEmails?.includes(user.email);
      console.log('Checking registration - Leader match:', isLeader, 'Email match:', inEmails);
      return isLeader || inEmails;
    });

    if (alreadyRegistered) {
      console.log('User already registered');
      return res.status(400).json({ message: 'Already registered for this event' });
    }

    if (registrations.length >= capacity) {
      console.log('Event is full');
      return res.status(400).json({ message: 'Event is full' });
    }

    // Add registration
    const newRegistration = {
      teamName: user.name + "'s Team",
      leader: new mongoose.Types.ObjectId(decoded.userId),
      memberData: [{
        name: user.name,
        email: user.email,
        phone: ''
      }],
      memberEmails: [user.email],
      registeredAt: new Date()
    };
    
    console.log('Adding new registration:', newRegistration);

    const updateResult = await eventsCollection.updateOne(
      { _id: event._id },
      { $push: { registrations: newRegistration } }
    );
    
    console.log('Update result:', updateResult);

    console.log(`User ${user.name} registered for event: ${event.title}`);
    res.json({ 
      message: 'Successfully registered for event',
      event: {
        id: event._id,
        title: event.title,
        attendeeCount: registrations.length + 1
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Registration failed', error: error.message });
  }
});

// Get alumni events (from existing system)
app.get('/api/alumni/events', async (req, res) => {
  try {
    console.log('🔍 Fetching alumni events...');
    
    // Try AlumniEvent collection first
    const collections = await mongoose.connection.db.listCollections().toArray();
    const hasAlumniEvents = collections.some(col => col.name === 'alumnievents');
    
    if (hasAlumniEvents) {
      const alumniEvents = await mongoose.connection.db.collection('alumnievents')
        .find({})
        .sort({ date: 1 })
        .toArray();
      
      const formattedEvents = alumniEvents.map(event => ({
        _id: event._id,
        title: event.title || event.eventName || 'Alumni Event',
        description: event.description || 'No description available',
        date: event.date || event.eventDate || new Date(),
        location: event.location || event.venue || 'TBD',
        eventType: event.eventType || event.type || 'networking',
        maxAttendees: event.maxAttendees || event.capacity || 100,
        attendeeCount: event.registeredAttendees?.length || 0,
        organizer: event.organizer || { name: 'Alumni Office' }
      }));
      
      console.log(`Found ${formattedEvents.length} alumni events`);
      res.json({ events: formattedEvents });
    } else {
      // Fallback to regular events
      const events = await Event.find({ category: 'networking' })
        .populate('organizer', 'name email')
        .sort({ date: 1 });
      
      res.json({ events });
    }
    
  } catch (error) {
    console.error('Alumni events fetch error:', error);
    res.status(500).json({ message: 'Failed to fetch alumni events', error: error.message, events: [] });
  }
});

// Register for alumni event
app.post('/api/alumni/events/:id/register', async (req, res) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ message: 'No token provided' });
    }

    const decoded = jwt.verify(token, 'campus_connect_secret');
    const { name, mobile } = req.body;

    // Try to register in AlumniEvent collection
    const collections = await mongoose.connection.db.listCollections().toArray();
    const hasAlumniEvents = collections.some(col => col.name === 'alumnievents');
    
    if (hasAlumniEvents) {
      const result = await mongoose.connection.db.collection('alumnievents')
        .updateOne(
          { _id: new mongoose.Types.ObjectId(req.params.id) },
          { 
            $addToSet: { 
              registeredAttendees: {
                userId: decoded.userId,
                name: name,
                mobile: mobile,
                registeredAt: new Date()
              }
            }
          }
        );
      
      if (result.matchedCount === 0) {
        return res.status(404).json({ message: 'Event not found' });
      }
      
      console.log(`User ${name} registered for alumni event`);
      res.json({ message: 'Successfully registered for alumni event' });
    } else {
      // Fallback to regular event registration
      const event = await Event.findById(req.params.id);
      if (!event) {
        return res.status(404).json({ message: 'Event not found' });
      }
      
      if (!event.attendees.includes(decoded.userId)) {
        event.attendees.push(decoded.userId);
        await event.save();
      }
      
      res.json({ message: 'Successfully registered for event' });
    }
    
  } catch (error) {
    console.error('Alumni event registration error:', error);
    res.status(500).json({ message: 'Registration failed', error: error.message });
  }
});

// Posts Routes
app.get('/api/posts/feed', async (req, res) => {
  try {
    console.log('🔍 Searching for posts in database...');
    
    // Get all collections
    const allCollections = await mongoose.connection.db.listCollections().toArray();
    let allPosts = [];
    
    // Search in all collections for post-like documents
    for (const col of allCollections) {
      try {
        const collection = mongoose.connection.db.collection(col.name);
        const docs = await collection.find({}).limit(3).toArray();
        
        if (docs.length > 0) {
          const firstDoc = docs[0];
          const hasPostFields = firstDoc.content || firstDoc.text || 
                               firstDoc.message || firstDoc.description ||
                               firstDoc.author || firstDoc.user;
          
          if (hasPostFields) {
            console.log(`📝 Found potential posts in: ${col.name}`);
            const allDocs = await collection.find({}).toArray();
            
            const posts = allDocs.map(post => ({
              _id: post._id,
              content: post.content || post.text || post.message || post.description || 'No content',
              author: {
                _id: post.author?._id || post.author || post.user || '000000000000000000000000',
                name: post.author?.name || post.authorName || post.userName || 'Anonymous User',
                email: post.author?.email || post.authorEmail || 'user@example.com'
              },
              image: post.image || post.imageUrl || post.photo,
              likes: post.likes || [],
              comments: post.comments || [],
              createdAt: post.createdAt || post.date || new Date(),
              isActive: post.isActive !== false
            }));
            
            allPosts = [...allPosts, ...posts];
            console.log(`Added ${posts.length} posts from ${col.name}`);
          }
        }
      } catch (err) {
        // Skip collections we can't read
      }
    }
    
    // Remove duplicates and sort by date
    const uniquePosts = allPosts.filter((post, index, self) => 
      index === self.findIndex(p => p._id.toString() === post._id.toString())
    ).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    console.log(`📊 Total posts found: ${uniquePosts.length}`);
    res.json(uniquePosts);
    
  } catch (error) {
    console.error('❌ Posts fetch error:', error);
    res.status(500).json({ message: 'Failed to fetch posts', error: error.message });
  }
});

app.post('/api/posts/:id/like', async (req, res) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ message: 'No token provided' });
    }

    const decoded = jwt.verify(token, 'campus_connect_secret');
    const user = await User.findById(decoded.userId);
    
    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }

    // Try to find post in any collection
    const allCollections = await mongoose.connection.db.listCollections().toArray();
    let postFound = false;
    
    for (const col of allCollections) {
      try {
        const collection = mongoose.connection.db.collection(col.name);
        const post = await collection.findOne({ _id: new mongoose.Types.ObjectId(req.params.id) });
        
        if (post) {
          const likes = post.likes || [];
          const userLiked = likes.includes(decoded.userId);
          
          if (userLiked) {
            // Unlike
            await collection.updateOne(
              { _id: post._id },
              { $pull: { likes: decoded.userId } }
            );
          } else {
            // Like
            await collection.updateOne(
              { _id: post._id },
              { $addToSet: { likes: decoded.userId } }
            );
          }
          
          postFound = true;
          console.log(`User ${user.name} ${userLiked ? 'unliked' : 'liked'} post`);
          res.json({ message: userLiked ? 'Post unliked' : 'Post liked' });
          break;
        }
      } catch (err) {
        // Continue searching
      }
    }
    
    if (!postFound) {
      return res.status(404).json({ message: 'Post not found' });
    }
    
  } catch (error) {
    console.error('Like error:', error);
    res.status(500).json({ message: 'Failed to like post', error: error.message });
  }
});

// Images endpoint
app.get('/api/images/:filename', (req, res) => {
  const filename = req.params.filename;
  const imagePath = `uploads/images/${filename}`;
  
  console.log('Serving image:', imagePath);
  res.sendFile(imagePath, { root: '.' }, (err) => {
    if (err) {
      console.log('Image not found:', filename);
      res.status(404).json({ message: 'Image not found' });
    }
  });
});

// Seed some sample events
app.post('/api/events/seed', async (req, res) => {
  try {
    // Get first user as organizer or create a dummy one
    let organizer = await User.findOne();
    if (!organizer) {
      organizer = new User({
        email: 'organizer@example.com',
        password: 'password123',
        name: 'Event Organizer',
        role: 'admin'
      });
      await organizer.save();
    }

    // Clear existing events first
    await Event.deleteMany({});

    const sampleEvents = [
      {
        title: 'Alumni Networking Night',
        description: 'Connect with fellow alumni over drinks and networking',
        date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
        location: 'Campus Alumni Center',
        category: 'networking',
        maxAttendees: 50,
        organizer: organizer._id,
        attendees: [],
        isActive: true
      },
      {
        title: 'Tech Workshop: AI & Machine Learning',
        description: 'Learn about the latest trends in AI and ML',
        date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 14 days from now
        location: 'Engineering Building Room 101',
        category: 'workshop',
        maxAttendees: 30,
        organizer: organizer._id,
        attendees: [],
        isActive: true
      },
      {
        title: 'Career Fair 2024',
        description: 'Meet top employers and explore career opportunities',
        date: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000), // 21 days from now
        location: 'Main Auditorium',
        category: 'networking',
        maxAttendees: 200,
        organizer: organizer._id,
        attendees: [],
        isActive: true
      }
    ];

    await Event.insertMany(sampleEvents);
    console.log('Sample events created successfully');
    res.json({ message: 'Sample events created successfully', count: sampleEvents.length });
  } catch (error) {
    console.error('Seed events error:', error);
    res.status(500).json({ message: 'Failed to seed events', error: error.message });
  }
});

const PORT = 5002;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Simple server running on port ${PORT}`);
  console.log(`📡 Health check: http://localhost:${PORT}/api/health`);
  console.log(`📱 iOS Simulator: http://172.20.10.7:${PORT}/api/health`);
});