import fetch from 'node-fetch';
import dotenv from 'dotenv';

dotenv.config();

async function cleanViaAPI() {
  try {
    const baseUrl = 'http://localhost:5000/api';
    
    console.log('🧹 Cleaning live matches via API...\n');
    
    // Get current live matches
    const response = await fetch(`${baseUrl}/matches/live`);
    const data = await response.json();
    
    if (!data.success || !data.matches) {
      console.log('❌ Failed to get live matches');
      return;
    }
    
    console.log(`Found ${data.matches.length} live matches:`);
    data.matches.forEach((match, index) => {
      console.log(`${index + 1}. ${match.whitePlayer?.name || 'Unknown'} vs ${match.blackPlayer?.name || 'Bot/Unknown'}`);
      console.log(`   Type: ${match.type}, ID: ${match.id}`);
      console.log(`   Created: ${match.createdAt}`);
    });
    
    if (data.matches.length === 0) {
      console.log('✨ No live matches to clean');
      return;
    }
    
    console.log('\n🔧 These matches will be finished to clean up the WatchPage');
    console.log('Note: This requires authentication, so we\'ll update them directly in database via server...\n');
    
    // Since we need auth for finish endpoint, let's use a different approach
    // We'll create a special cleanup endpoint
    
    console.log('💡 Creating cleanup endpoint call...');
    
    // Call a special cleanup endpoint (we need to add this to the server)
    try {
      const cleanupResponse = await fetch(`${baseUrl}/matches/cleanup-old`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ 
          reason: 'cleanup_old_matches',
          maxAge: 3600000 // 1 hour in milliseconds
        })
      });
      
      if (cleanupResponse.ok) {
        const result = await cleanupResponse.json();
        console.log('✅ Cleanup result:', result);
      } else {
        console.log('⚠️  Cleanup endpoint not available, matches will remain');
        console.log('   You can manually finish them in the game interface');
      }
    } catch (err) {
      console.log('⚠️  Could not call cleanup endpoint:', err.message);
      console.log('   The matches are old and can be manually finished');
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

cleanViaAPI();