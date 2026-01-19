import express from "express";
import authMiddleware from "../middlewares/auth.js";
import LeaderboardController from "../controllers/leaderboard.controller.js";

const router = express.Router();

// Get all leaderboards (all time controls)
router.get("/", LeaderboardController.getAllLeaderboards);

// Get leaderboard for specific time control
router.get("/:timeControl", LeaderboardController.getLeaderboardByTimeControl);

// Get current player's ranking in specific time control (requires auth)
router.get("/:timeControl/my-ranking", authMiddleware, LeaderboardController.getPlayerRanking);

// Get current player's rankings across all time controls (requires auth)
router.get("/me/all-rankings", authMiddleware, LeaderboardController.getPlayerAllRankings);

export default router;