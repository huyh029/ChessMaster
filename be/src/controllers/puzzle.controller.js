import puzzleService from '../services/puzzle.service.js';

class PuzzleController {
  // Get puzzles with filtering and pagination
  async getPuzzles(req, res) {
    try {
      const {
        limit = 20,
        page = 1,
        difficulty,
        minRating,
        maxRating,
        themes
      } = req.query;

      const userId = req.user?.id; // From auth middleware

      const options = {
        limit: parseInt(limit),
        page: parseInt(page),
        difficulty,
        minRating: minRating ? parseInt(minRating) : null,
        maxRating: maxRating ? parseInt(maxRating) : null,
        themes,
        userId
      };

      const result = await puzzleService.getPuzzles(options);

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      console.error('Error in getPuzzles:', error.message);
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }

  // Get specific puzzle by ID
  async getPuzzleById(req, res) {
    try {
      const { puzzleId } = req.params;
      const userId = req.user?.id;

      const puzzle = await puzzleService.getPuzzleById(puzzleId, userId);

      res.json({
        success: true,
        data: puzzle
      });
    } catch (error) {
      console.error('Error in getPuzzleById:', error.message);
      res.status(404).json({
        success: false,
        message: error.message
      });
    }
  }

  // Update user puzzle progress
  async updateProgress(req, res) {
    try {
      const { puzzleId } = req.params;
      const userId = req.user?.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
      }

      const { status, timeSpent, hintsUsed } = req.body;

      if (!status || !['solved', 'failed'].includes(status)) {
        return res.status(400).json({
          success: false,
          message: 'Valid status (solved/failed) is required'
        });
      }

      const progress = await puzzleService.updateUserProgress(userId, puzzleId, {
        status,
        timeSpent: timeSpent ? parseInt(timeSpent) : null,
        hintsUsed: hintsUsed ? parseInt(hintsUsed) : 0
      });

      res.json({
        success: true,
        data: progress
      });
    } catch (error) {
      console.error('Error in updateProgress:', error.message);
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }

  // Get user puzzle statistics
  async getUserStats(req, res) {
    try {
      const userId = req.user?.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
      }

      const stats = await puzzleService.getUserStats(userId);

      res.json({
        success: true,
        data: stats
      });
    } catch (error) {
      console.error('Error in getUserStats:', error.message);
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }

  // Get puzzle leaderboard
  async getLeaderboard(req, res) {
    try {
      const { puzzleId } = req.params;
      const { limit = 10 } = req.query;

      const leaderboard = await puzzleService.getPuzzleLeaderboard(
        puzzleId, 
        parseInt(limit)
      );

      res.json({
        success: true,
        data: leaderboard
      });
    } catch (error) {
      console.error('Error in getLeaderboard:', error.message);
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }

  // Get daily puzzle
  async getDailyPuzzle(req, res) {
    try {
      const userId = req.user?.id;
      const puzzle = await puzzleService.getDailyPuzzle();

      // Get user progress if authenticated
      if (userId && puzzle) {
        const puzzleWithProgress = await puzzleService.getPuzzleById(puzzle.puzzleId, userId);
        return res.json({
          success: true,
          data: puzzleWithProgress
        });
      }

      res.json({
        success: true,
        data: puzzle
      });
    } catch (error) {
      console.error('Error in getDailyPuzzle:', error.message);
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }

  // Fetch and cache puzzles from external API (admin endpoint)
  async fetchPuzzles(req, res) {
    try {
      const {
        limit = 50,
        minRating = 800,
        maxRating = 2500,
        themes = '',
        offset = 0
      } = req.body;

      const options = {
        limit: parseInt(limit),
        minRating: parseInt(minRating),
        maxRating: parseInt(maxRating),
        themes,
        offset: parseInt(offset)
      };

      const puzzles = await puzzleService.fetchAndCachePuzzles(options);

      res.json({
        success: true,
        message: `Successfully cached ${puzzles.length} puzzles`,
        data: {
          cached: puzzles.length,
          options
        }
      });
    } catch (error) {
      console.error('Error in fetchPuzzles:', error.message);
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
}

export default new PuzzleController();