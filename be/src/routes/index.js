import express from "express";
import authRoutes from "./auth.routes.js";
import batchRoutes from "./batch.routes.js";
import matchRoutes from "./match.routes.js";
import roomRoutes from "./room.routes.js";
import queueRoutes from "./queue.routes.js";
import leaderboardRoutes from "./leaderboard.routes.js";
import friendRoutes from "./friend.routes.js";
import playerRoutes from "./player.routes.js";
import engineRoutes from "./engine.routes.js";
import communityRoutes from "./community.routes.js";
import streamRoutes from "./stream.routes.js";
import notificationRoutes from "./notification.routes.js";
import chatbotRoutes from "./chatbot.routes.js";
import puzzleRoutes from "./puzzle.routes.js";

const router = express.Router();

router.use("/auth", authRoutes);
router.use("/batch", batchRoutes);
router.use("/matches", matchRoutes);
router.use("/rooms", roomRoutes);
router.use("/queue", queueRoutes);
router.use("/leaderboard", leaderboardRoutes);
router.use("/friends", friendRoutes);
router.use("/players", playerRoutes);
router.use("/engine", engineRoutes);
router.use("/community", communityRoutes);
router.use("/streams", streamRoutes);
router.use("/notifications", notificationRoutes);
router.use("/chatbot", chatbotRoutes);
router.use("/puzzles", puzzleRoutes);

export default router;
