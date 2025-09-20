import mongoose from 'mongoose';
import NetworkingGroup from '../models/NetworkingGroup';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://atharvakarval2022comp:NXMO8DFyV5LuCyTf@ac-vqntsmq-shard-00-00.r9nhw2d.mongodb.net:27017,ac-vqntsmq-shard-00-01.r9nhw2d.mongodb.net:27017,ac-vqntsmq-shard-00-02.r9nhw2d.mongodb.net:27017/?replicaSet=atlas-34lqwf-shard-0&ssl=true&authSource=admin&retryWrites=true&w=majority&appName=Cluster0';

async function cleanDuplicateGroups() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    // Find all groups
    const allGroups = await NetworkingGroup.find({});
    console.log(`Found ${allGroups.length} total groups`);

    // Group by name to find duplicates
    const groupsByName = new Map();
    
    for (const group of allGroups) {
      if (!groupsByName.has(group.name)) {
        groupsByName.set(group.name, []);
      }
      groupsByName.get(group.name).push(group);
    }

    // Remove duplicates, keeping the one with most members
    for (const [name, groups] of groupsByName) {
      if (groups.length > 1) {
        console.log(`Found ${groups.length} duplicates for: ${name}`);
        
        // Sort by member count (descending) and creation date
        groups.sort((a: any, b: any) => {
          if (b.memberCount !== a.memberCount) {
            return b.memberCount - a.memberCount;
          }
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        });

        // Keep the first one (most members or oldest), delete the rest
        const keepGroup = groups[0];
        const deleteGroups = groups.slice(1);

        console.log(`Keeping group ${keepGroup._id} with ${keepGroup.memberCount} members`);
        
        for (const deleteGroup of deleteGroups) {
          console.log(`Deleting duplicate group ${deleteGroup._id}`);
          await NetworkingGroup.findByIdAndDelete(deleteGroup._id);
        }
      }
    }

    // Show remaining groups
    const remainingGroups = await NetworkingGroup.find({}).select('name memberCount type isDefault');
    console.log('\nRemaining groups:');
    remainingGroups.forEach(group => {
      console.log(`- ${group.name} (${group.memberCount} members) [${group.type}${group.isDefault ? ', default' : ''}]`);
    });

    console.log('\nDuplicate cleanup completed!');
    process.exit(0);
  } catch (error) {
    console.error('Error cleaning duplicates:', error);
    process.exit(1);
  }
}

cleanDuplicateGroups();