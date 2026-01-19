// Script để kiểm tra users trong database
import mongoose from 'mongoose';
import Player from './src/models/player.model.js';

// Connect to MongoDB
await mongoose.connect('mongodb://localhost:27017/chess-master');

console.log('Connected to MongoDB');

try {
  // Lấy tất cả users
  const users = await Player.find({}).select('_id name email matchHistory').limit(10);
  
  console.log('Total users found:', users.length);
  
  users.forEach((user, index) => {
    console.log(`\nUser ${index + 1}:`);
    console.log('  ID:', user._id.toString());
    console.log('  Name:', user.name || 'No name');
    console.log('  Email:', user.email || 'No email');
    console.log('  Match History Length:', user.matchHistory?.length || 0);
    
    if (user.matchHistory && user.matchHistory.length > 0) {
      console.log('  Recent matches:');
      user.matchHistory.slice(0, 3).forEach((match, i) => {
        console.log(`    ${i + 1}. BatchId: ${match.batchId}, Result: ${match.result}, Mode: ${match.mode}`);
      });
    }
  });

  // Kiểm tra user cụ thể
  const specificUser = await Player.findById('6943caf046dca9ed87fbc1c4');
  if (specificUser) {
    console.log('\nSpecific user 6943caf046dca9ed87fbc1c4:');
    console.log('  Name:', specificUser.name);
    console.log('  Email:', specificUser.email);
    console.log('  Match History Length:', specificUser.matchHistory?.length || 0);
  } else {
    console.log('\nUser 6943caf046dca9ed87fbc1c4 not found');
  }

} catch (error) {
  console.error('Error:', error);
} finally {
  await mongoose.disconnect();
  console.log('Disconnected from MongoDB');
}