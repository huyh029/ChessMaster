import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";
import ChatbotService from "./src/services/chatbot.service.js";

// Connect to MongoDB
await mongoose.connect(process.env.MONGODB_URI);
console.log("MongoDB connected");

const testQuestions = [
  "ChessMaster có những tính năng gì?",
  "Hệ thống này hoạt động như thế nào?", 
  "Tôi có thể live stream được không?",
  "Làm sao để kết bạn trong ứng dụng?",
  "Local mode là gì?",
  "Bot mode có mấy mức độ?",
  "Rank mode hoạt động ra sao?",
  "Puzzle trong hệ thống này như thế nào?",
  "Thông báo hoạt động như thế nào?",
  "Ứng dụng này có gì đặc biệt?",
  "Tôi có thể chơi offline không?",
  "Làm sao để phát sóng trực tiếp?",
  "Hệ thống xếp hạng như thế nào?",
  "Có thể chơi với AI không?",
  "Tính năng phân tích hoạt động ra sao?"
];

console.log("🎮 Testing ChessMaster System Knowledge with Chatbot Service...\n");

const userId = "6919dc03cb38b1b62866b6e3"; // Test user
const sessionId = "test_system_session";

for (let i = 0; i < testQuestions.length; i++) {
  const question = testQuestions[i];
  console.log(`${i + 1}. Q: "${question}"`);
  
  try {
    const result = await ChatbotService.processMessage(userId, sessionId, question);
    console.log(`   A: ${result.botMessage.message.substring(0, 200)}...`);
    console.log(`   💡 Suggestions: ${result.suggestions.join(' | ')}`);
  } catch (error) {
    console.log(`   ❌ Error: ${error.message}`);
  }
  
  console.log('');
}

console.log("✅ ChessMaster system knowledge test completed!");

// Disconnect
await mongoose.disconnect();
console.log("MongoDB disconnected");