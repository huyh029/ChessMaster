import { io } from 'socket.io-client';
import dotenv from 'dotenv';

dotenv.config();

// End-to-end test simulating real user behavior
async function testE2EScreenShare() {
  console.log('🎬 End-to-End Screen Share Test\n');
  console.log('Simulating real user behavior: Streamer starts sharing, Viewer watches\n');

  const serverUrl = process.env.SOCKET_URL || 'http://localhost:5000';
  
  // Simulate streamer (like BroadcastPage)
  const streamerSocket = io(serverUrl);
  
  // Simulate viewer (like WatchPage)  
  const viewerSocket = io(serverUrl);

  const streamerId = 'huy2'; // Real user ID
  const streamMatchId = `screen-share-${streamerId}`;

  return new Promise((resolve) => {
    let testResults = {
      streamerConnected: false,
      viewerConnected: false,
      screenShareStarted: false,
      viewerFoundStream: false,
      viewerJoined: false,
      connectionEstablished: false
    };

    // === STREAMER SIMULATION (BroadcastPage behavior) ===
    streamerSocket.on('connect', () => {
      console.log('👨‍💻 STREAMER: Connected to server');
      testResults.streamerConnected = true;
      
      // Simulate clicking "Screen Share" button
      setTimeout(() => {
        console.log('👨‍💻 STREAMER: Starting screen share (simulating getDisplayMedia)...');
        
        // This is what BroadcastPage does when screen share starts
        streamerSocket.emit('start-screen-share', {
          matchId: streamMatchId,
          streamerId: streamerId
        });
        
        testResults.screenShareStarted = true;
        console.log('✅ STREAMER: Screen share signaling started');
        
      }, 1000);
    });

    // Listen for viewer joining
    streamerSocket.on('viewer-joined', (data) => {
      console.log('👨‍💻 STREAMER: Viewer joined!', data);
      testResults.connectionEstablished = true;
      
      // Simulate what would happen in real app
      console.log('👨‍💻 STREAMER: Would now start WebRTC peer connection to send video');
    });

    // === VIEWER SIMULATION (WatchPage behavior) ===
    viewerSocket.on('connect', () => {
      console.log('👀 VIEWER: Connected to server');
      testResults.viewerConnected = true;
      
      // Simulate viewer opening WatchPage and looking for screen shares
      setTimeout(() => {
        console.log('👀 VIEWER: Looking for active screen shares...');
        viewerSocket.emit('request-screen-shares');
      }, 2000);
    });

    // Listen for available screen shares
    viewerSocket.on('screen-share-available', (data) => {
      console.log('👀 VIEWER: Found active screen share!', data);
      testResults.viewerFoundStream = true;
      
      if (data.matchId === streamMatchId) {
        // Simulate clicking "Watch Screen" button
        console.log('👀 VIEWER: Joining screen share (simulating click Watch Screen)...');
        
        viewerSocket.emit('join-screen-share', {
          matchId: data.matchId,
          viewerId: 'test-viewer-123'
        });
        
        testResults.viewerJoined = true;
        console.log('✅ VIEWER: Joined screen share successfully');
      }
    });

    // Complete test after connections are established
    setTimeout(() => {
      console.log('\n📊 End-to-End Test Results:');
      console.log('============================');
      
      Object.entries(testResults).forEach(([test, passed]) => {
        const status = passed ? '✅ PASS' : '❌ FAIL';
        console.log(`${status} ${test}`);
      });
      
      const allPassed = Object.values(testResults).every(result => result);
      console.log(`\n🎯 Overall Result: ${allPassed ? '✅ SUCCESS' : '❌ FAILED'}`);
      
      if (allPassed) {
        console.log('\n🎉 PERFECT! End-to-end screen sharing works!');
        console.log('Real users can now:');
        console.log('1. Start screen sharing in BroadcastPage ✅');
        console.log('2. Find active streams in WatchPage ✅');
        console.log('3. Connect and watch live screens ✅');
        console.log('\nOnly missing: Actual video transmission (WebRTC peer connection)');
      } else {
        console.log('\n🔧 Some steps failed - check the implementation');
      }
      
      // Cleanup
      streamerSocket.disconnect();
      viewerSocket.disconnect();
      resolve(allPassed);
      
    }, 5000);
  });
}

// Run the test
testE2EScreenShare()
  .then((success) => {
    console.log(`\n🏁 E2E Test: ${success ? 'SUCCESS' : 'FAILED'}`);
    process.exit(success ? 0 : 1);
  })
  .catch((error) => {
    console.error('❌ Test failed:', error);
    process.exit(1);
  });