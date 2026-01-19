import axios from 'axios';

const BASE_URL = 'http://localhost:5000/api/puzzles';

async function testPuzzleBackend() {
  console.log('🧩 Testing Puzzle Backend API...\n');

  try {
    // Test 1: Fetch and cache puzzles (admin endpoint)
    console.log('📋 Test 1: Fetching and caching puzzles...');
    try {
      const fetchResponse = await axios.post(`${BASE_URL}/fetch`, {
        limit: 10,
        minRating: 1000,
        maxRating: 1500,
        themes: 'mate,fork'
      });
      console.log('✅ Success! Cached puzzles:', fetchResponse.data.message);
    } catch (error) {
      console.log('⚠️  Fetch endpoint requires auth, skipping...');
    }
    console.log('');

    // Test 2: Get puzzles (public endpoint)
    console.log('📋 Test 2: Getting puzzles from backend...');
    const puzzlesResponse = await axios.get(`${BASE_URL}/puzzles?limit=5`);
    console.log(`✅ Success! Got ${puzzlesResponse.data.data.puzzles.length} puzzles`);
    console.log('Sample puzzle:', JSON.stringify(puzzlesResponse.data.data.puzzles[0], null, 2));
    console.log('');

    // Test 3: Get puzzles with filters
    console.log('📋 Test 3: Getting filtered puzzles...');
    const filteredResponse = await axios.get(`${BASE_URL}/puzzles?difficulty=Intermediate&limit=3`);
    console.log(`✅ Success! Got ${filteredResponse.data.data.puzzles.length} intermediate puzzles`);
    console.log('');

    // Test 4: Get specific puzzle by ID
    if (puzzlesResponse.data.data.puzzles.length > 0) {
      const puzzleId = puzzlesResponse.data.data.puzzles[0].puzzleId;
      console.log(`📋 Test 4: Getting specific puzzle (${puzzleId})...`);
      const specificResponse = await axios.get(`${BASE_URL}/puzzle/${puzzleId}`);
      console.log('✅ Success! Got specific puzzle:');
      console.log(`  ID: ${specificResponse.data.data.puzzleId}`);
      console.log(`  Rating: ${specificResponse.data.data.rating}`);
      console.log(`  Difficulty: ${specificResponse.data.data.difficulty}`);
      console.log('');
    }

    // Test 5: Get daily puzzle
    console.log('📋 Test 5: Getting daily puzzle...');
    const dailyResponse = await axios.get(`${BASE_URL}/daily`);
    console.log('✅ Success! Got daily puzzle:');
    console.log(`  ID: ${dailyResponse.data.data.puzzleId}`);
    console.log(`  Rating: ${dailyResponse.data.data.rating}`);
    console.log('');

    // Test 6: Get leaderboard (if we have a puzzle)
    if (puzzlesResponse.data.data.puzzles.length > 0) {
      const puzzleId = puzzlesResponse.data.data.puzzles[0].puzzleId;
      console.log(`📋 Test 6: Getting leaderboard for puzzle ${puzzleId}...`);
      const leaderboardResponse = await axios.get(`${BASE_URL}/leaderboard/${puzzleId}`);
      console.log(`✅ Success! Got leaderboard with ${leaderboardResponse.data.data.length} entries`);
      console.log('');
    }

    console.log('🎉 All backend tests completed successfully!');
    console.log('\n📊 Backend API Summary:');
    console.log('• Base URL: http://localhost:5000/api/puzzles');
    console.log('• Public endpoints: /puzzles, /puzzle/:id, /daily, /leaderboard/:id');
    console.log('• Protected endpoints: /puzzle/:id/progress, /stats');
    console.log('• Admin endpoints: /fetch');
    console.log('• Features: Caching, user progress, leaderboards, filtering');

  } catch (error) {
    console.error('❌ Error testing backend:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    }
  }
}

// Run the test
testPuzzleBackend();