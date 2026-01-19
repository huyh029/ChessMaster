import dotenv from "dotenv";
dotenv.config();

import fetch from "node-fetch";

const API_BASE = "http://localhost:5000/api";

// Test user credentials (you'll need to replace with actual user tokens)
const TEST_TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjY5MTlkYzAzY2IzOGIxYjYyODY2YjZlMyIsImVtYWlsIjoiaHV5aDBAdGVzdC5jb20iLCJpYXQiOjE3MzQ2MjE5NzMsImV4cCI6MTczNzIxMzk3M30.BlTochwluNaiJNzv"; // Replace with actual token

async function testNotificationAPI() {
  console.log("🧪 Testing Notification API endpoints...\n");

  try {
    // Test 1: Get notifications
    console.log("=== Test 1: GET /api/notifications ===");
    const notificationsResponse = await fetch(`${API_BASE}/notifications`, {
      headers: {
        'Authorization': `Bearer ${TEST_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (notificationsResponse.ok) {
      const data = await notificationsResponse.json();
      console.log("✅ GET notifications success");
      console.log(`📬 Found ${data.notifications?.length || 0} notifications`);
      console.log(`🔔 Unread count: ${data.unreadCount || 0}`);
    } else {
      console.log("❌ GET notifications failed:", notificationsResponse.status);
    }

    // Test 2: Get unread count
    console.log("\n=== Test 2: GET /api/notifications/unread-count ===");
    const unreadResponse = await fetch(`${API_BASE}/notifications/unread-count`, {
      headers: {
        'Authorization': `Bearer ${TEST_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (unreadResponse.ok) {
      const data = await unreadResponse.json();
      console.log("✅ GET unread count success");
      console.log(`🔔 Unread count: ${data.unreadCount}`);
    } else {
      console.log("❌ GET unread count failed:", unreadResponse.status);
    }

    // Test 3: Get friends
    console.log("\n=== Test 3: GET /api/notifications/friends ===");
    const friendsResponse = await fetch(`${API_BASE}/notifications/friends`, {
      headers: {
        'Authorization': `Bearer ${TEST_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (friendsResponse.ok) {
      const data = await friendsResponse.json();
      console.log("✅ GET friends success");
      console.log(`👥 Found ${data.friends?.length || 0} friends`);
    } else {
      console.log("❌ GET friends failed:", friendsResponse.status);
    }

    console.log("\n🎉 API tests completed!");

  } catch (error) {
    console.error("❌ API test failed:", error.message);
  }
}

testNotificationAPI();