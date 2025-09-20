import mongoose from 'mongoose';
import User from '../models/User';

const createWorkingAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/campus-connect');
    
    // Delete existing admin
    await User.deleteOne({ email: 'admin@campusconnect.com' });
    
    // Create admin user - let the model handle password hashing
    const adminUser = new User({
      email: 'admin@campusconnect.com',
      password: 'admin123',
      name: 'System Administrator', 
      role: 'admin',
      isEmailVerified: true,
      authProvider: 'local'
    });

    // Save will trigger the pre-save hook to hash password
    await adminUser.save();
    
    // Test login
    const testUser = await User.findOne({ email: 'admin@campusconnect.com' });
    if (testUser) {
      const isValid = await testUser.comparePassword('admin123');
      console.log('Login test result:', isValid);
    }
    
    console.log('Working admin user created!');
    console.log('Email: admin@campusconnect.com');
    console.log('Password: admin123');
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
};

createWorkingAdmin();