import ChatbotService from "../services/chatbot.service.js";

export class ChatbotController {
  // Send message to chatbot
  static async sendMessage(req, res) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ success: false, message: "Authentication required" });
      }

      const { message, sessionId } = req.body;
      
      if (!message || !message.trim()) {
        return res.status(400).json({ success: false, message: "Message is required" });
      }

      // Use provided sessionId or generate one
      const chatSessionId = sessionId || ChatbotService.generateSessionId(userId);

      // Process the message and get bot response
      const result = await ChatbotService.processMessage(userId, chatSessionId, message.trim());

      return res.json({ 
        success: true, 
        sessionId: chatSessionId,
        ...result 
      });
    } catch (error) {
      console.error("SEND_MESSAGE_ERROR:", error);
      return res.status(500).json({ success: false, message: error.message });
    }
  }

  // Get chat history
  static async getChatHistory(req, res) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ success: false, message: "Authentication required" });
      }

      const { sessionId, limit = "50" } = req.query;
      
      if (!sessionId) {
        return res.status(400).json({ success: false, message: "Session ID is required" });
      }

      const messages = await ChatbotService.getChatHistory(userId, sessionId, parseInt(limit));

      return res.json({ 
        success: true, 
        messages,
        sessionId 
      });
    } catch (error) {
      console.error("GET_CHAT_HISTORY_ERROR:", error);
      return res.status(500).json({ success: false, message: error.message });
    }
  }

  // Start new chat session
  static async startSession(req, res) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ success: false, message: "Authentication required" });
      }

      const sessionId = ChatbotService.generateSessionId(userId);

      // Send welcome message
      const welcomeResponse = await ChatbotService.processMessage(
        userId, 
        sessionId, 
        "Hello"
      );

      return res.json({ 
        success: true, 
        sessionId,
        welcomeMessage: welcomeResponse.botMessage,
        suggestions: welcomeResponse.suggestions
      });
    } catch (error) {
      console.error("START_SESSION_ERROR:", error);
      return res.status(500).json({ success: false, message: error.message });
    }
  }

  // Get quick help suggestions
  static async getQuickHelp(req, res) {
    try {
      const quickHelp = [
        {
          title: "Chess Rules",
          description: "Learn basic chess rules and piece movements",
          keywords: ["rules", "how to play", "basics"]
        },
        {
          title: "App Features",
          description: "Discover all the features available in ChessMaster",
          keywords: ["features", "what can i do", "app"]
        },
        {
          title: "How to Improve",
          description: "Get tips and strategies to improve your chess skills",
          keywords: ["improve", "get better", "tips"]
        },
        {
          title: "Troubleshooting",
          description: "Get help with common issues and problems",
          keywords: ["problem", "issue", "help", "not working"]
        },
        {
          title: "Online Play",
          description: "Learn how to play against other players online",
          keywords: ["online", "multiplayer", "opponents"]
        },
        {
          title: "Analysis",
          description: "Understand how to analyze your games",
          keywords: ["analysis", "review", "computer evaluation"]
        }
      ];

      return res.json({ success: true, quickHelp });
    } catch (error) {
      console.error("GET_QUICK_HELP_ERROR:", error);
      return res.status(500).json({ success: false, message: error.message });
    }
  }

  // Admin: Cleanup old chat sessions
  static async cleanupSessions(req, res) {
    try {
      const { daysOld = 30 } = req.body;
      
      const deletedCount = await ChatbotService.cleanupOldSessions(daysOld);
      
      return res.json({ 
        success: true, 
        message: `Cleaned up ${deletedCount} old chat messages`,
        deletedCount 
      });
    } catch (error) {
      console.error("CLEANUP_SESSIONS_ERROR:", error);
      return res.status(500).json({ success: false, message: error.message });
    }
  }

  // Test AI providers
  static async testAIProviders(req, res) {
    try {
      const results = await ChatbotService.testAIProviders();
      
      return res.json({ 
        success: true, 
        aiProviders: results,
        message: "AI provider test completed"
      });
    } catch (error) {
      console.error("TEST_AI_PROVIDERS_ERROR:", error);
      return res.status(500).json({ success: false, message: error.message });
    }
  }
}

export default ChatbotController;