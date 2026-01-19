import mongoose from 'mongoose';
import { BatchService } from './src/services/batch.service.js';
import Player from './src/models/player.model.js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Create test live matches for debugging
async function createTestLiveMatches() {
  try {
    // Connect to MongoDB (use same connection as server)
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/chess-master';
    await mongoose.connect(mongoUri);
    console.log('✅ Connected to MongoDB');

    // Create test players if they don't exist
    let player1 = await Player.findOne({ email: 'test1@example.com' });
    if (!player1) {
      player1 = await Player.create({
        name: 'TestPlayer1',
        email: 'test1@example.com',
        password: 'hashedpassword',
        rating: 1500,
        rank: 'Intermediate'
      });
      console.log('✅ Created test player 1');
    }

    let player2 = await Player.findOne({ email: 'test2@example.com' });
    if (!player2) {
      player2 = await Player.create({
        name: 'TestPlayer2', 
        email: 'test2@example.com',
        password: 'hashedpassword',
        rating: 1600,
        rank: 'Advanced'
      });
      console.log('✅ Created test player 2');
    }

    // Create test live matches
    console.log('\n🎮 Creating test live matches...');
    
    const match1 = await BatchService.createBatch({
      whitePlayerId: player1._id,
      blackPlayerId: player2._id,
      type: 'online',
      timeLimit: 5,
    });
    console.log(`✅ Created online match: ${match1._id}`);

    const match2 = await BatchService.createBatch({
      whitePlayerId: player2._id,
      blackPlayerId: player1._id,
      type: 'rank',
      timeLimit: 10,
    });
    console.log(`✅ Created ranked match: ${match2._id}`);

    // Test the getLiveMatches function
    console.log('\n📡 Testing getLiveMatches...');
    const { MatchService } = await import('./src/services/match.service.js');
    const liveMatches = await MatchService.getLiveMatches();
    
    console.log(`Found ${liveMatches.length} live matches:`);
    liveMatches.forEach((match, index) => {
      console.log(`  ${index + 1}. ${match.whitePlayer?.name || 'Unknown'} vs ${match.blackPlayer?.name || 'Unknown'}`);
      console.log(`     Type: ${match.type}, Time: ${match.timeLimit}min, Status: ${match.status}`);
      console.log(`     ID: ${match.id}`);
    });

    console.log('\n🎉 Test data created successfully!');
    console.log('Now try accessing the WatchPage to see if it loads the matches.');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await mongoose.disconnect();
    console.log('📡 Disconnected from MongoDB');
    process.exit(0);
  }
}

// Run the test
createTestLiveMatches();