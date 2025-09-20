import mongoose from 'mongoose';
import User from '../models/User';

const resetAdminUser = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/campus-connect');
    
    // Delete existing admin
    await User.deleteOne({ email: 'admin@campusconnect.com' });
    
    // Create new admin
    const adminUser = new User({
      email: 'admin@campusconnect.com',
      password: 'admin123',
      name: 'System Administrator',
      role: 'admin',
      isEmailVerified: true,
      authProvider: 'local'
    });

    await adminUser.save();
    console.log('Admin user reset successfully!');
    console.log('Email: admin@campusconnect.com');
    console.log('Password: admin123');
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
};

resetAdminUser();