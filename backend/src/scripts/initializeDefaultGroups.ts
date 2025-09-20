import mongoose from 'mongoose';
import User from '../models/User';
import DefaultGroupService from '../services/DefaultGroupService';

// Script to initialize default groups for existing users
async function initializeDefaultGroups() {
  try {
    console.log('Starting default groups initialization...');

    // Find all users with graduation year and department
    const users = await User.find({
      graduationYear: { $exists: true, $ne: null },
      department: { $exists: true, $ne: null }
    }).select('_id graduationYear department name');

    console.log(`Found ${users.length} users with graduation year and department`);

    const processedGroups = new Set<string>();
    let groupsCreated = 0;
    let usersProcessed = 0;

    for (const user of users) {
      try {
        const groupKey = `${user.graduationYear}-${user.department}`;
        
        // Create group if not already processed
        if (!processedGroups.has(groupKey)) {
          await DefaultGroupService.createDefaultGroups(user.graduationYear, user.department);
          processedGroups.add(groupKey);
          groupsCreated++;
          console.log(`Created group: Class of ${user.graduationYear} - ${user.department}`);
        }

        // Add user to their default group
        await DefaultGroupService.addUserToDefaultGroup(user._id.toString());
        usersProcessed++;

        if (usersProcessed % 50 === 0) {
          console.log(`Processed ${usersProcessed}/${users.length} users...`);
        }
      } catch (error) {
        console.error(`Error processing user ${user._id}:`, error);
      }
    }

    console.log(`\nInitialization complete!`);
    console.log(`- Groups created: ${groupsCreated}`);
    console.log(`- Users processed: ${usersProcessed}`);
    
  } catch (error) {
    console.error('Error initializing default groups:', error);
  }
}

// Run if called directly
if (require.main === module) {
  mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/campus-connect')
    .then(() => {
      console.log('Connected to MongoDB');
      return initializeDefaultGroups();
    })
    .then(() => {
      console.log('Script completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Script failed:', error);
      process.exit(1);
    });
}

export default initializeDefaultGroups;