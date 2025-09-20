import mongoose from 'mongoose';
import User from '../models/User';

const checkAdminUser = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/campus-connect');
    
    const admin = await User.findOne({ email: 'admin@campusconnect.com' });
    if (admin) {
      console.log('Admin user found:', {
        email: admin.email,
        role: admin.role,
        isEmailVerified: admin.isEmailVerified,
        authProvider: admin.authProvider,
        hasPassword: !!admin.password
      });
    } else {
      console.log('Admin user not found');
    }
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
};

checkAdminUser();