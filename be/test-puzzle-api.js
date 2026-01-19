import axios from 'axios';

// Test Chess Puzzles API
async function testPuzzleAPI() {
  console.log('🧩 Testing Chess Puzzles API...\n');

  try {
    // Test 1: Get basic puzzles
    console.log('📋 Test 1: Getting basic puzzles...');
    const basicResponse = await axios.get('https://chess-puzzles-api.vercel.app/puzzles?limit=5');
    console.log(`✅ Success! Got ${basicResponse.data.length} puzzles`);
    console.log('Sample puzzle:', JSON.stringify(basicResponse.data[0], null, 2));
    console.log('');

    // Test 2: Get puzzles with rating filter
    console.log('📋 Test 2: Getting puzzles with rating filter (1000-1500)...');
    const ratingResponse = await axios.get('https://chess-puzzles-api.vercel.app/puzzles?limit=3&min_rating=1000&max_rating=1500');
    console.log(`✅ Success! Got ${ratingResponse.data.length} puzzles with rating 1000-1500`);
    ratingResponse.data.forEach((puzzle, index) => {
      console.log(`  ${index + 1}. Rating: ${puzzle.Rating}, Themes: ${puzzle.Themes || 'N/A'}`);
    });
    console.log('');

    // Test 3: Get puzzles with specific themes
    console.log('📋 Test 3: Getting puzzles with specific themes (mate, fork)...');
    const themeResponse = await axios.get('https://chess-puzzles-api.vercel.app/puzzles?limit=3&themes=mate,fork');
    console.log(`✅ Success! Got ${themeResponse.data.length} puzzles with mate/fork themes`);
    themeResponse.data.forEach((puzzle, index) => {
      console.log(`  ${index + 1}. ID: ${puzzle.PuzzleId}, Themes: ${puzzle.Themes || 'N/A'}`);
    });
    console.log('');

    // Test 4: Get specific puzzle by ID
    if (basicResponse.data.length > 0) {
      const puzzleId = basicResponse.data[0].PuzzleId;
      console.log(`📋 Test 4: Getting specific puzzle by ID (${puzzleId})...`);
      const specificResponse = await axios.get(`https://chess-puzzles-api.vercel.app/puzzle?puzzle_id=${puzzleId}`);
      console.log('✅ Success! Got specific puzzle:');
      console.log(`  ID: ${specificResponse.data.PuzzleId}`);
      console.log(`  FEN: ${specificResponse.data.FEN}`);
      console.log(`  Rating: ${specificResponse.data.Rating}`);
      console.log(`  Themes: ${specificResponse.data.Themes || 'N/A'}`);
      console.log(`  Solution: ${specificResponse.data.Moves || 'N/A'}`);
      console.log('');
    }

    // Test 5: Get different difficulty levels
    console.log('📋 Test 5: Testing different difficulty levels...');
    const difficulties = [
      { name: 'Beginner', min: 800, max: 1200 },
      { name: 'Intermediate', min: 1200, max: 1600 },
      { name: 'Advanced', min: 1600, max: 2000 },
      { name: 'Expert', min: 2000, max: 2500 }
    ];

    for (const diff of difficulties) {
      try {
        const diffResponse = await axios.get(`https://chess-puzzles-api.vercel.app/puzzles?limit=2&min_rating=${diff.min}&max_rating=${diff.max}`);
        console.log(`  ${diff.name} (${diff.min}-${diff.max}): ${diffResponse.data.length} puzzles available`);
      } catch (err) {
        console.log(`  ${diff.name} (${diff.min}-${diff.max}): Error - ${err.message}`);
      }
    }
    console.log('');

    // Test 6: Available themes
    console.log('📋 Test 6: Testing available themes...');
    const themes = ['opening', 'middlegame', 'endgame', 'mate', 'fork', 'pin', 'skewer', 'sacrifice'];
    for (const theme of themes) {
      try {
        const themeTestResponse = await axios.get(`https://chess-puzzles-api.vercel.app/puzzles?limit=1&themes=${theme}`);
        console.log(`  ${theme}: ${themeTestResponse.data.length > 0 ? '✅ Available' : '❌ No puzzles'}`);
      } catch (err) {
        console.log(`  ${theme}: ❌ Error - ${err.message}`);
      }
    }

    console.log('\n🎉 All tests completed successfully!');
    console.log('\n📊 API Summary:');
    console.log('• Base URL: https://chess-puzzles-api.vercel.app/');
    console.log('• Endpoints: /puzzles, /puzzle');
    console.log('• Filters: rating range, themes, pagination');
    console.log('• Data: FEN, solution moves, rating, themes');
    console.log('• Free to use, no authentication required');

  } catch (error) {
    console.error('❌ Error testing API:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    }
  }
}

// Run the test
testPuzzleAPI();