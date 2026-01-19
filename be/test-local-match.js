// Test script để kiểm tra local match và add move
import mongoose from 'mongoose';
import { BatchService } from './src/services/batch.service.js';
import { MatchService } from './src/services/match.service.js';

// Connect to MongoDB
await mongoose.connect('mongodb://localhost:27017/chess-master');

console.log('Connected to MongoDB');

try {
  // Tạo một local match test
  const testPlayerId = new mongoose.Types.ObjectId();
  console.log('Test Player ID:', testPlayerId.toString());

  // Tạo local match
  const batch = await MatchService.createLocalMatch({
    hostPlayerId: testPlayerId,
    timeLimit: 10
  });

  console.log('Created local match:', {
    batchId: batch._id.toString(),
    type: batch.type,
    whitePlayerId: batch.whitePlayerId?.toString(),
    blackPlayerId: batch.blackPlayerId?.toString(),
    status: batch.status,
    currentTurn: batch.currentTurn
  });

  // Test thêm một số moves
  const testMoves = [
    {
      from: { row: 6, col: 4 }, // e2
      to: { row: 4, col: 4 },   // e4
      piece: 'pawn',
      color: 'white'
    },
    {
      from: { row: 1, col: 4 }, // e7
      to: { row: 3, col: 4 },   // e5
      piece: 'pawn',
      color: 'black'
    },
    {
      from: { row: 7, col: 6 }, // g1
      to: { row: 5, col: 5 },   // f3
      piece: 'knight',
      color: 'white'
    }
  ];

  for (let i = 0; i < testMoves.length; i++) {
    const move = testMoves[i];
    console.log(`\nAdding move ${i + 1}:`, move);
    
    try {
      const updatedBatch = await BatchService.addMove(batch._id, move, testPlayerId.toString());
      console.log(`Move ${i + 1} added successfully. Total moves:`, updatedBatch.moves.length);
    } catch (error) {
      console.error(`Failed to add move ${i + 1}:`, error.message);
    }
  }

  // Kiểm tra final state
  const finalBatch = await BatchService.getBatchById(batch._id);
  console.log('\nFinal batch state:', {
    batchId: finalBatch._id.toString(),
    totalMoves: finalBatch.moves.length,
    moves: finalBatch.moves.map(m => ({
      moveNumber: m.moveNumber,
      color: m.color,
      piece: m.piece,
      from: m.from,
      to: m.to
    }))
  });

} catch (error) {
  console.error('Test failed:', error);
} finally {
  await mongoose.disconnect();
  console.log('Disconnected from MongoDB');
}