import express from "express";
import authMiddleware from "../middlewares/auth.js";
import PlayerController from "../controllers/player.controller.js";

const router = express.Router();

router.get("/me", authMiddleware, PlayerController.getProfile);

// Avatar routes
router.get("/avatar/options", authMiddleware, PlayerController.getAvatarOptions);
router.put("/avatar", authMiddleware, PlayerController.updateAvatar);
router.post("/avatar/generate", authMiddleware, PlayerController.generateNewAvatar);
router.delete("/avatar", authMiddleware, PlayerController.resetToDefaultAvatar);

export default router;
