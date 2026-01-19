import { io } from 'socket.io-client';
import dotenv from 'dotenv';

dotenv.config();

// Test the actual screen share connection between streamer and viewer
async function testScreenShareConnection() {
  console.log('🎬 Testing Screen Share Connection\n');

  const serverUrl = process.env.SOCKET_URL || 'http://localhost:5000';
  console.log(`📡 Connecting to server: ${serverUrl}`);

  // Create streamer socket
  const streamerSocket = io(serverUrl);
  
  // Create viewer socket
  const viewerSocket = io(serverUrl);

  const userId = 'test-user-123';
  const streamMatchId = `screen-share-${userId}`;

  return new Promise((resolve) => {
    let streamerConnected = false;
    let viewerConnected = false;
    let connectionEstablished = false;

    // Streamer setup
    streamerSocket.on('connect', () => {
      console.log('✅ Streamer connected:', streamerSocket.id);
      streamerConnected = true;
      
      if (viewerConnected) {
        startTest();
      }
    });

    // Viewer setup
    viewerSocket.on('connect', () => {
      console.log('✅ Viewer connected:', viewerSocket.id);
      viewerConnected = true;
      
      if (streamerConnected) {
        startTest();
      }
    });

    function startTest() {
      console.log('\n🎬 Starting connection test...\n');

      // Step 1: Streamer starts screen share
      console.log('Step 1: Streamer starting screen share...');
      streamerSocket.emit('start-screen-share', {
        matchId: streamMatchId,
        streamerId: userId
      });

      // Step 2: Viewer listens for screen share availability
      viewerSocket.on('screen-share-available', (data) => {
        console.log('✅ Step 2: Viewer received screen share notification:', data);
        
        if (data.matchId === streamMatchId) {
          // Step 3: Viewer joins the screen share
          console.log('Step 3: Viewer joining screen share...');
          viewerSocket.emit('join-screen-share', {
            matchId: streamMatchId,
            viewerId: 'test-viewer-456'
          });
        }
      });

      // Step 4: Streamer receives viewer joined notification
      streamerSocket.on('viewer-joined', (data) => {
        console.log('✅ Step 4: Streamer received viewer joined:', data);
        
        if (data.matchId === streamMatchId) {
          connectionEstablished = true;
          console.log('\n🎉 CONNECTION ESTABLISHED SUCCESSFULLY!');
          console.log('- Streamer and viewer are connected');
          console.log('- Match ID:', streamMatchId);
          console.log('- Viewer count:', data.viewerCount);
          
          // Test complete
          setTimeout(() => {
            cleanup();
          }, 1000);
        }
      });

      // Step 5: Viewer requests available screen shares
      setTimeout(() => {
        console.log('Step 5: Viewer requesting available screen shares...');
        viewerSocket.emit('request-screen-shares');
      }, 500);
    }

    function cleanup() {
      console.log('\n🧹 Cleaning up...');
      
      streamerSocket.emit('stop-screen-share', {
        matchId: streamMatchId
      });
      
      setTimeout(() => {
        streamerSocket.disconnect();
        viewerSocket.disconnect();
        
        console.log('\n📊 Test Results:');
        console.log('================');
        console.log(`Connection Established: ${connectionEstablished ? '✅ YES' : '❌ NO'}`);
        console.log(`Match ID Used: ${streamMatchId}`);
        
        if (connectionEstablished) {
          console.log('\n🎯 The screen share connection is working!');
          console.log('Now the frontend just needs to transmit the actual video stream.');
        } else {
          console.log('\n🔧 Connection failed - check WebRTC handler implementation.');
        }
        
        resolve(connectionEstablished);
      }, 500);
    }

    // Timeout after 10 seconds
    setTimeout(() => {
      if (!connectionEstablished) {
        console.log('\n⏰ Test timeout - connection not established');
        cleanup();
      }
    }, 10000);
  });
}

// Run the test
testScreenShareConnection()
  .then((success) => {
    console.log(`\n🏁 Test completed: ${success ? 'SUCCESS' : 'FAILED'}`);
    process.exit(success ? 0 : 1);
  })
  .catch((error) => {
    console.error('❌ Test failed:', error);
    process.exit(1);
  });