import mongoose from 'mongoose';
import NetworkingGroup from '../models/NetworkingGroup';

const MONGODB_URI = 'mongodb://atharvakarval2022comp:NXMO8DFyV5LuCyTf@ac-vqntsmq-shard-00-00.r9nhw2d.mongodb.net:27017,ac-vqntsmq-shard-00-01.r9nhw2d.mongodb.net:27017,ac-vqntsmq-shard-00-02.r9nhw2d.mongodb.net:27017/?replicaSet=atlas-34lqwf-shard-0&ssl=true&authSource=admin&retryWrites=true&w=majority&appName=Cluster0';

async function testSpecificGroup() {
  try {
    await mongoose.connect(MONGODB_URI);
    
    const groupId = '68c7df92f709fd9beac51dde';
    const group = await NetworkingGroup.findById(groupId);
    
    if (!group) {
      console.log('Group not found with ID:', groupId);
      
      // Show all available groups
      const allGroups = await NetworkingGroup.find({}).select('_id name memberCount');
      console.log('\nAvailable groups:');
      allGroups.forEach(g => console.log(`${g._id} - ${g.name} (${g.memberCount} members)`));
      
      process.exit(0);
    }
    
    console.log('Group found:', group.name);
    console.log('Member count:', group.memberCount);
    console.log('Member directory length:', group.memberDirectory?.length || 0);
    
    if (group.memberDirectory && group.memberDirectory.length > 0) {
      console.log('\nMember directory:');
      group.memberDirectory.forEach((member, index) => {
        console.log(`${index + 1}. ${member.name} - ${member.department} - ${member.graduationYear}`);
        console.log(`   Role: ${member.currentRole || 'Not specified'}`);
        console.log(`   Company: ${member.currentCompany || 'Not specified'}`);
        console.log(`   Skills: ${member.skills?.join(', ') || 'None'}`);
        console.log(`   LinkedIn: ${member.socialLinks?.linkedin || 'Not provided'}`);
        console.log('');
      });
    } else {
      console.log('No members in directory');
    }
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

testSpecificGroup();