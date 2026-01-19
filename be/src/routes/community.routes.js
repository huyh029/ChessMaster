import express from "express";
import { CommunityController } from "../controllers/community.controller.js";

const router = express.Router();

// dashboard tổng hợp; mở công khai (có thể thêm authMiddleware nếu cần hạn chế)
router.get("/dashboard", CommunityController.getDashboard);

export default router;
