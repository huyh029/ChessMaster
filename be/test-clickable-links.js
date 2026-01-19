import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";
import ChatbotService from "./src/services/chatbot.service.js";

// Connect to MongoDB
await mongoose.connect(process.env.MONGODB_URI);
console.log("MongoDB connected");

const testQuestions = [
  "Tôi muốn livestream",
  "Làm sao để bắt đầu chơi?",
  "Tôi muốn giải puzzle",
  "Hướng dẫn chơi với bot",
  "Làm sao để thi đấu rank?",
  "Tôi muốn phân tích ván đấu",
  "Làm sao để kết bạn?"
];

console.log("🔗 Testing Clickable Links and Quick Actions...\n");

const userId = "6919dc03cb38b1b62866b6e3"; // Test user
const sessionId = "test_clickable_session";

for (let i = 0; i < testQuestions.length; i++) {
  const question = testQuestions[i];
  console.log(`${i + 1}. Q: "${question}"`);
  
  try {
    const result = await ChatbotService.processMessage(userId, sessionId, question);
    const response = result.botMessage.message;
    const quickActions = result.quickActions || [];
    
    // Check for clickable links in response
    const hasClickableLinks = response.includes('[') && response.includes('](http://localhost:3001');
    const linkCount = (response.match(/\[([^\]]+)\]\(http:\/\/localhost:3001[^)]+\)/g) || []).length;
    
    console.log(`   A: ${response.substring(0, 150)}...`);
    console.log(`   🔗 Clickable Links: ${hasClickableLinks ? '✅' : '❌'} (${linkCount} links)`);
    console.log(`   ⚡ Quick Actions: ${quickActions.length > 0 ? '✅' : '❌'} (${quickActions.length} actions)`);
    
    if (quickActions.length > 0) {
      console.log(`   📋 Actions: ${quickActions.map(a => a.label).join(', ')}`);
    }
    
  } catch (error) {
    console.log(`   ❌ Error: ${error.message}`);
  }
  
  console.log('');
}

console.log("✅ Clickable links and quick actions test completed!");

// Disconnect
await mongoose.disconnect();
console.log("MongoDB disconnected");