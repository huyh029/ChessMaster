import express from "express";
import ChatbotController from "../controllers/chatbot.controller.js";
import authMiddleware from "../middlewares/auth.js";

const router = express.Router();

// Chat routes
router.post("/message", authMiddleware, ChatbotController.sendMessage);
router.get("/history", authMiddleware, ChatbotController.getChatHistory);
router.post("/start-session", authMiddleware, ChatbotController.startSession);
router.get("/quick-help", ChatbotController.getQuickHelp); // Public endpoint

// Admin routes
router.post("/cleanup", authMiddleware, ChatbotController.cleanupSessions);
router.get("/test-ai", ChatbotController.testAIProviders); // Public endpoint for testing

export default router;