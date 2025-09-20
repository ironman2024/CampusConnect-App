import mongoose from 'mongoose';
import User from '../models/User';
import bcrypt from 'bcryptjs';

const testAdminLogin = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/campus-connect');
    
    // Delete and recreate admin user
    await User.deleteOne({ email: 'admin@campusconnect.com' });
    
    // Hash password manually to ensure it works
    const hashedPassword = await bcrypt.hash('admin123', 10);
    
    const adminUser = new User({
      email: 'admin@campusconnect.com',
      password: hashedPassword,
      name: 'System Administrator',
      role: 'admin',
      isEmailVerified: true,
      authProvider: 'local'
    });

    await adminUser.save();
    
    // Test password comparison
    const savedUser = await User.findOne({ email: 'admin@campusconnect.com' }).select('+password');
    if (savedUser) {
      const isValid = await bcrypt.compare('admin123', savedUser.password!);
      console.log('Password comparison test:', isValid);
      console.log('User details:', {
        email: savedUser.email,
        role: savedUser.role,
        authProvider: savedUser.authProvider,
        isEmailVerified: savedUser.isEmailVerified,
        hasPassword: !!savedUser.password
      });
    }
    
    console.log('Admin user created and tested successfully!');
    console.log('Email: admin@campusconnect.com');
    console.log('Password: admin123');
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
};

testAdminLogin();