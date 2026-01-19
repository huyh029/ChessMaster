import Notification from "../models/notification.model.js";
import Friendship from "../models/friendship.model.js";
import Player from "../models/player.model.js";

export class NotificationService {
  // Create a new notification
  static async createNotification({
    recipientId,
    senderId = null,
    type,
    title,
    message,
    data = {},
    actionRequired = false,
    expiresAt = null
  }) {
    try {
      const notification = new Notification({
        recipientId,
        senderId,
        type,
        title,
        message,
        data,
        actionRequired,
        expiresAt
      });

      await notification.save();
      
      // Populate sender info if exists
      if (senderId) {
        await notification.populate("senderId", "name avatar rating");
      }

      console.log("NOTIFICATION_CREATED:", {
        id: notification._id,
        type,
        recipientId,
        senderId
      });

      return notification;
    } catch (error) {
      console.error("CREATE_NOTIFICATION_ERROR:", error);
      throw new Error("Failed to create notification");
    }
  }

  // Get notifications for a user
  static async getNotifications(userId, { page = 1, limit = 20, unreadOnly = false } = {}) {
    try {
      const query = { recipientId: userId };
      if (unreadOnly) {
        query.read = false;
      }

      const notifications = await Notification.find(query)
        .populate("senderId", "name avatar rating")
        .sort({ createdAt: -1 })
        .limit(limit * 1)
        .skip((page - 1) * limit);

      const total = await Notification.countDocuments(query);
      const unreadCount = await Notification.countDocuments({ 
        recipientId: userId, 
        read: false 
      });

      return {
        notifications,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        },
        unreadCount
      };
    } catch (error) {
      console.error("GET_NOTIFICATIONS_ERROR:", error);
      throw new Error("Failed to get notifications");
    }
  }

  // Mark notification as read
  static async markAsRead(notificationId, userId) {
    try {
      const notification = await Notification.findOneAndUpdate(
        { _id: notificationId, recipientId: userId },
        { read: true },
        { new: true }
      );

      if (!notification) {
        throw new Error("Notification not found");
      }

      return notification;
    } catch (error) {
      console.error("MARK_READ_ERROR:", error);
      throw new Error("Failed to mark notification as read");
    }
  }

  // Mark all notifications as read
  static async markAllAsRead(userId) {
    try {
      const result = await Notification.updateMany(
        { recipientId: userId, read: false },
        { read: true }
      );

      return { modifiedCount: result.modifiedCount };
    } catch (error) {
      console.error("MARK_ALL_READ_ERROR:", error);
      throw new Error("Failed to mark all notifications as read");
    }
  }

  // Delete notification
  static async deleteNotification(notificationId, userId) {
    try {
      const notification = await Notification.findOneAndDelete({
        _id: notificationId,
        recipientId: userId
      });

      if (!notification) {
        throw new Error("Notification not found");
      }

      return notification;
    } catch (error) {
      console.error("DELETE_NOTIFICATION_ERROR:", error);
      throw new Error("Failed to delete notification");
    }
  }

  // Send friend request
  static async sendFriendRequest(requesterId, recipientId, message = "") {
    try {
      // Check if users exist
      const [requester, recipient] = await Promise.all([
        Player.findById(requesterId),
        Player.findById(recipientId)
      ]);

      if (!requester || !recipient) {
        throw new Error("User not found");
      }

      if (requesterId === recipientId) {
        throw new Error("Cannot send friend request to yourself");
      }

      // Check if friendship already exists
      const existingFriendship = await Friendship.findOne({
        $or: [
          { requesterId, recipientId },
          { requesterId: recipientId, recipientId: requesterId }
        ]
      });

      if (existingFriendship) {
        if (existingFriendship.status === "accepted") {
          throw new Error("Already friends");
        } else if (existingFriendship.status === "pending") {
          throw new Error("Friend request already sent");
        } else if (existingFriendship.status === "blocked") {
          throw new Error("Cannot send friend request");
        }
      }

      // Create friendship record
      const friendship = new Friendship({
        requesterId,
        recipientId,
        requestMessage: message,
        status: "pending"
      });

      await friendship.save();

      // Create notification for recipient
      await this.createNotification({
        recipientId,
        senderId: requesterId,
        type: "friend_request",
        title: "New Friend Request",
        message: `${requester.name} sent you a friend request${message ? `: "${message}"` : ""}`,
        data: { friendshipId: friendship._id },
        actionRequired: true,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
      });

      return friendship;
    } catch (error) {
      console.error("SEND_FRIEND_REQUEST_ERROR:", error);
      throw error;
    }
  }

  // Respond to friend request
  static async respondToFriendRequest(friendshipId, userId, action) {
    try {
      if (!["accept", "decline"].includes(action)) {
        throw new Error("Invalid action");
      }

      const friendship = await Friendship.findOne({
        _id: friendshipId,
        recipientId: userId,
        status: "pending"
      }).populate("requesterId", "name avatar rating");

      if (!friendship) {
        throw new Error("Friend request not found");
      }

      // Update friendship status
      friendship.status = action === "accept" ? "accepted" : "declined";
      await friendship.save();

      // Mark the friend request notification as action taken
      await Notification.updateOne(
        { 
          recipientId: userId,
          type: "friend_request",
          "data.friendshipId": friendshipId
        },
        { 
          actionTaken: true,
          read: true
        }
      );

      // Create notification for requester
      const notificationType = action === "accept" ? "friend_request_accepted" : "friend_request_declined";
      const recipient = await Player.findById(userId);
      
      await this.createNotification({
        recipientId: friendship.requesterId._id,
        senderId: userId,
        type: notificationType,
        title: action === "accept" ? "Friend Request Accepted" : "Friend Request Declined",
        message: `${recipient.name} ${action === "accept" ? "accepted" : "declined"} your friend request`,
        data: { friendshipId: friendship._id },
        actionRequired: false
      });

      return friendship;
    } catch (error) {
      console.error("RESPOND_FRIEND_REQUEST_ERROR:", error);
      throw error;
    }
  }

  // Get user's friends
  static async getFriends(userId) {
    try {
      const friendships = await Friendship.find({
        $or: [
          { requesterId: userId, status: "accepted" },
          { recipientId: userId, status: "accepted" }
        ]
      })
      .populate("requesterId", "name avatar rating")
      .populate("recipientId", "name avatar rating");

      const friends = friendships.map(friendship => {
        // Return the friend (not the current user)
        return friendship.requesterId._id.toString() === userId 
          ? friendship.recipientId 
          : friendship.requesterId;
      });

      return friends;
    } catch (error) {
      console.error("GET_FRIENDS_ERROR:", error);
      throw new Error("Failed to get friends");
    }
  }

  // Get pending friend requests (sent by user)
  static async getPendingRequests(userId) {
    try {
      const requests = await Friendship.find({
        requesterId: userId,
        status: "pending"
      }).populate("recipientId", "name avatar rating");

      return requests;
    } catch (error) {
      console.error("GET_PENDING_REQUESTS_ERROR:", error);
      throw new Error("Failed to get pending requests");
    }
  }
}

export default NotificationService;