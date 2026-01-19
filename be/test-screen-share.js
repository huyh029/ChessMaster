import { io } from 'socket.io-client';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Test WebRTC screen sharing functionality
async function testScreenShare() {
  console.log('🧪 Testing WebRTC Screen Share Functionality\n');

  const serverUrl = process.env.SOCKET_URL || 'http://localhost:5000';
  console.log(`📡 Connecting to server: ${serverUrl}`);

  // Create streamer socket
  const streamerSocket = io(serverUrl, {
    transports: ['websocket', 'polling']
  });

  // Create viewer socket  
  const viewerSocket = io(serverUrl, {
    transports: ['websocket', 'polling']
  });

  const testMatchId = 'test-match-123';
  const streamerId = 'streamer-456';
  const viewerId = 'viewer-789';

  return new Promise((resolve) => {
    let streamerConnected = false;
    let viewerConnected = false;
    let testResults = {
      streamerConnection: false,
      viewerConnection: false,
      screenShareStart: false,
      viewerJoin: false,
      webrtcSignaling: false,
      screenShareStop: false
    };

    // Streamer connection
    streamerSocket.on('connect', () => {
      console.log('✅ Streamer connected:', streamerSocket.id);
      streamerConnected = true;
      testResults.streamerConnection = true;
      
      if (viewerConnected) {
        startTests();
      }
    });

    // Viewer connection
    viewerSocket.on('connect', () => {
      console.log('✅ Viewer connected:', viewerSocket.id);
      viewerConnected = true;
      testResults.viewerConnection = true;
      
      if (streamerConnected) {
        startTests();
      }
    });

    function startTests() {
      console.log('\n🎬 Starting screen share tests...\n');

      // Test 1: Start screen share
      console.log('Test 1: Starting screen share...');
      streamerSocket.emit('start-screen-share', {
        matchId: testMatchId,
        streamerId: streamerId
      });

      // Listen for screen share available notification
      viewerSocket.on('screen-share-available', (data) => {
        console.log('✅ Screen share available notification received:', data);
        testResults.screenShareStart = true;
        
        // Test 2: Viewer joins screen share
        setTimeout(() => {
          console.log('\nTest 2: Viewer joining screen share...');
          viewerSocket.emit('join-screen-share', {
            matchId: testMatchId,
            viewerId: viewerId
          });
        }, 500);
      });

      // Listen for viewer joined notification
      streamerSocket.on('viewer-joined', (data) => {
        console.log('✅ Viewer joined notification received:', data);
        testResults.viewerJoin = true;
        
        // Test 3: WebRTC signaling
        setTimeout(() => {
          console.log('\nTest 3: Testing WebRTC signaling...');
          
          // Mock WebRTC offer
          streamerSocket.emit('webrtc-offer', {
            matchId: testMatchId,
            offer: { type: 'offer', sdp: 'mock-sdp-offer' },
            targetId: viewerSocket.id
          });
        }, 500);
      });

      // Listen for WebRTC offer
      viewerSocket.on('webrtc-offer', (data) => {
        console.log('✅ WebRTC offer received:', data);
        
        // Send mock answer
        viewerSocket.emit('webrtc-answer', {
          matchId: testMatchId,
          answer: { type: 'answer', sdp: 'mock-sdp-answer' },
          targetId: data.fromId
        });
      });

      // Listen for WebRTC answer
      streamerSocket.on('webrtc-answer', (data) => {
        console.log('✅ WebRTC answer received:', data);
        testResults.webrtcSignaling = true;
        
        // Test 4: Stop screen share
        setTimeout(() => {
          console.log('\nTest 4: Stopping screen share...');
          streamerSocket.emit('stop-screen-share', {
            matchId: testMatchId
          });
        }, 500);
      });

      // Listen for screen share stopped
      viewerSocket.on('screen-share-stopped', (data) => {
        console.log('✅ Screen share stopped notification received:', data);
        testResults.screenShareStop = true;
        
        // Complete tests
        setTimeout(() => {
          completeTests();
        }, 500);
      });
    }

    function completeTests() {
      console.log('\n📊 Test Results:');
      console.log('================');
      
      Object.entries(testResults).forEach(([test, passed]) => {
        const status = passed ? '✅ PASS' : '❌ FAIL';
        console.log(`${status} ${test}`);
      });
      
      const allPassed = Object.values(testResults).every(result => result);
      console.log(`\n🎯 Overall Result: ${allPassed ? '✅ ALL TESTS PASSED' : '❌ SOME TESTS FAILED'}`);
      
      if (allPassed) {
        console.log('\n🎉 WebRTC screen sharing is working correctly!');
        console.log('The issue might be in the frontend implementation or browser permissions.');
      } else {
        console.log('\n🔧 WebRTC screen sharing has issues that need to be fixed.');
      }
      
      // Cleanup
      streamerSocket.disconnect();
      viewerSocket.disconnect();
      resolve(testResults);
    }

    // Handle connection errors
    streamerSocket.on('connect_error', (error) => {
      console.error('❌ Streamer connection error:', error.message);
    });

    viewerSocket.on('connect_error', (error) => {
      console.error('❌ Viewer connection error:', error.message);
    });

    // Timeout after 10 seconds
    setTimeout(() => {
      console.log('\n⏰ Test timeout - completing with current results');
      completeTests();
    }, 10000);
  });
}

// Run the test
testScreenShare()
  .then(() => {
    console.log('\n🏁 Screen share test completed');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Test failed:', error);
    process.exit(1);
  });