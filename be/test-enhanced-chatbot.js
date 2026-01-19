import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";
import ChatbotService from "./src/services/chatbot.service.js";
import Player from "./src/models/player.model.js";

const MONGODB_URI = process.env.MONGODB_URI;
const DBNAME = process.env.DBNAME;

async function testEnhancedChatbot() {
  try {
    await mongoose.connect(MONGODB_URI, { dbName: DBNAME });
    console.log("MongoDB connected");

    // Find a test user
    const user = await Player.findOne();
    if (!user) {
      console.log("Need at least 1 user in database to test chatbot");
      return;
    }

    console.log(`Testing enhanced chatbot with user: ${user.name}`);
    const userId = user._id.toString();
    const sessionId = ChatbotService.generateSessionId(userId);

    console.log("\n🤖 Enhanced Chatbot Conversation Test:\n");

    // Simulate a realistic conversation
    const conversation = [
      "Hello!",
      "I'm new to chess, can you help me?",
      "How can I improve my chess skills?",
      "What's the best opening for beginners?",
      "I keep losing my pieces, any advice?",
      "How does the analysis feature work?",
      "What are chess tactics?",
      "I'm having trouble with time management",
      "How do I play online matches?",
      "Thanks for your help!"
    ];

    for (let i = 0; i < conversation.length; i++) {
      const userMessage = conversation[i];
      console.log(`\n${i + 1}. User: "${userMessage}"`);
      
      try {
        const result = await ChatbotService.processMessage(userId, sessionId, userMessage);
        
        console.log(`   Bot: ${result.botMessage.message}`);
        
        if (result.suggestions && result.suggestions.length > 0) {
          console.log(`   💡 Suggestions: ${result.suggestions.join(' | ')}`);
        }
        
        // Add a small delay to simulate real conversation
        await new Promise(resolve => setTimeout(resolve, 100));
        
      } catch (err) {
        console.log(`   ❌ Error: ${err.message}`);
      }
    }

    // Test chat history
    console.log("\n📚 Chat History Summary:");
    const history = await ChatbotService.getChatHistory(userId, sessionId);
    console.log(`Total messages in conversation: ${history.length}`);
    
    const userMessages = history.filter(m => !m.isBot).length;
    const botMessages = history.filter(m => m.isBot).length;
    console.log(`User messages: ${userMessages}, Bot messages: ${botMessages}`);

    // Test AI vs Rule-based comparison
    console.log("\n🔄 AI vs Rule-based Response Comparison:");
    
    const testQuestion = "How do I get better at chess tactics?";
    console.log(`\nTest Question: "${testQuestion}"`);
    
    // Get AI-enhanced response
    const aiResult = await ChatbotService.processMessage(userId, sessionId + "_ai", testQuestion);
    console.log(`\n🤖 AI-Enhanced Response:`);
    console.log(`${aiResult.botMessage.message}`);
    
    // Get rule-based response (by bypassing AI)
    const ruleResult = await ChatbotService.generateResponse(testQuestion, userId, {});
    console.log(`\n📋 Rule-based Response:`);
    console.log(`${ruleResult.text}`);
    
    console.log(`\n📊 Comparison:`);
    console.log(`AI Response Length: ${aiResult.botMessage.message.length} characters`);
    console.log(`Rule Response Length: ${ruleResult.text.length} characters`);
    console.log(`AI has ${aiResult.suggestions?.length || 0} suggestions`);
    console.log(`Rule has ${ruleResult.suggestions?.length || 0} suggestions`);

    console.log("\n🎉 Enhanced chatbot test completed successfully!");

  } catch (error) {
    console.error("❌ Test failed:", error);
  } finally {
    await mongoose.disconnect();
    console.log("MongoDB disconnected");
  }
}

testEnhancedChatbot();