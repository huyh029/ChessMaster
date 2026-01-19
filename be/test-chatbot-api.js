import dotenv from "dotenv";
dotenv.config();

import fetch from "node-fetch";

const API_BASE = "http://localhost:5000/api";

async function testChatbotAPI() {
  console.log("🧪 Testing Chatbot API endpoints...\n");

  try {
    // Test 1: Get quick help (public endpoint)
    console.log("=== Test 1: GET /api/chatbot/quick-help ===");
    const quickHelpResponse = await fetch(`${API_BASE}/chatbot/quick-help`);
    
    if (quickHelpResponse.ok) {
      const data = await quickHelpResponse.json();
      console.log("✅ GET quick help success");
      console.log(`📚 Found ${data.quickHelp?.length || 0} quick help items`);
      if (data.quickHelp && data.quickHelp.length > 0) {
        console.log(`   First item: ${data.quickHelp[0].title}`);
      }
    } else {
      console.log("❌ GET quick help failed:", quickHelpResponse.status);
    }

    // Test 2: Start session (requires auth - will fail with 401)
    console.log("\n=== Test 2: POST /api/chatbot/start-session ===");
    const startSessionResponse = await fetch(`${API_BASE}/chatbot/start-session`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    if (startSessionResponse.ok) {
      console.log("✅ POST start session success");
    } else {
      console.log(`⚠️ POST start session failed: ${startSessionResponse.status} (Expected - needs auth)`);
    }

    // Test 3: Send message (requires auth - will fail with 401)
    console.log("\n=== Test 3: POST /api/chatbot/message ===");
    const sendMessageResponse = await fetch(`${API_BASE}/chatbot/message`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        message: "Hello, how can you help me?"
      })
    });
    
    if (sendMessageResponse.ok) {
      console.log("✅ POST send message success");
    } else {
      console.log(`⚠️ POST send message failed: ${sendMessageResponse.status} (Expected - needs auth)`);
    }

    console.log("\n🎉 API tests completed!");
    console.log("ℹ️  Note: Auth-protected endpoints return 401 without valid token (this is expected)");

  } catch (error) {
    console.error("❌ API test failed:", error.message);
  }
}

testChatbotAPI();