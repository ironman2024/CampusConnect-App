import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User';
import Connection from '../models/Connection';

dotenv.config();

async function testConnectionFlow() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/campus-connect');
    console.log('✅ Connected to MongoDB');

    // Find two users to test with
    const users = await User.find({}).limit(2);
    console.log('👥 Found users:', users.length);
    
    if (users.length < 2) {
      console.log('❌ Need at least 2 users to test connections');
      return;
    }

    const user1 = users[0];
    const user2 = users[1];
    
    console.log('🔍 User 1:', { id: user1._id, name: user1.name, email: user1.email });
    console.log('🔍 User 2:', { id: user2._id, name: user2.name, email: user2.email });

    // Clear any existing connections between these users
    await Connection.deleteMany({
      $or: [
        { requester: user1._id, recipient: user2._id },
        { requester: user2._id, recipient: user1._id }
      ]
    });
    console.log('🧹 Cleared existing connections');

    // Create a test connection request
    const connection = new Connection({
      requester: user1._id,
      recipient: user2._id,
      connectionType: 'learn',
      commitment: 'I will teach you React in 2 sessions',
      mutualValue: {
        theyCanOffer: ['React expertise'],
        youCanOffer: ['Product strategy']
      },
      aiCompatibilityScore: 85
    });

    await connection.save();
    console.log('✅ Connection request created:', connection._id);

    // Test fetching pending requests for user2
    const pendingRequests = await Connection.find({
      recipient: user2._id,
      status: 'pending'
    }).populate('requester', 'name email profilePicture');

    console.log('📋 Pending requests for user2:', pendingRequests.length);
    console.log('📋 Request details:', pendingRequests.map(r => ({
      id: r._id,
      requester: r.requester,
      commitment: r.commitment,
      status: r.status
    })));

    // Test fetching sent requests for user1
    const sentRequests = await Connection.find({
      requester: user1._id
    }).populate('recipient', 'name email profilePicture');

    console.log('📤 Sent requests for user1:', sentRequests.length);
    console.log('📤 Sent details:', sentRequests.map(r => ({
      id: r._id,
      recipient: r.recipient,
      commitment: r.commitment,
      status: r.status
    })));

    console.log('✅ Connection flow test completed successfully!');

  } catch (error) {
    console.error('❌ Error in connection flow test:', error);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

testConnectionFlow();