import { io } from 'socket.io-client';
import dotenv from 'dotenv';

dotenv.config();

// Test WatchPage screen share detection
async function testWatchDetection() {
  console.log('👀 Testing WatchPage Screen Share Detection\n');

  const serverUrl = process.env.SOCKET_URL || 'http://localhost:5000';
  
  // Simulate streamer
  const streamerSocket = io(serverUrl);
  
  // Simulate WatchPage detection
  const watchSocket = io(serverUrl);

  const userId = 'huy2';
  const streamMatchId = `screen-share-${userId}`;

  return new Promise((resolve) => {
    let detectionWorking = false;

    // === STREAMER SIMULATION ===
    streamerSocket.on('connect', () => {
      console.log('📡 STREAMER: Connected');
      
      // Start screen share after delay
      setTimeout(() => {
        console.log('📡 STREAMER: Starting screen share...');
        streamerSocket.emit('start-screen-share', {
          matchId: streamMatchId,
          streamerId: userId
        });
      }, 1000);
    });

    // === WATCH PAGE SIMULATION ===
    watchSocket.on('connect', () => {
      console.log('👀 WATCH PAGE: Connected');
      
      // Request screen shares (like WatchPage does)
      setTimeout(() => {
        console.log('👀 WATCH PAGE: Requesting active screen shares...');
        watchSocket.emit('request-screen-shares');
      }, 2000);
    });

    // Listen for screen share detection
    watchSocket.on('screen-share-available', (data) => {
      console.log('✅ WATCH PAGE: Detected active screen share!', data);
      
      if (data.matchId === streamMatchId && data.streamerId === userId) {
        detectionWorking = true;
        console.log('🎉 PERFECT! WatchPage can detect active screen shares!');
        
        // Test stopping
        setTimeout(() => {
          console.log('\n📡 STREAMER: Stopping screen share...');
          streamerSocket.emit('stop-screen-share', {
            matchId: streamMatchId
          });
        }, 1000);
      }
    });

    // Listen for screen share stopped
    watchSocket.on('screen-share-stopped', (data) => {
      console.log('✅ WATCH PAGE: Detected screen share stopped!', data);
      
      // Complete test
      setTimeout(() => {
        console.log('\n📊 Detection Test Results:');
        console.log('==========================');
        console.log(`Screen Share Detection: ${detectionWorking ? '✅ WORKING' : '❌ FAILED'}`);
        console.log(`Match ID: ${streamMatchId}`);
        console.log(`Streamer ID: ${userId}`);
        
        if (detectionWorking) {
          console.log('\n🎯 WatchPage will now automatically show active screen shares!');
          console.log('Users will see "Active Screen Share" section when someone is streaming.');
        } else {
          console.log('\n🔧 Detection failed - check WebRTC handler implementation.');
        }
        
        // Cleanup
        streamerSocket.disconnect();
        watchSocket.disconnect();
        resolve(detectionWorking);
      }, 500);
    });

    // Timeout
    setTimeout(() => {
      if (!detectionWorking) {
        console.log('\n⏰ Detection test timeout');
        streamerSocket.disconnect();
        watchSocket.disconnect();
        resolve(false);
      }
    }, 8000);
  });
}

// Run the test
testWatchDetection()
  .then((success) => {
    console.log(`\n🏁 Detection Test: ${success ? 'SUCCESS' : 'FAILED'}`);
    process.exit(success ? 0 : 1);
  })
  .catch((error) => {
    console.error('❌ Test failed:', error);
    process.exit(1);
  });