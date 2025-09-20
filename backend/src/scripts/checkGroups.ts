import mongoose from 'mongoose';
import NetworkingGroup from '../models/NetworkingGroup';
import User from '../models/User';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://atharvakarval2022comp:NXMO8DFyV5LuCyTf@ac-vqntsmq-shard-00-00.r9nhw2d.mongodb.net:27017,ac-vqntsmq-shard-00-01.r9nhw2d.mongodb.net:27017,ac-vqntsmq-shard-00-02.r9nhw2d.mongodb.net:27017/?replicaSet=atlas-34lqwf-shard-0&ssl=true&authSource=admin&retryWrites=true&w=majority&appName=Cluster0';

async function checkGroups() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    const groups = await NetworkingGroup.find({});
    
    console.log('\n=== EXISTING GROUPS ===');
    groups.forEach(group => {
      console.log(`ID: ${group._id}`);
      console.log(`Name: ${group.name}`);
      console.log(`Members: ${group.members.length}`);
      console.log(`Member IDs: ${group.members.join(', ')}`);
      console.log('---');
    });

    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

checkGroups();