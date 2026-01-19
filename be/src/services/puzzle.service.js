import axios from 'axios';
import mongoose from 'mongoose';
import { Puzzle, UserPuzzleProgress } from '../models/puzzle.model.js';

const PUZZLE_API_BASE = 'https://chess-puzzles-api.vercel.app';

class PuzzleService {
  // Fetch puzzles from external API and cache them
  async fetchAndCachePuzzles(options = {}) {
    const {
      limit = 20,
      minRating = 800,
      maxRating = 2500,
      themes = '',
      offset = 0
    } = options;

    try {
      const params = new URLSearchParams({
        limit: limit.toString(),
        min_rating: minRating.toString(),
        max_rating: maxRating.toString(),
        offset: offset.toString()
      });

      if (themes) {
        params.append('themes', themes);
      }

      const response = await axios.get(`${PUZZLE_API_BASE}/puzzles?${params}`);
      const puzzles = response.data;

      // Cache puzzles in database
      const cachedPuzzles = [];
      for (const puzzle of puzzles) {
        try {
          const difficulty = this.calculateDifficulty(puzzle.Rating);
          
          const puzzleDoc = await Puzzle.findOneAndUpdate(
            { puzzleId: puzzle.PuzzleId },
            {
              puzzleId: puzzle.PuzzleId,
              fen: puzzle.FEN,
              moves: puzzle.Moves,
              rating: puzzle.Rating,
              ratingDeviation: puzzle.RatingDeviation || 75,
              popularity: puzzle.Popularity || 0,
              nbPlays: puzzle.NbPlays || 0,
              themes: puzzle.Themes || '',
              gameUrl: puzzle.GameUrl || '',
              openingTags: puzzle.OpeningTags || null,
              difficulty,
              lastUpdated: new Date()
            },
            { 
              upsert: true, 
              new: true,
              setDefaultsOnInsert: true
            }
          );
          
          cachedPuzzles.push(puzzleDoc);
        } catch (error) {
          console.error(`Error caching puzzle ${puzzle.PuzzleId}:`, error.message);
        }
      }

      return cachedPuzzles;
    } catch (error) {
      console.error('Error fetching puzzles from API:', error.message);
      throw new Error('Failed to fetch puzzles from external API');
    }
  }

  // Get puzzles with filtering and pagination
  async getPuzzles(options = {}) {
    const {
      limit = 20,
      page = 1,
      difficulty = null,
      minRating = null,
      maxRating = null,
      themes = null,
      userId = null
    } = options;

    const skip = (page - 1) * limit;
    const query = {};

    // Build query filters
    if (difficulty) {
      query.difficulty = difficulty;
    }

    if (minRating || maxRating) {
      query.rating = {};
      if (minRating) query.rating.$gte = minRating;
      if (maxRating) query.rating.$lte = maxRating;
    }

    if (themes) {
      query.themes = { $regex: themes, $options: 'i' };
    }

    try {
      // Get puzzles from cache first
      let puzzles = await Puzzle.find(query)
        .sort({ rating: 1 })
        .skip(skip)
        .limit(limit)
        .lean();

      // If not enough cached puzzles, fetch from API
      if (puzzles.length < limit) {
        const apiOptions = {
          limit: limit * 2, // Fetch more to ensure we have enough
          minRating: minRating || 800,
          maxRating: maxRating || 2500,
          themes: themes || '',
          offset: 0
        };

        await this.fetchAndCachePuzzles(apiOptions);
        
        // Re-query after caching
        puzzles = await Puzzle.find(query)
          .sort({ rating: 1 })
          .skip(skip)
          .limit(limit)
          .lean();
      }

      // If userId provided, get user progress for these puzzles
      if (userId && puzzles.length > 0) {
        const puzzleIds = puzzles.map(p => p.puzzleId);
        const userProgress = await UserPuzzleProgress.find({
          userId,
          puzzleId: { $in: puzzleIds }
        }).lean();

        const progressMap = {};
        userProgress.forEach(progress => {
          progressMap[progress.puzzleId] = progress;
        });

        puzzles = puzzles.map(puzzle => ({
          ...puzzle,
          userProgress: progressMap[puzzle.puzzleId] || null
        }));
      }

      const total = await Puzzle.countDocuments(query);

      return {
        puzzles,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      console.error('Error getting puzzles:', error.message);
      throw new Error('Failed to get puzzles');
    }
  }

  // Get specific puzzle by ID
  async getPuzzleById(puzzleId, userId = null) {
    try {
      let puzzle = await Puzzle.findOne({ puzzleId }).lean();

      if (!puzzle) {
        // Try to fetch from API
        const response = await axios.get(`${PUZZLE_API_BASE}/puzzle?puzzle_id=${puzzleId}`);
        const apiPuzzle = response.data;

        if (apiPuzzle && apiPuzzle.PuzzleId) {
          const difficulty = this.calculateDifficulty(apiPuzzle.Rating);
          
          puzzle = await Puzzle.create({
            puzzleId: apiPuzzle.PuzzleId,
            fen: apiPuzzle.FEN,
            moves: apiPuzzle.Moves,
            rating: apiPuzzle.Rating,
            ratingDeviation: apiPuzzle.RatingDeviation || 75,
            popularity: apiPuzzle.Popularity || 0,
            nbPlays: apiPuzzle.NbPlays || 0,
            themes: apiPuzzle.Themes || '',
            gameUrl: apiPuzzle.GameUrl || '',
            openingTags: apiPuzzle.OpeningTags || null,
            difficulty
          });
        }
      }

      if (!puzzle) {
        throw new Error('Puzzle not found');
      }

      // Get user progress if userId provided
      if (userId) {
        const userProgress = await UserPuzzleProgress.findOne({
          userId,
          puzzleId: puzzle.puzzleId
        }).lean();

        puzzle.userProgress = userProgress;
      }

      return puzzle;
    } catch (error) {
      console.error('Error getting puzzle by ID:', error.message);
      throw new Error('Failed to get puzzle');
    }
  }

  // Update user puzzle progress
  async updateUserProgress(userId, puzzleId, progressData) {
    const {
      status,
      timeSpent,
      hintsUsed = 0
    } = progressData;

    try {
      const updateData = {
        status,
        $inc: { attempts: 1 },
        lastAttempt: new Date(),
        hintsUsed
      };

      // Update best time if solved and time is better
      if (status === 'solved' && timeSpent) {
        const existingProgress = await UserPuzzleProgress.findOne({
          userId,
          puzzleId
        });

        if (!existingProgress || !existingProgress.bestTime || timeSpent < existingProgress.bestTime) {
          updateData.bestTime = timeSpent;
        }
      }

      const progress = await UserPuzzleProgress.findOneAndUpdate(
        { userId, puzzleId },
        updateData,
        { 
          upsert: true, 
          new: true,
          setDefaultsOnInsert: true
        }
      );

      return progress;
    } catch (error) {
      console.error('Error updating user progress:', error.message);
      throw new Error('Failed to update puzzle progress');
    }
  }

  // Get user puzzle statistics
  async getUserStats(userId) {
    try {
      const stats = await UserPuzzleProgress.aggregate([
        { $match: { userId: mongoose.Types.ObjectId(userId) } },
        {
          $group: {
            _id: null,
            totalAttempts: { $sum: '$attempts' },
            totalSolved: {
              $sum: { $cond: [{ $eq: ['$status', 'solved'] }, 1, 0] }
            },
            totalFailed: {
              $sum: { $cond: [{ $eq: ['$status', 'failed'] }, 1, 0] }
            },
            averageTime: { $avg: '$bestTime' },
            totalHintsUsed: { $sum: '$hintsUsed' }
          }
        }
      ]);

      const result = stats[0] || {
        totalAttempts: 0,
        totalSolved: 0,
        totalFailed: 0,
        averageTime: 0,
        totalHintsUsed: 0
      };

      result.successRate = result.totalAttempts > 0 
        ? (result.totalSolved / result.totalAttempts * 100).toFixed(1)
        : 0;

      return result;
    } catch (error) {
      console.error('Error getting user stats:', error.message);
      throw new Error('Failed to get user statistics');
    }
  }

  // Get puzzle leaderboard for a specific puzzle
  async getPuzzleLeaderboard(puzzleId, limit = 10) {
    try {
      const leaderboard = await UserPuzzleProgress.find({
        puzzleId,
        status: 'solved',
        bestTime: { $exists: true, $ne: null }
      })
      .populate('userId', 'username avatar')
      .sort({ bestTime: 1 })
      .limit(limit)
      .lean();

      return leaderboard.map((entry, index) => ({
        rank: index + 1,
        user: entry.userId,
        time: entry.bestTime,
        attempts: entry.attempts,
        hintsUsed: entry.hintsUsed
      }));
    } catch (error) {
      console.error('Error getting puzzle leaderboard:', error.message);
      throw new Error('Failed to get puzzle leaderboard');
    }
  }

  // Helper method to calculate difficulty based on rating
  calculateDifficulty(rating) {
    if (rating < 1200) return 'Beginner';
    if (rating < 1600) return 'Intermediate';
    if (rating < 2000) return 'Advanced';
    return 'Expert';
  }

  // Get random puzzle for daily challenge
  async getDailyPuzzle() {
    try {
      const today = new Date();
      const seed = today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate();
      
      // Use seed to get consistent daily puzzle
      const count = await Puzzle.countDocuments();
      const skip = seed % count;
      
      const puzzle = await Puzzle.findOne()
        .skip(skip)
        .lean();

      return puzzle;
    } catch (error) {
      console.error('Error getting daily puzzle:', error.message);
      throw new Error('Failed to get daily puzzle');
    }
  }
}

export default new PuzzleService();