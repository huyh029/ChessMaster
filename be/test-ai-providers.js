import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";
import AIService from "./src/services/ai.service.js";
import ChatbotService from "./src/services/chatbot.service.js";
import Player from "./src/models/player.model.js";

const MONGODB_URI = process.env.MONGODB_URI;
const DBNAME = process.env.DBNAME;

async function testAIProviders() {
  try {
    await mongoose.connect(MONGODB_URI, { dbName: DBNAME });
    console.log("MongoDB connected");

    console.log("🤖 Testing AI Providers...\n");

    // Test 1: Check AI provider availability
    console.log("=== Test 1: AI Provider Availability ===");
    const providerStatus = await AIService.testAIProviders();
    console.log("Provider Status:", providerStatus);

    // Test 2: Test AI-enhanced responses
    console.log("\n=== Test 2: AI-Enhanced Responses ===");
    
    const testQuestions = [
      "How can I improve my chess skills?",
      "What's the best opening for beginners?",
      "I'm having trouble with tactics, any advice?",
      "How does the analysis feature work?",
      "Why am I losing so many games?"
    ];

    // Find a test user
    const user = await Player.findOne();
    if (!user) {
      console.log("Need at least 1 user in database to test");
      return;
    }

    const userId = user._id.toString();
    const sessionId = ChatbotService.generateSessionId(userId);

    for (let i = 0; i < testQuestions.length; i++) {
      const question = testQuestions[i];
      console.log(`\n${i + 1}. Testing: "${question}"`);
      
      try {
        // Test AI service directly
        const aiResponse = await AIService.generateEnhancedResponse(question, {
          userProfile: { name: user.name, rating: user.rating || 1500 }
        });
        
        if (aiResponse) {
          console.log("✅ AI Response Generated");
          console.log(`   Length: ${aiResponse.text.length} characters`);
          console.log(`   Preview: ${aiResponse.text.substring(0, 100)}...`);
          console.log(`   Suggestions: ${aiResponse.suggestions?.join(', ') || 'None'}`);
        } else {
          console.log("⚠️ AI Response Failed - Will use fallback");
          
          // Test fallback through chatbot service
          const fallbackResponse = await ChatbotService.processMessage(userId, sessionId, question);
          console.log(`   Fallback: ${fallbackResponse.botMessage.message.substring(0, 100)}...`);
        }
        
      } catch (error) {
        console.log(`❌ Error: ${error.message}`);
      }
    }

    // Test 3: Performance comparison
    console.log("\n=== Test 3: Performance Comparison ===");
    
    const testQuestion = "How do I castle in chess?";
    
    // Time AI response
    console.log("Testing AI response time...");
    const aiStart = Date.now();
    const aiResponse = await AIService.generateEnhancedResponse(testQuestion);
    const aiTime = Date.now() - aiStart;
    
    // Time rule-based response
    console.log("Testing rule-based response time...");
    const ruleStart = Date.now();
    const ruleResponse = await ChatbotService.generateResponse(testQuestion, userId);
    const ruleTime = Date.now() - ruleStart;
    
    console.log(`AI Response Time: ${aiTime}ms`);
    console.log(`Rule-based Time: ${ruleTime}ms`);
    console.log(`Speed Difference: ${aiTime > ruleTime ? 'AI slower' : 'AI faster'} by ${Math.abs(aiTime - ruleTime)}ms`);

    // Test 4: Context awareness
    console.log("\n=== Test 4: Context Awareness ===");
    
    const contextTest = {
      previousMessages: [
        { isBot: false, message: "I'm a beginner player" },
        { isBot: true, message: "Great! Let's start with the basics." },
        { isBot: false, message: "I keep losing my pieces" }
      ],
      userProfile: { name: user.name, rating: 800, gamesPlayed: 10 }
    };
    
    const contextResponse = await AIService.generateEnhancedResponse(
      "How can I protect my pieces better?", 
      contextTest
    );
    
    if (contextResponse) {
      console.log("✅ Context-aware response generated");
      console.log(`   Response: ${contextResponse.text.substring(0, 150)}...`);
    } else {
      console.log("⚠️ Context-aware response failed");
    }

    console.log("\n🎉 AI Provider tests completed!");

  } catch (error) {
    console.error("❌ Test failed:", error);
  } finally {
    await mongoose.disconnect();
    console.log("MongoDB disconnected");
  }
}

// Also test the API endpoint
async function testAIAPI() {
  console.log("\n🌐 Testing AI API Endpoint...");
  
  try {
    const fetch = (await import("node-fetch")).default;
    const response = await fetch("http://localhost:5000/api/chatbot/test-ai");
    
    if (response.ok) {
      const data = await response.json();
      console.log("✅ AI API Test Success:");
      console.log("   Providers:", data.aiProviders);
    } else {
      console.log("❌ AI API Test Failed:", response.status);
    }
  } catch (error) {
    console.log("⚠️ AI API Test Error:", error.message);
    console.log("   (Make sure the server is running on port 5000)");
  }
}

// Run tests
testAIProviders().then(() => {
  testAIAPI();
});