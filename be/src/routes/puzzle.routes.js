import express from 'express';
import puzzleController from '../controllers/puzzle.controller.js';
import { authenticateToken, optionalAuth } from '../middleware/auth.middleware.js';

const router = express.Router();

// Public routes (no auth required)
router.get('/puzzles', optionalAuth, puzzleController.getPuzzles);
router.get('/puzzle/:puzzleId', optionalAuth, puzzleController.getPuzzleById);
router.get('/daily', optionalAuth, puzzleController.getDailyPuzzle);
router.get('/leaderboard/:puzzleId', puzzleController.getLeaderboard);

// Protected routes (auth required)
router.post('/puzzle/:puzzleId/progress', authenticateToken, puzzleController.updateProgress);
router.get('/stats', authenticateToken, puzzleController.getUserStats);

// Admin routes (for caching puzzles)
router.post('/fetch', authenticateToken, puzzleController.fetchPuzzles);

export default router;