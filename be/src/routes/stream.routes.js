import express from "express";
import { StreamController } from "../controllers/stream.controller.js";
import authMiddleware from "../middlewares/auth.js";

const router = express.Router();

router.get("/", StreamController.list);
router.post("/start", authMiddleware, StreamController.start);
router.post("/stop", authMiddleware, StreamController.stop);

export default router;
