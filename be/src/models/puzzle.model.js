import mongoose from 'mongoose';

const puzzleSchema = new mongoose.Schema({
  puzzleId: {
    type: String,
    required: true,
    unique: true
  },
  fen: {
    type: String,
    required: true
  },
  moves: {
    type: String,
    required: true
  },
  rating: {
    type: Number,
    required: true
  },
  ratingDeviation: {
    type: Number,
    default: 75
  },
  popularity: {
    type: Number,
    default: 0
  },
  nbPlays: {
    type: Number,
    default: 0
  },
  themes: {
    type: String,
    default: ''
  },
  gameUrl: {
    type: String,
    default: ''
  },
  openingTags: {
    type: String,
    default: null
  },
  difficulty: {
    type: String,
    enum: ['Beginner', 'Intermediate', 'Advanced', 'Expert'],
    default: 'Intermediate'
  },
  // Cache timestamp for API data
  lastUpdated: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index for efficient queries
puzzleSchema.index({ rating: 1 });
puzzleSchema.index({ themes: 1 });
puzzleSchema.index({ difficulty: 1 });
puzzleSchema.index({ puzzleId: 1 });

// User puzzle progress tracking
const userPuzzleProgressSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  puzzleId: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['unsolved', 'solved', 'failed'],
    default: 'unsolved'
  },
  attempts: {
    type: Number,
    default: 0
  },
  bestTime: {
    type: Number, // in seconds
    default: null
  },
  lastAttempt: {
    type: Date,
    default: Date.now
  },
  hintsUsed: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Compound index for user puzzle tracking
userPuzzleProgressSchema.index({ userId: 1, puzzleId: 1 }, { unique: true });

export const Puzzle = mongoose.model('Puzzle', puzzleSchema);
export const UserPuzzleProgress = mongoose.model('UserPuzzleProgress', userPuzzleProgressSchema);