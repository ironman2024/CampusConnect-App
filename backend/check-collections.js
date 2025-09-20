const mongoose = require('mongoose');

mongoose.connect('mongodb://atharvakarval2022comp:NXMO8DFyV5LuCyTf@ac-vqntsmq-shard-00-00.r9nhw2d.mongodb.net:27017,ac-vqntsmq-shard-00-01.r9nhw2d.mongodb.net:27017,ac-vqntsmq-shard-00-02.r9nhw2d.mongodb.net:27017/?replicaSet=atlas-34lqwf-shard-0&ssl=true&authSource=admin&retryWrites=true&w=majority&appName=Cluster0')
  .then(async () => {
    console.log('✅ Connected to MongoDB');
    
    // List all collections
    const collections = await mongoose.connection.db.listCollections().toArray();
    console.log('\n📋 Available Collections:');
    collections.forEach(col => console.log(`- ${col.name}`));
    
    // Check for event-related collections
    const eventCollections = collections.filter(col => 
      col.name.toLowerCase().includes('event')
    );
    
    console.log('\n🎪 Event-related Collections:');
    for (const col of eventCollections) {
      const collection = mongoose.connection.db.collection(col.name);
      const count = await collection.countDocuments();
      console.log(`- ${col.name}: ${count} documents`);
      
      if (count > 0) {
        const sample = await collection.findOne();
        console.log(`  Sample document keys:`, Object.keys(sample));
      }
    }
    
    process.exit(0);
  })
  .catch(err => {
    console.error('❌ MongoDB Error:', err);
    process.exit(1);
  });