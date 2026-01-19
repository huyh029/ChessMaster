import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";
import ChatbotService from "./src/services/chatbot.service.js";

// Connect to MongoDB
await mongoose.connect(process.env.MONGODB_URI);
console.log("MongoDB connected");

const testQuestions = [
  "Tôi muốn livestream, cung cấp đường link và hướng dẫn để livestream luôn",
  "Làm sao để bắt đầu chơi?",
  "Tôi muốn phân tích ván đấu",
  "Làm sao để kết bạn và chơi với bạn?",
  "Tôi muốn giải puzzle",
  "Hướng dẫn chơi với bot",
  "Link trang chủ là gì?",
  "Làm sao để thi đấu rank?",
  "Hướng dẫn sử dụng hệ thống"
];

console.log("🚀 Testing Enhanced Chatbot with Direct Links...\n");

const userId = "6919dc03cb38b1b62866b6e3"; // Test user
const sessionId = "test_enhanced_session";

for (let i = 0; i < testQuestions.length; i++) {
  const question = testQuestions[i];
  console.log(`${i + 1}. Q: "${question}"`);
  
  try {
    const result = await ChatbotService.processMessage(userId, sessionId, question);
    const response = result.botMessage.message;
    
    // Check for links and step-by-step instructions
    const hasLinks = response.includes('http://localhost:3001');
    const hasStepByStep = response.includes('1.') && response.includes('2.');
    
    console.log(`   A: ${response.substring(0, 200)}...`);
    console.log(`   📍 Contains Links: ${hasLinks ? '✅' : '❌'}`);
    console.log(`   📋 Step-by-step: ${hasStepByStep ? '✅' : '❌'}`);
    console.log(`   💡 Suggestions: ${result.suggestions.join(' | ')}`);
  } catch (error) {
    console.log(`   ❌ Error: ${error.message}`);
  }
  
  console.log('');
}

console.log("✅ Enhanced chatbot with links test completed!");

// Disconnect
await mongoose.disconnect();
console.log("MongoDB disconnected");