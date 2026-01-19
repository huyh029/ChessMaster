import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema({
  recipientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Player",
    required: true,
    index: true
  },
  senderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Player",
    required: false // Some notifications might not have a sender (system notifications)
  },
  type: {
    type: String,
    required: true,
    enum: [
      "friend_request",
      "friend_request_accepted", 
      "friend_request_declined",
      "match_invitation",
      "match_result",
      "achievement",
      "system_announcement",
      "tournament_invitation"
    ]
  },
  title: {
    type: String,
    required: true,
    maxlength: 200
  },
  message: {
    type: String,
    required: true,
    maxlength: 1000
  },
  data: {
    type: mongoose.Schema.Types.Mixed, // Additional data specific to notification type
    default: {}
  },
  read: {
    type: Boolean,
    default: false,
    index: true
  },
  actionRequired: {
    type: Boolean,
    default: false // Whether this notification requires user action (like accepting friend request)
  },
  actionTaken: {
    type: Boolean,
    default: false // Whether user has taken action on this notification
  },
  expiresAt: {
    type: Date,
    default: null // Optional expiration date for notifications
  }
}, {
  timestamps: true
});

// Index for efficient queries
notificationSchema.index({ recipientId: 1, read: 1, createdAt: -1 });
notificationSchema.index({ recipientId: 1, actionRequired: 1, actionTaken: 1 });

// Auto-delete expired notifications
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const Notification = mongoose.model("Notification", notificationSchema);

export default Notification;