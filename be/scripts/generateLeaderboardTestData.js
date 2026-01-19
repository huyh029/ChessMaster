import mongoose from 'mongoose';
import Player from '../src/models/player.model.js';
import { generateRandomAvatar } from '../src/utils/avatarGenerator.js';

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/chess-master";

const timeControls = ['bullet', 'blitz', 'rapid', 'classical', 'unlimited'];
const timeControlLimits = {
  bullet: 1,
  blitz: 3,
  rapid: 5,
  classical: 15,
  unlimited: -1
};

const sampleNames = [
  'Magnus Carlsen', 'Hikaru Nakamura', 'Fabiano Caruana', 'Ding Liren', 'Ian Nepomniachtchi',
  'Anish Giri', 'Wesley So', 'Maxime Vachier-Lagrave', 'Levon Aronian', 'Teimour Radjabov',
  'Alexander Grischuk', 'Sergey Karjakin', 'Vladimir Kramnik', 'Viswanathan Anand', 'Garry Kasparov',
  'Bobby Fischer', 'Anatoly Karpov', 'Jose Capablanca', 'Emanuel Lasker', 'Wilhelm Steinitz',
  'Mikhail Tal', 'Tigran Petrosian', 'Boris Spassky', 'Vasily Smyslov', 'Mikhail Botvinnik',
  'Alexander Alekhine', 'Paul Morphy', 'Adolf Anderssen', 'Howard Staunton', 'François Philidor'
];

async function generateTestData() {
  try {
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    console.log('🧹 Cleaning existing test data...');
    // Remove existing test players (those with test emails)
    await Player.deleteMany({ email: /test-leaderboard-/ });

    console.log('🎲 Generating test players...');
    const players = [];

    for (let i = 0; i < 30; i++) {
      const name = sampleNames[i % sampleNames.length] + (i >= sampleNames.length ? ` ${Math.floor(i / sampleNames.length) + 1}` : '');
      const email = `test-leaderboard-${i + 1}@example.com`;
      
      const player = new Player({
        name,
        email,
        password: 'hashedpassword123', // In real app, this would be properly hashed
        avatar: generateRandomAvatar(`test-${i}`, name),
        ratings: {}
      });

      // Generate ratings for each time control
      for (const timeControl of timeControls) {
        const baseRating = 1200 + Math.random() * 800; // Rating between 1200-2000
        const gamesPlayed = Math.floor(Math.random() * 20) + 1; // 1-21 games
        const wins = Math.floor(gamesPlayed * (0.3 + Math.random() * 0.4)); // 30-70% win rate
        const losses = Math.floor((gamesPlayed - wins) * (0.5 + Math.random() * 0.5)); // Rest split between losses and draws
        const draws = gamesPlayed - wins - losses;

        player.ratings[timeControl] = {
          rating: Math.round(baseRating),
          ratingDeviation: 50 + Math.random() * 100, // RD between 50-150
          ratingVolatility: 0.04 + Math.random() * 0.04, // Volatility between 0.04-0.08
          gamesPlayed,
          wins,
          losses,
          draws,
          lastPlayed: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000), // Within last 30 days
          rank: `Glicko-2 ${Math.round(baseRating)} (RD ${Math.round(50 + Math.random() * 100)})`
        };
      }

      players.push(player);
    }

    console.log('💾 Saving players to database...');
    await Player.insertMany(players);

    console.log('📊 Generating statistics...');
    for (const timeControl of timeControls) {
      const count = await Player.countDocuments({
        [`ratings.${timeControl}.gamesPlayed`]: { $gte: 1 }
      });
      console.log(`${timeControl}: ${count} qualified players`);
    }

    console.log('✅ Test data generation completed!');
    console.log('🎯 You can now test the leaderboard APIs');

  } catch (error) {
    console.error('❌ Error generating test data:', error);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

// Run the script
generateTestData();