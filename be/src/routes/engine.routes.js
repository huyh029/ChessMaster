import express from "express";
import { EngineController } from "../controllers/engine.controller.js";
import authMiddleware from "../middlewares/auth.js";

const router = express.Router();

router.post("/best-move", authMiddleware, EngineController.getBestMove);

// Public endpoint for puzzles (no auth required)
router.post("/puzzle-move", EngineController.getPuzzleMove);

export default router;
