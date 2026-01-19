import mongoose from 'mongoose';
import Batch from './src/models/batch.model.js';
import Player from './src/models/player.model.js';
import dotenv from 'dotenv';

dotenv.config();

async function checkLiveMatches() {
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/chess-master';
    await mongoose.connect(mongoUri);
    
    // Check all batches first
    const allBatches = await Batch.find({})
      .populate('whitePlayerId', 'name email')
      .populate('blackPlayerId', 'name email')
      .sort({ createdAt: -1 })
      .limit(10);
    
    console.log('📊 Recent Batches (All Status):');
    console.log('===============================');
    allBatches.forEach((batch, index) => {
      console.log(`${index + 1}. ID: ${batch._id}`);
      console.log(`   Status: ${batch.status}`);
      console.log(`   Type: ${batch.type}`);
      console.log(`   White: ${batch.whitePlayerId?.name || 'Unknown'}`);
      console.log(`   Black: ${batch.blackPlayerId?.name || 'Unknown'}`);
      console.log('');
    });
    
    const liveMatches = await Batch.find({ status: 'playing' })
      .populate('whitePlayerId', 'name email')
      .populate('blackPlayerId', 'name email')
      .sort({ createdAt: -1 });
    
    console.log('📊 ALL Live Matches in Database:');
    console.log('=================================');
    
    liveMatches.forEach((match, index) => {
      console.log(`${index + 1}. ID: ${match._id}`);
      console.log(`   White: ${match.whitePlayerId?.name || 'Unknown'} (${match.whitePlayerId?.email || 'No email'})`);
      console.log(`   Black: ${match.blackPlayerId?.name || 'Unknown'} (${match.blackPlayerId?.email || 'No email'})`);
      console.log(`   Type: ${match.type}, Time: ${match.timeLimit}min`);
      console.log(`   Status: ${match.status}`);
      console.log(`   Created: ${match.createdAt}`);
      console.log('');
    });
    
    console.log(`Total: ${liveMatches.length} live matches`);
    
    // Ask if user wants to clean up test matches
    if (liveMatches.some(m => m.whitePlayerId?.email?.includes('test') || m.blackPlayerId?.email?.includes('test'))) {
      console.log('\n🧹 Found test matches (with test@example.com emails)');
      console.log('To clean up test matches, run: node clean-test-matches.js');
    }
    
    await mongoose.disconnect();
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

checkLiveMatches();