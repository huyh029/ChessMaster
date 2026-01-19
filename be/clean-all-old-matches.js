import mongoose from 'mongoose';
import Batch from './src/models/batch.model.js';
import Player from './src/models/player.model.js';
import dotenv from 'dotenv';

dotenv.config();

async function cleanAllOldMatches() {
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/chess-master';
    console.log('🔗 Connecting to:', mongoUri);
    await mongoose.connect(mongoUri);
    
    console.log('🧹 Cleaning up old matches...\n');
    
    // Find all matches with status "playing"
    const playingMatches = await Batch.find({ status: 'playing' })
      .populate('whitePlayerId', 'name email')
      .populate('blackPlayerId', 'name email')
      .sort({ createdAt: -1 });
    
    console.log(`Found ${playingMatches.length} matches with status "playing":`);
    
    playingMatches.forEach((match, index) => {
      console.log(`${index + 1}. ID: ${match._id}`);
      console.log(`   Type: ${match.type}, Time: ${match.timeLimit}min`);
      console.log(`   White: ${match.whitePlayerId?.name || 'Unknown'} (${match.whitePlayerId?.email || 'No email'})`);
      console.log(`   Black: ${match.blackPlayerId?.name || 'Unknown'} (${match.blackPlayerId?.email || 'No email'})`);
      console.log(`   Created: ${match.createdAt}`);
      console.log('');
    });
    
    if (playingMatches.length > 0) {
      console.log('🤔 These matches are showing as "playing" but may be old/abandoned.');
      console.log('Do you want to finish them? (This will clean up the WatchPage)');
      console.log('');
      
      // Finish all old matches
      let finishedCount = 0;
      for (const match of playingMatches) {
        try {
          // Check if match is older than 1 hour
          const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
          if (match.createdAt < oneHourAgo) {
            // Finish the match as draw (no winner)
            await Batch.updateOne(
              { _id: match._id },
              { 
                status: 'finished',
                finishedReason: 'cleanup',
                winnerId: null,
                updatedAt: new Date()
              }
            );
            finishedCount++;
            console.log(`✅ Finished old match: ${match._id} (${match.type})`);
          } else {
            console.log(`⏰ Keeping recent match: ${match._id} (created ${Math.round((Date.now() - match.createdAt) / (1000 * 60))} minutes ago)`);
          }
        } catch (err) {
          console.error(`❌ Failed to finish match ${match._id}:`, err.message);
        }
      }
      
      console.log(`\n🎉 Finished ${finishedCount} old matches`);
    }
    
    // Check remaining live matches
    const remainingMatches = await Batch.find({ status: 'playing' }).countDocuments();
    console.log(`\n📊 Remaining live matches: ${remainingMatches}`);
    
    if (remainingMatches === 0) {
      console.log('✨ No live matches remaining - WatchPage will show "No Live Matches"');
    } else {
      console.log('ℹ️  Some recent matches are still active');
    }
    
    await mongoose.disconnect();
    console.log('\n🎉 Cleanup completed!');
    
  } catch (error) {
    console.error('❌ Error during cleanup:', error);
    process.exit(1);
  }
}

cleanAllOldMatches();