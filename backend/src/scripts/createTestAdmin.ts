import mongoose from 'mongoose';
import User from '../models/User';

const createTestAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/campus-connect');
    
    await User.deleteMany({ email: { $in: ['test@admin.com', 'admin@test.com'] } });
    
    const admin = new User({
      email: 'test@admin.com',
      password: '123',
      name: 'Test Admin',
      role: 'admin',
      isEmailVerified: true,
      authProvider: 'local',
      skills: [],
      reputation: 0,
      badges: []
    });

    await admin.save();
    console.log('Test admin created:');
    console.log('Email: test@admin.com');
    console.log('Password: 123');
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
};

createTestAdmin();