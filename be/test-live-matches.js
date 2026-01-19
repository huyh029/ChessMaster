const mongoose = require('mongoose');
const { MatchService } = require('./src/services/match.service.js');
const { BatchService } = require('./src/services/batch.service.js');

// Test script to verify live matches functionality
async function testLiveMatches() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/chess-master');
    console.log('✅ Connected to MongoDB');

    // Test 1: Get current live matches
    console.log('\n📡 Testing getLiveMatches...');
    const liveMatches = await MatchService.getLiveMatches();
    console.log(`Found ${liveMatches.length} live matches:`);
    liveMatches.forEach((match, index) => {
      console.log(`  ${index + 1}. ${match.whitePlayer?.name || 'Unknown'} vs ${match.blackPlayer?.name || 'Unknown'} (${match.type})`);
    });

    // Test 2: Create a test match to see if it appears in live matches
    console.log('\n🎮 Creating test online match...');
    const testMatch = await BatchService.createBatch({
      whitePlayerId: new mongoose.Types.ObjectId(),
      blackPlayerId: new mongoose.Types.ObjectId(),
      type: 'online',
      timeLimit: 5,
    });
    console.log(`✅ Created test match: ${testMatch._id}`);

    // Test 3: Check if new match appears in live matches
    console.log('\n🔍 Checking updated live matches...');
    const updatedMatches = await MatchService.getLiveMatches();
    console.log(`Now found ${updatedMatches.length} live matches`);
    
    const newMatch = updatedMatches.find(m => m.id === testMatch._id.toString());
    if (newMatch) {
      console.log('✅ New match appears in live matches list');
    } else {
      console.log('❌ New match not found in live matches list');
    }

    // Test 4: Test live match payload format
    console.log('\n📋 Testing live match payload format...');
    if (updatedMatches.length > 0) {
      const sampleMatch = updatedMatches[0];
      console.log('Sample match payload:');
      console.log(JSON.stringify(sampleMatch, null, 2));
    }

    // Cleanup: Remove test match
    console.log('\n🧹 Cleaning up test match...');
    await BatchService.finishBatch(testMatch._id, { winnerId: null, reason: 'test_cleanup' });
    console.log('✅ Test match cleaned up');

    console.log('\n🎉 Live matches test completed successfully!');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await mongoose.disconnect();
    console.log('📡 Disconnected from MongoDB');
    process.exit(0);
  }
}

// Run the test
testLiveMatches();