import ChatMessage from "../models/chatMessage.model.js";
import Player from "../models/player.model.js";
import GroqService from "./groq.service.js";

export class ChatbotService {
  
  // Generate bot response - dùng Groq AI
  static async generateResponse(userMessage, userId, context = {}) {
    const message = userMessage.toLowerCase().trim();
    
    // Gọi Groq AI
    try {
      const groqResponse = await GroqService.generateResponse(userMessage, {
        previousMessages: context.previousMessages,
        userProfile: context.userProfile
      });
      
      if (groqResponse && groqResponse.text) {
        console.log("GROQ_RESPONSE_SUCCESS:", { userId, length: groqResponse.text.length });
        
        return {
          text: groqResponse.text,
          suggestions: groqResponse.suggestions || [],
          quickActions: this.generateQuickActions(groqResponse.text, message)
        };
      }
    } catch (error) {
      console.error("GROQ_ERROR:", error.message);
    }
    
    // Fallback khi Groq không hoạt động
    return {
      text: "Xin lỗi, tôi đang gặp sự cố kết nối. Vui lòng thử lại sau! 🙏",
      suggestions: ["Thử lại", "Chơi cờ", "Xem hướng dẫn"],
      quickActions: []
    };
  }

  // Generate quick action buttons
  static generateQuickActions(responseText, userMessage) {
    const actions = [];
    const text = responseText.toLowerCase();
    const msg = userMessage.toLowerCase();
    
    if (text.includes('/play') || msg.includes('chơi') || msg.includes('play')) {
      actions.push({ label: '🎮 Chơi ngay', url: '/play', color: 'green' });
    }
    if (text.includes('/puzzles') || msg.includes('puzzle') || msg.includes('đố')) {
      actions.push({ label: '🧩 Puzzles', url: '/puzzles', color: 'purple' });
    }
    if (text.includes('/broadcast') || msg.includes('stream') || msg.includes('phát sóng')) {
      actions.push({ label: '📺 Live Stream', url: '/broadcast', color: 'red' });
    }
    if (text.includes('/analysis') || msg.includes('phân tích')) {
      actions.push({ label: '📊 Phân tích', url: '/analysis', color: 'blue' });
    }
    if (text.includes('/leaderboard') || msg.includes('xếp hạng') || msg.includes('rank')) {
      actions.push({ label: '🏆 Xếp hạng', url: '/leaderboard', color: 'yellow' });
    }
    
    return actions.slice(0, 4);
  }

  // Save chat message
  static async saveChatMessage(userId, sessionId, message, isBot = false, messageType = "text", metadata = {}) {
    try {
      const chatMessage = new ChatMessage({
        userId,
        sessionId,
        message,
        isBot,
        messageType,
        metadata
      });
      await chatMessage.save();
      return chatMessage;
    } catch (error) {
      console.error("SAVE_MESSAGE_ERROR:", error);
      throw new Error("Failed to save message");
    }
  }

  // Get chat history
  static async getChatHistory(userId, sessionId, limit = 50) {
    try {
      const messages = await ChatMessage.find({ userId, sessionId })
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean();
      return messages.reverse();
    } catch (error) {
      console.error("GET_HISTORY_ERROR:", error);
      throw new Error("Failed to get history");
    }
  }

  // Process user message
  static async processMessage(userId, sessionId, userMessage) {
    try {
      // Save user message
      await this.saveChatMessage(userId, sessionId, userMessage, false);

      // Get context
      const recentMessages = await this.getChatHistory(userId, sessionId, 10);
      const userProfile = await Player.findById(userId).select('name rating gamesPlayed').lean();
      
      // Generate AI response
      const response = await this.generateResponse(userMessage, userId, {
        previousMessages: recentMessages,
        userProfile
      });

      // Save bot response
      const botMessage = await this.saveChatMessage(
        userId, sessionId, response.text, true, "text",
        { suggestions: response.suggestions || [] }
      );

      return {
        botMessage: {
          _id: botMessage._id,
          message: botMessage.message,
          isBot: true,
          messageType: botMessage.messageType,
          metadata: {
            suggestions: response.suggestions || [],
            quickActions: response.quickActions || []
          },
          createdAt: botMessage.createdAt
        },
        suggestions: response.suggestions || [],
        quickActions: response.quickActions || []
      };
    } catch (error) {
      console.error("PROCESS_MESSAGE_ERROR:", error);
      throw new Error("Failed to process message");
    }
  }

  // Generate session ID
  static generateSessionId(userId) {
    const today = new Date().toISOString().split('T')[0];
    return `${userId}_${today}`;
  }

  // Cleanup old sessions
  static async cleanupOldSessions(daysOld = 30) {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysOld);
      const result = await ChatMessage.deleteMany({ createdAt: { $lt: cutoffDate } });
      console.log(`CLEANUP: Deleted ${result.deletedCount} old messages`);
      return result.deletedCount;
    } catch (error) {
      console.error("CLEANUP_ERROR:", error);
      throw new Error("Failed to cleanup");
    }
  }

  // Test AI
  static async testAIProviders() {
    return await GroqService.testConnection();
  }
}

export default ChatbotService;
