import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User';
import Connection from '../models/Connection';

dotenv.config();

async function createTestRequestsForSara() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/campus-connect');
    console.log('✅ Connected to MongoDB');

    // Find Sara (Carey)
    const sara = await User.findOne({ email: 'sara@abc.com' });
    if (!sara) {
      console.log('❌ Sara not found');
      return;
    }
    console.log('🔍 Found Sara:', sara.name, sara._id);

    // Find Abhay Damle
    const abhay = await User.findOne({ email: 'abhaydamle@gmail.com' });
    if (!abhay) {
      console.log('❌ Abhay not found');
      return;
    }
    console.log('🔍 Found Abhay:', abhay.name, abhay._id);

    // Find Atharva Karval (there are multiple, let's use one)
    const atharva = await User.findOne({ email: 'karvalatharva@gmail.com' });
    if (!atharva) {
      console.log('❌ Atharva not found');
      return;
    }
    console.log('🔍 Found Atharva:', atharva.name, atharva._id);

    // Clear existing requests to Sara
    await Connection.deleteMany({ recipient: sara._id });
    console.log('🧹 Cleared existing requests to Sara');

    // Create request from Abhay to Sara
    const abhayRequest = new Connection({
      requester: abhay._id,
      recipient: sara._id,
      connectionType: 'learn',
      commitment: 'Hi! I\'d like to connect with you through our alumni network.',
      mutualValue: {
        theyCanOffer: ['Alumni networking'],
        youCanOffer: ['Industry insights']
      },
      aiCompatibilityScore: 88
    });

    await abhayRequest.save();
    console.log('✅ Created request from Abhay to Sara');

    // Create request from Atharva to Sara
    const atharvaRequest = new Connection({
      requester: atharva._id,
      recipient: sara._id,
      connectionType: 'collaborate',
      commitment: 'Hi! I\'d like to connect with you through our alumni network.',
      mutualValue: {
        theyCanOffer: ['Technical expertise'],
        youCanOffer: ['Business strategy']
      },
      aiCompatibilityScore: 92
    });

    await atharvaRequest.save();
    console.log('✅ Created request from Atharva to Sara');

    // Verify the requests
    const saraRequests = await Connection.find({
      recipient: sara._id,
      status: 'pending'
    }).populate('requester', 'name email');

    console.log(`\n📨 Sara now has ${saraRequests.length} pending requests:`);
    saraRequests.forEach(req => {
      const requester = req.requester as any;
      console.log(`  - From: ${requester?.name} (${requester?.email})`);
      console.log(`    Commitment: ${req.commitment}`);
      console.log(`    Type: ${req.connectionType}`);
    });

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await mongoose.disconnect();
    console.log('\n🔌 Disconnected from MongoDB');
  }
}

createTestRequestsForSara();