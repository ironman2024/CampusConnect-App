import mongoose from 'mongoose';
import User from '../models/User';
import bcrypt from 'bcryptjs';

const createAdminUser = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/campus-connect');
    
    // Check if admin already exists
    const existingAdmin = await User.findOne({ email: 'admin@campusconnect.com' });
    if (existingAdmin) {
      console.log('Admin user already exists');
      process.exit(0);
    }

    // Create admin user
    const adminUser = new User({
      email: 'admin@campusconnect.com',
      password: 'Admin123!',
      name: 'System Administrator',
      role: 'admin',
      isEmailVerified: true,
      authProvider: 'local'
    });

    await adminUser.save();
    console.log('Admin user created successfully!');
    console.log('Email: admin@campusconnect.com');
    console.log('Password: Admin123!');
    
  } catch (error) {
    console.error('Error creating admin user:', error);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
};

createAdminUser();