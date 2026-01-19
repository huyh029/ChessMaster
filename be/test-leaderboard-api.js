import fetch from 'node-fetch';

const API_BASE = 'http://localhost:5000/api';

async function testLeaderboardAPI() {
  console.log('🧪 Testing Leaderboard API...\n');

  try {
    // Test 1: Get all leaderboards
    console.log('1️⃣ Testing GET /api/leaderboard (all leaderboards)');
    const allResponse = await fetch(`${API_BASE}/leaderboard`);
    const allData = await allResponse.json();
    console.log('Status:', allResponse.status);
    console.log('Response keys:', Object.keys(allData));
    if (allData.leaderboards) {
      console.log('Time controls available:', Object.keys(allData.leaderboards));
      console.log('Bullet players count:', allData.leaderboards.bullet?.players?.length || 0);
    }
    console.log('');

    // Test 2: Get specific time control leaderboard
    console.log('2️⃣ Testing GET /api/leaderboard/blitz');
    const blitzResponse = await fetch(`${API_BASE}/leaderboard/blitz`);
    const blitzData = await blitzResponse.json();
    console.log('Status:', blitzResponse.status);
    console.log('Time control:', blitzData.timeControl);
    console.log('Display name:', blitzData.displayName);
    console.log('Players count:', blitzData.leaderboard?.length || 0);
    if (blitzData.leaderboard && blitzData.leaderboard.length > 0) {
      console.log('Top player:', {
        name: blitzData.leaderboard[0].name,
        rating: blitzData.leaderboard[0].rating,
        gamesPlayed: blitzData.leaderboard[0].gamesPlayed
      });
    }
    console.log('');

    // Test 3: Test invalid time control
    console.log('3️⃣ Testing GET /api/leaderboard/invalid');
    const invalidResponse = await fetch(`${API_BASE}/leaderboard/invalid`);
    const invalidData = await invalidResponse.json();
    console.log('Status:', invalidResponse.status);
    console.log('Error message:', invalidData.message);
    console.log('');

    // Test 4: Test with pagination
    console.log('4️⃣ Testing GET /api/leaderboard/rapid?limit=10&page=1');
    const rapidResponse = await fetch(`${API_BASE}/leaderboard/rapid?limit=10&page=1`);
    const rapidData = await rapidResponse.json();
    console.log('Status:', rapidResponse.status);
    console.log('Players returned:', rapidData.leaderboard?.length || 0);
    console.log('Pagination:', rapidData.pagination);
    console.log('');

    console.log('✅ All tests completed!');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Run the test
testLeaderboardAPI();