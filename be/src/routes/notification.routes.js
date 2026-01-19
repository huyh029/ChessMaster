import express from "express";
import NotificationController from "../controllers/notification.controller.js";
import authMiddleware from "../middlewares/auth.js";

const router = express.Router();

// Notification routes
router.get("/", authMiddleware, NotificationController.getNotifications);
router.get("/unread-count", authMiddleware, NotificationController.getUnreadCount);
router.put("/:notificationId/read", authMiddleware, NotificationController.markAsRead);
router.put("/mark-all-read", authMiddleware, NotificationController.markAllAsRead);
router.delete("/:notificationId", authMiddleware, NotificationController.deleteNotification);

// Friend request routes
router.post("/friend-request", authMiddleware, NotificationController.sendFriendRequest);
router.put("/friend-request/:friendshipId", authMiddleware, NotificationController.respondToFriendRequest);
router.get("/friends", authMiddleware, NotificationController.getFriends);
router.get("/pending-requests", authMiddleware, NotificationController.getPendingRequests);

export default router;