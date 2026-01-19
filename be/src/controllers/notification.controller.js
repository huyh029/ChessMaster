import NotificationService from "../services/notification.service.js";

export class NotificationController {
  // Get user notifications
  static async getNotifications(req, res) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ success: false, message: "Authentication required" });
      }

      const { page = "1", limit = "20", unreadOnly = "false" } = req.query;
      
      const result = await NotificationService.getNotifications(userId, {
        page: parseInt(page),
        limit: parseInt(limit),
        unreadOnly: unreadOnly === "true"
      });

      return res.json({ success: true, ...result });
    } catch (error) {
      console.error("GET_NOTIFICATIONS_ERROR:", error);
      return res.status(400).json({ success: false, message: error.message });
    }
  }

  // Mark notification as read
  static async markAsRead(req, res) {
    try {
      const userId = req.user?.id;
      const { notificationId } = req.params;

      if (!userId) {
        return res.status(401).json({ success: false, message: "Authentication required" });
      }

      const notification = await NotificationService.markAsRead(notificationId, userId);
      return res.json({ success: true, notification });
    } catch (error) {
      console.error("MARK_READ_ERROR:", error);
      return res.status(400).json({ success: false, message: error.message });
    }
  }

  // Mark all notifications as read
  static async markAllAsRead(req, res) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ success: false, message: "Authentication required" });
      }

      const result = await NotificationService.markAllAsRead(userId);
      return res.json({ success: true, ...result });
    } catch (error) {
      console.error("MARK_ALL_READ_ERROR:", error);
      return res.status(400).json({ success: false, message: error.message });
    }
  }

  // Delete notification
  static async deleteNotification(req, res) {
    try {
      const userId = req.user?.id;
      const { notificationId } = req.params;

      if (!userId) {
        return res.status(401).json({ success: false, message: "Authentication required" });
      }

      const notification = await NotificationService.deleteNotification(notificationId, userId);
      return res.json({ success: true, notification });
    } catch (error) {
      console.error("DELETE_NOTIFICATION_ERROR:", error);
      return res.status(400).json({ success: false, message: error.message });
    }
  }

  // Send friend request
  static async sendFriendRequest(req, res) {
    try {
      const requesterId = req.user?.id;
      const { recipientId, message = "" } = req.body;

      if (!requesterId) {
        return res.status(401).json({ success: false, message: "Authentication required" });
      }

      if (!recipientId) {
        return res.status(400).json({ success: false, message: "Recipient ID required" });
      }

      const friendship = await NotificationService.sendFriendRequest(requesterId, recipientId, message);
      return res.json({ success: true, friendship });
    } catch (error) {
      console.error("SEND_FRIEND_REQUEST_ERROR:", error);
      return res.status(400).json({ success: false, message: error.message });
    }
  }

  // Respond to friend request
  static async respondToFriendRequest(req, res) {
    try {
      const userId = req.user?.id;
      const { friendshipId } = req.params;
      const { action } = req.body;

      if (!userId) {
        return res.status(401).json({ success: false, message: "Authentication required" });
      }

      if (!["accept", "decline"].includes(action)) {
        return res.status(400).json({ success: false, message: "Invalid action" });
      }

      const friendship = await NotificationService.respondToFriendRequest(friendshipId, userId, action);
      return res.json({ success: true, friendship });
    } catch (error) {
      console.error("RESPOND_FRIEND_REQUEST_ERROR:", error);
      return res.status(400).json({ success: false, message: error.message });
    }
  }

  // Get user's friends
  static async getFriends(req, res) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ success: false, message: "Authentication required" });
      }

      const friends = await NotificationService.getFriends(userId);
      return res.json({ success: true, friends });
    } catch (error) {
      console.error("GET_FRIENDS_ERROR:", error);
      return res.status(400).json({ success: false, message: error.message });
    }
  }

  // Get pending friend requests
  static async getPendingRequests(req, res) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ success: false, message: "Authentication required" });
      }

      const requests = await NotificationService.getPendingRequests(userId);
      return res.json({ success: true, requests });
    } catch (error) {
      console.error("GET_PENDING_REQUESTS_ERROR:", error);
      return res.status(400).json({ success: false, message: error.message });
    }
  }

  // Get unread count
  static async getUnreadCount(req, res) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ success: false, message: "Authentication required" });
      }

      const result = await NotificationService.getNotifications(userId, { limit: 1 });
      return res.json({ success: true, unreadCount: result.unreadCount });
    } catch (error) {
      console.error("GET_UNREAD_COUNT_ERROR:", error);
      return res.status(400).json({ success: false, message: error.message });
    }
  }
}

export default NotificationController;