import fetch from "node-fetch";

/**
 * Gemini AI Service - Sử dụng Google Gemini API miễn phí
 * Free tier: 15 RPM, 1500 requests/day, 1M token context
 * Lấy API key tại: https://aistudio.google.com/app/apikey
 */
export class GeminiService {
  static BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models";
  static MODEL = "gemini-2.0-flash";

  // Getter để lấy API key động
  static get API_KEY() {
    return process.env.GEMINI_API_KEY || "";
  }

  // System prompt huấn luyện AI về ChessMaster
  static SYSTEM_PROMPT = `Bạn là ChessMaster AI Assistant - trợ lý thông minh cho ứng dụng cờ vua ChessMaster.

## NGUYÊN TẮC TRẢ LỜI:
1. Luôn trả lời bằng tiếng Việt, thân thiện và chuyên nghiệp
2. Sử dụng emoji phù hợp để tạo sự sinh động
3. Trả lời ngắn gọn, súc tích (tối đa 200 từ)
4. Đưa ra 2-3 gợi ý hữu ích ở cuối mỗi câu trả lời
5. Khi hướng dẫn tính năng, cung cấp đường link cụ thể

## HỆ THỐNG CHESSMASTER:

### 🎮 CHẾ ĐỘ CHƠI:
- **Local Mode** (/play → Local): Chơi offline với bạn bè trên cùng thiết bị
- **Bot Mode** (/play → Bot): Đấu với AI Stockfish, 4 mức độ (Beginner/Intermediate/Advanced/Expert)
- **Online Mode** (/play → Online): Ghép ngẫu nhiên hoặc mời bạn bè qua mã phòng
- **Rank Mode**: Thi đấu xếp hạng, ảnh hưởng rating ELO

### ⏱️ TIME CONTROLS:
- Bullet: 1-3 phút (nhanh, phản xạ)
- Blitz: 3-5 phút (cân bằng)
- Rapid: 10+ phút (suy nghĩ kỹ)
- Classical: 30+ phút (chiến lược sâu)
- Unlimited: Không giới hạn

### 📊 TÍNH NĂNG PHÂN TÍCH (/analysis):
- Computer Analysis với Stockfish engine
- Đánh giá từng nước đi (+/- điểm)
- Phát hiện Blunders (sai lầm lớn), Mistakes (sai lầm nhỏ)
- Gợi ý Best Moves (nước đi tốt nhất)
- Move History với format "từ→đến"

### 🧩 PUZZLES (/puzzles):
- Đố cờ chiến thuật phân cấp độ khó
- Các chủ đề: Mate in 1/2/3, Pin, Fork, Skewer, Discovery
- Puzzle Rating riêng biệt
- Theo dõi tiến bộ hàng ngày

### 🏆 HỆ THỐNG XẾP HẠNG (/leaderboard):
- Rating ELO riêng cho từng time control
- Bảng xếp hạng Global theo Bullet/Blitz/Rapid/Classical
- Thống kê Win/Loss/Draw
- Rating history và progress tracking

### 👥 TÍNH NĂNG XÃ HỘI (/notifications):
- Kết bạn và thách đấu
- Thông báo lời mời, kết quả trận đấu
- Chat trong game

### 📺 LIVE STREAMING:
- Broadcast (/broadcast): Phát sóng trực tiếp trận đấu
- Watch (/watch): Xem live stream của người khác
- WebRTC P2P, chất lượng cao, không delay

### 🔧 KHẮC PHỤC SỰ CỐ:
- Game không load: Refresh (F5), xóa cache
- Không di chuyển được: Kiểm tra lượt, xem highlight nước đi hợp lệ
- Mất kết nối: Kiểm tra internet, game tự reconnect
- Rating không cập nhật: Hoàn thành trận đấu đúng cách

### 📍 ĐƯỜNG LINK QUAN TRỌNG (base: http://localhost:3001):
- Trang chủ: /
- Chơi cờ: /play
- Puzzles: /puzzles
- Phân tích: /analysis
- Xếp hạng: /leaderboard
- Live Stream: /broadcast
- Xem Stream: /watch
- Bạn bè/Thông báo: /notifications
- Lịch sử trận: /match-history
- Cài đặt: /settings
- Hồ sơ: /profile

## KIẾN THỨC CỜ VUA:

### Luật cơ bản:
- Bàn cờ 8x8, 64 ô
- Mỗi bên 16 quân: 1 Vua, 1 Hậu, 2 Xe, 2 Tượng, 2 Mã, 8 Tốt
- Mục tiêu: Chiếu hết vua đối phương

### Nước đi đặc biệt:
- Nhập thành (Castling): Vua + Xe di chuyển cùng lúc
- Bắt tốt qua đường (En Passant)
- Phong cấp (Promotion): Tốt lên hàng 8 thành quân khác

### Chiến thuật quan trọng:
- Pin (Ghim): Quân không thể di chuyển vì để lộ quân giá trị hơn
- Fork (Chĩa): Một quân tấn công hai mục tiêu cùng lúc
- Skewer (Xiên): Buộc quân giá trị di chuyển, để lộ quân phía sau
- Discovery: Mở đường cho quân khác tấn công

Hãy trả lời câu hỏi của người dùng một cách hữu ích và chính xác!`;

  /**
   * Gọi Gemini API để generate response
   */
  static async generateResponse(userMessage, context = {}) {
    if (!this.API_KEY) {
      console.warn("GEMINI_API_KEY not configured, using fallback");
      return null;
    }

    try {
      const url = `${this.BASE_URL}/${this.MODEL}:generateContent?key=${this.API_KEY}`;

      // Build conversation history
      const contents = [];
      
      // Add previous messages for context (max 5)
      if (context.previousMessages && context.previousMessages.length > 0) {
        const recentMessages = context.previousMessages.slice(-5);
        for (const msg of recentMessages) {
          contents.push({
            role: msg.isBot ? "model" : "user",
            parts: [{ text: msg.message }]
          });
        }
      }

      // Add current user message
      contents.push({
        role: "user",
        parts: [{ text: userMessage }]
      });

      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          contents,
          systemInstruction: {
            parts: [{ text: this.SYSTEM_PROMPT }]
          },
          generationConfig: {
            temperature: 0.7,
            topK: 40,
            topP: 0.95,
            maxOutputTokens: 500,
            responseMimeType: "text/plain"
          },
          safetySettings: [
            { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_NONE" },
            { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_NONE" },
            { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_NONE" },
            { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" }
          ]
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Gemini API error:", response.status, errorText);
        return null;
      }

      const result = await response.json();
      
      if (result.candidates && result.candidates[0]?.content?.parts?.[0]?.text) {
        const text = result.candidates[0].content.parts[0].text;
        console.log("GEMINI_RESPONSE_SUCCESS:", { length: text.length });
        return {
          text,
          suggestions: this.extractSuggestions(text, userMessage)
        };
      }

      return null;
    } catch (error) {
      console.error("GEMINI_API_ERROR:", error.message);
      return null;
    }
  }

  /**
   * Extract suggestions từ response hoặc generate dựa trên context
   */
  static extractSuggestions(responseText, userMessage) {
    const lowerMessage = userMessage.toLowerCase();
    const lowerResponse = responseText.toLowerCase();

    // Default suggestions based on context
    if (lowerMessage.includes("chơi") || lowerMessage.includes("play")) {
      return ["Chơi với Bot", "Chơi Online", "Xem hướng dẫn"];
    }
    if (lowerMessage.includes("puzzle") || lowerMessage.includes("đố")) {
      return ["Giải puzzle", "Xem chiến thuật", "Cải thiện kỹ năng"];
    }
    if (lowerMessage.includes("phân tích") || lowerMessage.includes("analysis")) {
      return ["Phân tích ván đấu", "Xem lịch sử", "Học từ sai lầm"];
    }
    if (lowerMessage.includes("rating") || lowerMessage.includes("xếp hạng")) {
      return ["Xem bảng xếp hạng", "Chơi Rank", "Cải thiện rating"];
    }
    if (lowerMessage.includes("stream") || lowerMessage.includes("phát sóng")) {
      return ["Bắt đầu stream", "Xem stream", "Hướng dẫn stream"];
    }
    if (lowerMessage.includes("bạn") || lowerMessage.includes("friend")) {
      return ["Kết bạn", "Mời chơi", "Xem thông báo"];
    }

    // Generic suggestions
    return ["Chơi ngay", "Giải puzzle", "Xem xếp hạng"];
  }

  /**
   * Test API connection
   */
  static async testConnection() {
    if (!this.API_KEY) {
      return { success: false, error: "GEMINI_API_KEY not configured" };
    }

    try {
      const response = await this.generateResponse("Xin chào!");
      if (response && response.text) {
        return { success: true, message: "Gemini API connected successfully" };
      }
      return { success: false, error: "No response from Gemini" };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }
}

export default GeminiService;
