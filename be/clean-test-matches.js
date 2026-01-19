import mongoose from 'mongoose';
import Batch from './src/models/batch.model.js';
import Player from './src/models/player.model.js';
import dotenv from 'dotenv';

dotenv.config();

async function cleanTestMatches() {
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/chess-master';
    await mongoose.connect(mongoUri);
    
    console.log('🧹 Cleaning up test matches...\n');
    
    // Find test players
    const testPlayers = await Player.find({
      email: { $in: ['test1@example.com', 'test2@example.com'] }
    });
    
    if (testPlayers.length === 0) {
      console.log('No test players found.');
      await mongoose.disconnect();
      return;
    }
    
    const testPlayerIds = testPlayers.map(p => p._id);
    console.log(`Found ${testPlayers.length} test players:`);
    testPlayers.forEach(p => {
      console.log(`- ${p.name} (${p.email})`);
    });
    
    // Find matches involving test players
    const testMatches = await Batch.find({
      $or: [
        { whitePlayerId: { $in: testPlayerIds } },
        { blackPlayerId: { $in: testPlayerIds } }
      ]
    });
    
    console.log(`\nFound ${testMatches.length} matches involving test players`);
    
    if (testMatches.length > 0) {
      // Delete test matches
      const deleteResult = await Batch.deleteMany({
        $or: [
          { whitePlayerId: { $in: testPlayerIds } },
          { blackPlayerId: { $in: testPlayerIds } }
        ]
      });
      
      console.log(`✅ Deleted ${deleteResult.deletedCount} test matches`);
    }
    
    // Optionally delete test players too
    console.log('\n🤔 Do you want to delete test players as well?');
    console.log('If you want to keep them for future testing, they will remain.');
    console.log('To delete test players manually, run:');
    console.log('  db.players.deleteMany({email: {$in: ["test1@example.com", "test2@example.com"]}})');
    
    // Check remaining live matches
    const remainingMatches = await Batch.find({ status: 'playing' }).countDocuments();
    console.log(`\n📊 Remaining live matches: ${remainingMatches}`);
    
    if (remainingMatches === 0) {
      console.log('✨ Database is now clean - no live matches remaining');
      console.log('The WatchPage will now show "No Live Matches" message');
    }
    
    await mongoose.disconnect();
    console.log('\n🎉 Cleanup completed!');
    
  } catch (error) {
    console.error('❌ Error during cleanup:', error);
    process.exit(1);
  }
}

cleanTestMatches();