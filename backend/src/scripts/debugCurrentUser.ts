import mongoose from 'mongoose';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import User from '../models/User';
import Connection from '../models/Connection';

dotenv.config();

async function debugCurrentUser() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/campus-connect');
    console.log('✅ Connected to MongoDB');

    // Get all users
    const allUsers = await User.find({});
    console.log('👥 All users in database:');
    allUsers.forEach(user => {
      console.log(`  - ${user.name} (${user.email}) - ID: ${user._id}`);
    });

    // Get all connections
    const allConnections = await Connection.find({}).populate('requester recipient', 'name email');
    console.log('\n🔗 All connections in database:');
    allConnections.forEach(conn => {
      const requester = conn.requester as any;
      const recipient = conn.recipient as any;
      console.log(`  - ${requester?.name} → ${recipient?.name} (${conn.status}) - ${conn.commitment}`);
      console.log(`    Requester ID: ${requester?._id}`);
      console.log(`    Recipient ID: ${recipient?._id}`);
    });

    // Check for Sara specifically
    const sara = await User.findOne({ email: 'sara@abc.com' });
    if (sara) {
      console.log(`\n🔍 Sara's details:`);
      console.log(`  - Name: ${sara.name}`);
      console.log(`  - Email: ${sara.email}`);
      console.log(`  - ID: ${sara._id}`);
      
      // Check connections where Sara is the recipient
      const saraRequests = await Connection.find({
        recipient: sara._id,
        status: 'pending'
      }).populate('requester', 'name email');
      
      console.log(`\n📨 Pending requests for Sara: ${saraRequests.length}`);
      saraRequests.forEach(req => {
        const requester = req.requester as any;
        console.log(`  - From: ${requester?.name} (${requester?.email})`);
        console.log(`    Commitment: ${req.commitment}`);
        console.log(`    Created: ${req.createdAt}`);
      });
    }

    // Check for Atharva specifically  
    const atharva = await User.findOne({ email: 'maxatharva@gmail.com' });
    if (atharva) {
      console.log(`\n🔍 Atharva's details:`);
      console.log(`  - Name: ${atharva.name}`);
      console.log(`  - Email: ${atharva.email}`);
      console.log(`  - ID: ${atharva._id}`);
      
      // Check connections where Atharva is the recipient
      const atharvaRequests = await Connection.find({
        recipient: atharva._id,
        status: 'pending'
      }).populate('requester', 'name email');
      
      console.log(`\n📨 Pending requests for Atharva: ${atharvaRequests.length}`);
      atharvaRequests.forEach(req => {
        const requester = req.requester as any;
        console.log(`  - From: ${requester?.name} (${requester?.email})`);
        console.log(`    Commitment: ${req.commitment}`);
        console.log(`    Created: ${req.createdAt}`);
      });
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await mongoose.disconnect();
    console.log('\n🔌 Disconnected from MongoDB');
  }
}

debugCurrentUser();