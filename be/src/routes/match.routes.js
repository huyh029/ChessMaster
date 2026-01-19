import express from "express";
import { MatchController } from "../controllers/match.controller.js";
import authMiddleware from "../middlewares/auth.js";

const router = express.Router();

router.post("/bot", authMiddleware, MatchController.createBotMatch);
router.post("/local", authMiddleware, MatchController.createLocalMatch);
router.post("/:batchId/finish", authMiddleware, MatchController.finishMatch);
router.get("/history", authMiddleware, MatchController.getHistory);
router.get("/live", MatchController.getLiveMatches); // Public endpoint - no auth needed
router.get("/test-live", async (req, res) => {
  try {
    const Batch = (await import("../models/batch.model.js")).default;
    const matches = await Batch.find({ status: "playing" }).limit(5);
    res.json({ 
      success: true, 
      count: matches.length,
      matches: matches.map(m => ({ id: m._id, status: m.status, type: m.type }))
    });
  } catch (err) {
    res.json({ success: false, error: err.message });
  }
});
router.get("/:batchId/analysis", authMiddleware, MatchController.analyzeMatch);
router.get("/:batchId/detail", authMiddleware, MatchController.getMatchDetail);
router.get("/:batchId", authMiddleware, MatchController.getMatch);

// Cleanup endpoint for old matches
router.post("/cleanup-old", async (req, res) => {
  try {
    const { maxAge = 3600000 } = req.body; // Default 1 hour
    const cutoffDate = new Date(Date.now() - maxAge);
    
    const Batch = (await import("../models/batch.model.js")).default;
    
    // Find old playing matches
    const oldMatches = await Batch.find({
      status: "playing",
      createdAt: { $lt: cutoffDate }
    });
    
    console.log(`Found ${oldMatches.length} old matches to cleanup`);
    
    // Finish them as draws
    const updateResult = await Batch.updateMany(
      {
        status: "playing",
        createdAt: { $lt: cutoffDate }
      },
      {
        status: "finished",
        finishedReason: "cleanup_old",
        winnerId: null,
        updatedAt: new Date()
      }
    );
    
    res.json({
      success: true,
      message: `Cleaned up ${updateResult.modifiedCount} old matches`,
      modifiedCount: updateResult.modifiedCount
    });
    
  } catch (error) {
    console.error("Cleanup error:", error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Get active screen shares
router.get("/screen-shares", async (req, res) => {
  try {
    // Get WebRTC handler stats from socket server
    const { getIO } = await import("../socket/index.js");
    const io = getIO();
    
    // Access WebRTC handler stats (we need to expose this)
    const stats = {
      activeStreams: 0,
      streams: []
    };
    
    // For now, return basic info
    // In a real implementation, we'd get this from the WebRTC handler
    res.json({
      success: true,
      stats
    });
    
  } catch (error) {
    console.error("Screen shares error:", error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

export default router;
