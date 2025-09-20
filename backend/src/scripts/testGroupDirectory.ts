import mongoose from 'mongoose';
import NetworkingGroup from '../models/NetworkingGroup';
import User from '../models/User';

const MONGODB_URI = 'mongodb://atharvakarval2022comp:NXMO8DFyV5LuCyTf@ac-vqntsmq-shard-00-00.r9nhw2d.mongodb.net:27017,ac-vqntsmq-shard-00-01.r9nhw2d.mongodb.net:27017,ac-vqntsmq-shard-00-02.r9nhw2d.mongodb.net:27017/?replicaSet=atlas-34lqwf-shard-0&ssl=true&authSource=admin&retryWrites=true&w=majority&appName=Cluster0';

async function testGroupDirectory() {
  try {
    await mongoose.connect(MONGODB_URI);
    
    // Get a group with members
    const group = await NetworkingGroup.findOne({ memberCount: { $gt: 0 } })
      .select('name description memberCount memberDirectory members');
    
    if (!group) {
      console.log('No groups with members found');
      process.exit(0);
    }
    
    console.log('Group found:', group.name);
    console.log('Member count:', group.memberCount);
    console.log('Members array length:', group.members?.length || 0);
    console.log('Member directory length:', group.memberDirectory?.length || 0);
    
    if (group.members && group.members.length > 0) {
      console.log('\nMembers in members array:');
      (group.members as any[]).forEach((member, index) => {
        console.log(`${index + 1}. ${member.name} - ${member.department} - ${member.graduationYear}`);
      });
    }
    
    if (group.memberDirectory && group.memberDirectory.length > 0) {
      console.log('\nMembers in memberDirectory:');
      group.memberDirectory.forEach((member, index) => {
        console.log(`${index + 1}. ${member.name} - ${member.department} - ${member.graduationYear}`);
      });
    }
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

testGroupDirectory();