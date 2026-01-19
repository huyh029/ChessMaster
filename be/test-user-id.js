// Quick test to check what user ID is being sent
import { io } from 'socket.io-client';
import dotenv from 'dotenv';

dotenv.config();

async function testUserId() {
  console.log('🔍 Testing User ID in Screen Share\n');

  const serverUrl = process.env.SOCKET_URL || 'http://localhost:5000';
  const socket = io(serverUrl);

  socket.on('connect', () => {
    console.log('✅ Connected to server');
    
    // Test with different user IDs
    const testUserIds = [
      'huy2',
      'test-user-123',
      'anonymous'
    ];
    
    testUserIds.forEach((userId, index) => {
      setTimeout(() => {
        const matchId = `screen-share-${userId}`;
        console.log(`\n📡 Test ${index + 1}: Starting screen share`);
        console.log(`   User ID: ${userId}`);
        console.log(`   Match ID: ${matchId}`);
        
        socket.emit('start-screen-share', {
          matchId: matchId,
          streamerId: userId
        });
        
        // Stop after a moment
        setTimeout(() => {
          socket.emit('stop-screen-share', {
            matchId: matchId
          });
          console.log(`   ✅ Stopped screen share for ${userId}`);
        }, 1000);
        
      }, index * 2000);
    });
    
    // Disconnect after all tests
    setTimeout(() => {
      socket.disconnect();
      console.log('\n🏁 Test completed');
      process.exit(0);
    }, 8000);
  });

  socket.on('connect_error', (error) => {
    console.error('❌ Connection error:', error);
    process.exit(1);
  });
}

testUserId();