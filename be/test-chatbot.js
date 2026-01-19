import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";
import ChatbotService from "./src/services/chatbot.service.js";
import Player from "./src/models/player.model.js";

const MONGODB_URI = process.env.MONGODB_URI;
const DBNAME = process.env.DBNAME;

async function testChatbot() {
  try {
    await mongoose.connect(MONGODB_URI, { dbName: DBNAME });
    console.log("MongoDB connected");

    // Find a test user
    const user = await Player.findOne();
    if (!user) {
      console.log("Need at least 1 user in database to test chatbot");
      return;
    }

    console.log(`Testing chatbot with user: ${user.name}`);
    const userId = user._id.toString();
    const sessionId = ChatbotService.generateSessionId(userId);

    // Test different types of questions
    const testQuestions = [
      "Hello",
      "How do I play chess?",
      "What are the chess rules?",
      "How do pieces move?",
      "Tell me about castling",
      "What are chess tactics?",
      "How can I improve at chess?",
      "What features does this app have?",
      "How do I play online?",
      "What are time controls?",
      "How does the analysis work?",
      "I'm having problems with the game",
      "How does the rating system work?"
    ];

    console.log("\n🤖 Testing Chatbot Responses:\n");

    for (let i = 0; i < testQuestions.length; i++) {
      const question = testQuestions[i];
      console.log(`\n${i + 1}. User: "${question}"`);
      
      try {
        const result = await ChatbotService.processMessage(userId, sessionId, question);
        console.log(`   Bot: ${result.botMessage.message.substring(0, 100)}${result.botMessage.message.length > 100 ? '...' : ''}`);
        
        if (result.suggestions && result.suggestions.length > 0) {
          console.log(`   Suggestions: ${result.suggestions.join(', ')}`);
        }
      } catch (err) {
        console.log(`   Error: ${err.message}`);
      }
    }

    // Test chat history
    console.log("\n📚 Testing Chat History:");
    const history = await ChatbotService.getChatHistory(userId, sessionId);
    console.log(`Found ${history.length} messages in chat history`);

    console.log("\n🎉 Chatbot tests completed successfully!");

  } catch (error) {
    console.error("❌ Test failed:", error);
  } finally {
    await mongoose.disconnect();
    console.log("MongoDB disconnected");
  }
}

testChatbot();