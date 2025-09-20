import mongoose from 'mongoose';
import AlumniChannel from '../models/AlumniChannel';
import ChannelMessage from '../models/ChannelMessage';
import User from '../models/User';

const testCommunication = async () => {
  try {
    // Connect to database
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/campus-connect');
    console.log('Connected to database');

    // Create a test user if not exists
    let testUser = await User.findOne({ email: 'test@example.com' });
    if (!testUser) {
      testUser = new User({
        name: 'Test User',
        email: 'test@example.com',
        password: 'hashedpassword',
        userType: 'alumni'
      });
      await testUser.save();
      console.log('Created test user');
    }

    // Create a test channel
    const testChannel = new AlumniChannel({
      name: 'General Discussion',
      description: 'General discussion for all alumni',
      type: 'custom',
      criteria: {},
      members: [testUser._id],
      admins: [testUser._id],
      createdBy: testUser._id
    });

    await testChannel.save();
    console.log('Created test channel:', testChannel.name);

    // Create a test message
    const testMessage = new ChannelMessage({
      channel: testChannel._id,
      sender: testUser._id,
      content: 'Hello, this is a test message!',
      type: 'text'
    });

    await testMessage.save();
    console.log('Created test message');

    // Fetch and display the message with populated sender
    const populatedMessage = await ChannelMessage.findById(testMessage._id)
      .populate('sender', 'name email');
    
    console.log('Message with sender:', {
      content: populatedMessage?.content,
      sender: populatedMessage?.sender,
      createdAt: populatedMessage?.createdAt
    });

    console.log('Communication test completed successfully!');
    
  } catch (error) {
    console.error('Test failed:', error);
  } finally {
    await mongoose.disconnect();
  }
};

// Run if called directly
if (require.main === module) {
  testCommunication();
}

export default testCommunication;