import mongoose from 'mongoose';
import User from '../models/User';

const createSimpleAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/campus-connect');
    
    // Delete any existing admin users
    await User.deleteMany({ role: 'admin' });
    
    // Create simple admin
    const admin = new User({
      email: 'admin@test.com',
      password: '123456',
      name: 'Admin User',
      role: 'admin',
      isEmailVerified: true,
      authProvider: 'local'
    });

    await admin.save();
    
    // Verify it works
    const testUser = await User.findOne({ email: 'admin@test.com' });
    const passwordTest = await testUser?.comparePassword('123456');
    
    console.log('Admin created successfully!');
    console.log('Email: admin@test.com');
    console.log('Password: 123456');
    console.log('Password test:', passwordTest);
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
};

createSimpleAdmin();