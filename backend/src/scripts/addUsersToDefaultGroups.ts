import mongoose from 'mongoose';
import User from '../models/User';
import DefaultGroupService from '../services/DefaultGroupService';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://atharvakarval2022comp:NXMO8DFyV5LuCyTf@ac-vqntsmq-shard-00-00.r9nhw2d.mongodb.net:27017,ac-vqntsmq-shard-00-01.r9nhw2d.mongodb.net:27017,ac-vqntsmq-shard-00-02.r9nhw2d.mongodb.net:27017/?replicaSet=atlas-34lqwf-shard-0&ssl=true&authSource=admin&retryWrites=true&w=majority&appName=Cluster0';

async function addUsersToDefaultGroups() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    // Get all users with graduation year and department
    const users = await User.find({
      graduationYear: { $exists: true, $ne: null },
      department: { $exists: true, $ne: null }
    }).select('name graduationYear department');

    console.log(`Found ${users.length} users with graduation year and department`);

    for (const user of users) {
      console.log(`Processing user: ${user.name} (${user.graduationYear} - ${user.department})`);
      
      try {
        const group = await DefaultGroupService.addUserToDefaultGroup(user._id.toString());
        if (group) {
          console.log(`✓ Added to group: ${group.name}`);
        } else {
          console.log(`✗ Could not add to group`);
        }
      } catch (error) {
        console.log(`✗ Error adding user: ${error}`);
      }
    }

    console.log('\nCompleted adding users to default groups!');
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

addUsersToDefaultGroups();