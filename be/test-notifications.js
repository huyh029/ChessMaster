import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";
import NotificationService from "./src/services/notification.service.js";
import Player from "./src/models/player.model.js";

const MONGODB_URI = process.env.MONGODB_URI;
const DBNAME = process.env.DBNAME;

async function testNotifications() {
  try {
    await mongoose.connect(MONGODB_URI, { dbName: DBNAME });
    console.log("MongoDB connected");

    // Find two test users
    const users = await Player.find().limit(2);
    if (users.length < 2) {
      console.log("Need at least 2 users in database to test notifications");
      return;
    }

    const [user1, user2] = users;
    console.log(`Testing with users: ${user1.name} and ${user2.name}`);

    // Test 1: Send friend request
    console.log("\n=== Test 1: Send Friend Request ===");
    try {
      const friendship = await NotificationService.sendFriendRequest(
        user1._id.toString(),
        user2._id.toString(),
        "Let's be chess friends!"
      );
      console.log("✅ Friend request sent successfully:", friendship._id);
    } catch (err) {
      console.log("⚠️ Friend request error (might already exist):", err.message);
    }

    // Test 2: Get notifications for user2
    console.log("\n=== Test 2: Get Notifications ===");
    const notifications = await NotificationService.getNotifications(user2._id.toString());
    console.log(`✅ Found ${notifications.notifications.length} notifications for ${user2.name}`);
    console.log(`📬 Unread count: ${notifications.unreadCount}`);

    if (notifications.notifications.length > 0) {
      const firstNotification = notifications.notifications[0];
      console.log("📋 First notification:", {
        type: firstNotification.type,
        title: firstNotification.title,
        message: firstNotification.message,
        read: firstNotification.read
      });

      // Test 3: Mark as read
      console.log("\n=== Test 3: Mark as Read ===");
      if (!firstNotification.read) {
        await NotificationService.markAsRead(firstNotification._id.toString(), user2._id.toString());
        console.log("✅ Notification marked as read");
      }
    }

    // Test 4: Create system notification
    console.log("\n=== Test 4: System Notification ===");
    const systemNotification = await NotificationService.createNotification({
      recipientId: user1._id.toString(),
      type: "system_announcement",
      title: "Welcome to ChessMaster!",
      message: "Thank you for joining our chess community. Start playing and improve your skills!",
      actionRequired: false
    });
    console.log("✅ System notification created:", systemNotification._id);

    // Test 5: Get friends
    console.log("\n=== Test 5: Get Friends ===");
    const friends = await NotificationService.getFriends(user1._id.toString());
    console.log(`✅ ${user1.name} has ${friends.length} friends`);

    console.log("\n🎉 All notification tests completed successfully!");

  } catch (error) {
    console.error("❌ Test failed:", error);
  } finally {
    await mongoose.disconnect();
    console.log("MongoDB disconnected");
  }
}

testNotifications();