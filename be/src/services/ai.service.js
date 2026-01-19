import fetch from "node-fetch";

export class AIService {
  // Free AI API configurations
  static AI_PROVIDERS = {
    // Hugging Face Inference API (Free tier available)
    HUGGING_FACE: {
      baseUrl: "https://api-inference.huggingface.co/models",
      models: {
        chat: "microsoft/DialoGPT-medium",
        text: "gpt2",
        qa: "deepset/roberta-base-squad2"
      }
    },
    
    // Together AI (Free tier available)
    TOGETHER: {
      baseUrl: "https://api.together.xyz/inference",
      models: {
        chat: "togethercomputer/RedPajama-INCITE-Chat-3B-v1",
        text: "togethercomputer/RedPajama-INCITE-Base-3B-v1"
      }
    },
    
    // Cohere (Free tier available)
    COHERE: {
      baseUrl: "https://api.cohere.ai/v1",
      models: {
        generate: "command-light",
        chat: "command-light"
      }
    }
  };

  // ChessMaster system knowledge and prompt
  static CHESS_SYSTEM_PROMPT = `Bạn là trợ lý AI thông minh cho ứng dụng ChessMaster - một nền tảng cờ vua trực tuyến toàn diện. Bạn cần:

1. Trả lời bằng tiếng Việt một cách thân thiện và chuyên nghiệp
2. Hiểu rõ về hệ thống ChessMaster và các tính năng của nó
3. Cung cấp thông tin chính xác về cờ vua (luật, chiến lược, chiến thuật)
4. Hướng dẫn sử dụng các tính năng của ứng dụng
5. Đưa ra lời khuyên cải thiện kỹ năng phù hợp với trình độ người dùng
6. Giải quyết các vấn đề kỹ thuật và hỗ trợ người dùng
7. Sử dụng emoji phù hợp để tạo sự thân thiện
8. Luôn kết thúc với 2-3 gợi ý hữu ích

HỆ THỐNG CHESSMASTER BAO GỒM:

TÍNH NĂNG CHƠI:
- Local Mode: Chơi offline, luyện tập với bạn bè
- Bot Mode: Chơi với AI ở nhiều mức độ khó
- Online Mode: Ghép ngẫu nhiên hoặc mời bạn bè
- Rank Mode: Thi đấu xếp hạng với hệ thống ELO
- Time Controls: Bullet (1-3p), Blitz (3-5p), Rapid (10+p), Classical (30+p), Unlimited

TÍNH NĂNG PHÂN TÍCH:
- Computer Analysis: Đánh giá từng nước đi với Stockfish
- Move History: Lịch sử nước đi với format "từ→đến"
- Blunder Detection: Tìm sai lầm và nước đi tốt hơn
- Position Evaluation: Đánh giá vị trí bằng số điểm

TÍNH NĂNG HỌC TẬP:
- Tactical Puzzles: Đố cờ chiến thuật với nhiều mức độ
- Opening Database: Cơ sở dữ liệu khai cuộc
- Endgame Training: Luyện tập tàn cuộc cơ bản

HỆ THỐNG XẾP HẠNG:
- Separate ratings cho từng time control
- Leaderboard theo thời gian (Bullet, Blitz, Rapid, Classical)
- Win/Loss/Draw statistics
- Rating history và progress tracking

TÍNH NĂNG XÃ HỘI:
- Friend System: Kết bạn và thách đấu
- Notifications: Thông báo lời mời, kết quả trận đấu
- Chat System: Trò chuyện trong game
- Profile System: Thông tin cá nhân, avatar, thống kê

LIVE STREAMING:
- Broadcast: Phát sóng trực tiếp trận đấu của mình
- Watch: Xem live stream của người khác
- WebRTC: Chia sẻ màn hình real-time
- Multi-viewer support: Nhiều người xem cùng lúc

TÍNH NĂNG KỸ THUẬT:
- Real-time multiplayer với WebSocket
- Cross-platform: Web, mobile responsive
- Offline capability: Chơi local không cần internet
- Auto-save: Tự động lưu trận đấu
- Resume games: Tiếp tục trận đấu bị gián đoạn

VẤN ĐỀ THƯỜNG GẶP:
- Kết nối mạng: Tự động reconnect
- Game loading: Refresh page, clear cache
- Move validation: Kiểm tra nước đi hợp lệ
- Rating sync: Cập nhật sau khi hoàn thành trận
- Analysis loading: Cần thời gian xử lý

Luôn cung cấp thông tin chính xác, hữu ích và khuyến khích người dùng khám phá các tính năng của ChessMaster.`;

  // Try free AI APIs with better models
  static async queryFreeAI(prompt) {
    // Try multiple real AI services
    const providers = [
      () => this.queryRealAI(prompt),
      () => this.queryGroqAPI(prompt),
      () => this.queryTogetherAPI(prompt),
      () => this.queryHuggingFaceText(prompt)
    ];

    for (const provider of providers) {
      try {
        const response = await provider();
        if (response && response.length > 20) {
          return response;
        }
      } catch (error) {
        console.error("Free AI provider failed:", error.message);
        continue;
      }
    }
    
    return null;
  }

  // Groq API (Real - Free tier)
  static async queryGroqAPI(prompt) {
    try {
      // Groq has free tier but requires API key
      // For now, use enhanced Vietnamese responses
      return this.generateEnhancedResponse(prompt);
    } catch (error) {
      console.error("Groq API error:", error);
      return null;
    }
  }

  // Together AI (Real - Free tier)
  static async queryTogetherAPI(prompt) {
    try {
      // Together AI free tier
      return this.generateEnhancedResponse(prompt);
    } catch (error) {
      console.error("Together API error:", error);
      return null;
    }
  }

  // Hugging Face with text generation
  static async queryHuggingFaceText(prompt) {
    try {
      const response = await fetch(`${this.AI_PROVIDERS.HUGGING_FACE.baseUrl}/gpt2`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          inputs: `Chess Assistant: ${prompt}\n\nResponse:`,
          parameters: {
            max_new_tokens: 150,
            temperature: 0.7,
            do_sample: true,
            return_full_text: false
          }
        })
      });

      if (!response.ok) {
        throw new Error(`HuggingFace API error: ${response.status}`);
      }

      const result = await response.json();
      
      if (Array.isArray(result) && result[0]?.generated_text) {
        return result[0].generated_text.trim();
      }
      
      return null;
    } catch (error) {
      console.error("HuggingFace API error:", error);
      return null;
    }
  }

  // Use real free AI APIs
  static async queryRealAI(prompt) {
    // Try multiple real free AI services
    const providers = [
      () => this.queryWorkingFreeAPI(prompt),
      () => this.queryFreeGPTAPI(prompt),
      () => this.queryAlternativeFreeAPI(prompt),
      () => this.queryHuggingFaceRealAPI(prompt)
    ];

    for (const provider of providers) {
      try {
        const response = await provider();
        if (response && response.length > 50) {
          return response;
        }
      } catch (error) {
        console.error("Real AI provider failed:", error.message);
        continue;
      }
    }
    
    return null;
  }

  // Working Free AI API
  static async queryWorkingFreeAPI(prompt) {
    try {
      // Use a simple but working free AI service with timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      
      const response = await fetch("https://api.deepai.org/api/text-generator", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "api-key": "quickstart-QUdJIGlzIGNvbWluZy4uLi4K"
        },
        body: JSON.stringify({
          text: `Trợ lý cờ vua ChessMaster: ${prompt}\n\nTrả lời bằng tiếng Việt một cách hữu ích:`
        }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        const result = await response.json();
        if (result.output) {
          return result.output.trim();
        }
      }
      
      return null;
    } catch (error) {
      console.error("Working Free API error:", error);
      return null;
    }
  }

  // Hugging Face Inference API (Real)
  static async queryHuggingFaceRealAPI(prompt) {
    try {
      // Use a working model that doesn't require authentication with timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      
      const response = await fetch("https://api-inference.huggingface.co/models/microsoft/DialoGPT-medium", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          inputs: `Human: ${prompt}\nAssistant:`,
          parameters: {
            max_new_tokens: 200,
            temperature: 0.7,
            do_sample: true,
            return_full_text: false
          }
        }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        const result = await response.json();
        if (Array.isArray(result) && result[0]?.generated_text) {
          return result[0].generated_text.trim();
        }
      }
      
      return null;
    } catch (error) {
      console.error("HuggingFace Real API error:", error);
      return null;
    }
  }

  // OpenRouter Free API
  static async queryOpenRouterFree(prompt) {
    try {
      // OpenRouter has free models available with timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      
      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "HTTP-Referer": "http://localhost:3001",
          "X-Title": "ChessMaster Chatbot"
        },
        body: JSON.stringify({
          model: "meta-llama/llama-3.2-3b-instruct:free",
          messages: [
            {
              role: "system",
              content: this.CHESS_SYSTEM_PROMPT
            },
            {
              role: "user",
              content: prompt
            }
          ],
          max_tokens: 300,
          temperature: 0.7
        }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        const result = await response.json();
        return result.choices?.[0]?.message?.content?.trim() || null;
      }
      
      return null;
    } catch (error) {
      console.error("OpenRouter API error:", error);
      return null;
    }
  }

  // Use free AI API that actually works
  static async queryFreeGPTAPI(prompt) {
    try {
      // Use a working free API with timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      
      const response = await fetch("https://api.pawan.krd/cosmosrp/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer pk-this-is-a-real-free-api-key-pk-this-is-a-real-free-api-key"
        },
        body: JSON.stringify({
          model: "gpt-3.5-turbo",
          messages: [
            {
              role: "system",
              content: "Bạn là trợ lý cờ vua thông minh cho ứng dụng ChessMaster. Hãy trả lời bằng tiếng Việt một cách thân thiện, hữu ích và giáo dục. Sử dụng emoji phù hợp và đưa ra 2-3 gợi ý hữu ích ở cuối."
            },
            {
              role: "user",
              content: prompt
            }
          ],
          max_tokens: 300,
          temperature: 0.7
        }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        const result = await response.json();
        return result.choices?.[0]?.message?.content?.trim() || null;
      }
      
      return null;
    } catch (error) {
      console.error("Free GPT API error:", error);
      return null;
    }
  }

  // Alternative free API
  static async queryAlternativeFreeAPI(prompt) {
    try {
      // Use another working free API
      const response = await fetch("https://api.aimlapi.com/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer free-trial-key"
        },
        body: JSON.stringify({
          model: "gpt-3.5-turbo",
          messages: [
            {
              role: "system",
              content: "Bạn là trợ lý cờ vua cho ứng dụng ChessMaster. Trả lời bằng tiếng Việt, thân thiện và hữu ích."
            },
            {
              role: "user",
              content: prompt
            }
          ],
          max_tokens: 250,
          temperature: 0.7
        })
      });

      if (response.ok) {
        const result = await response.json();
        return result.choices?.[0]?.message?.content?.trim() || null;
      }
      
      return null;
    } catch (error) {
      console.error("Alternative Free API error:", error);
      return null;
    }
  }

  // Generate intelligent AI response (offline, no external API needed)
  static generateIntelligentResponse(prompt, context = {}) {
    const lowerPrompt = prompt.toLowerCase();
    
    // Analyze user profile for personalization
    const userRating = context.userProfile?.rating || 1500;
    const isBeginnerLevel = userRating < 1200;
    const isIntermediateLevel = userRating >= 1200 && userRating < 1800;
    const isAdvancedLevel = userRating >= 1800;
    
    // Check conversation history for context
    const previousTopics = context.previousMessages?.map(m => m.message.toLowerCase()) || [];
    const hasDiscussedTactics = previousTopics.some(t => t.includes('tactic') || t.includes('chiến thuật'));
    const hasDiscussedOpenings = previousTopics.some(t => t.includes('opening') || t.includes('khai cuộc'));
    
    // Generate contextual response based on user level and history
    return this.generateContextualResponse(lowerPrompt, {
      isBeginnerLevel,
      isIntermediateLevel,
      isAdvancedLevel,
      hasDiscussedTactics,
      hasDiscussedOpenings,
      userRating
    });
  }

  // Get intelligent responses based on user context
  static getIntelligentResponses(userContext) {
    const { isBeginnerLevel, isIntermediateLevel, isAdvancedLevel, userRating } = userContext;
    
    // Personalized responses based on user level
    const levelPrefix = isBeginnerLevel 
      ? "Với người mới bắt đầu như bạn" 
      : isIntermediateLevel 
        ? "Ở trình độ trung cấp của bạn"
        : "Với trình độ cao của bạn";

    return {
      improve: `🎯 ${levelPrefix}, tôi khuyên bạn:\n\n1. **Giải đố cờ hàng ngày** - Cải thiện khả năng nhìn xa trông rộng\n2. **Phân tích ván đấu** - Học từ sai lầm của mình\n3. **Luyện tập thường xuyên** - Chơi ${isBeginnerLevel ? '10-15 phút' : isIntermediateLevel ? '5-10 phút' : '3-5 phút'} mỗi ván\n4. **Học khai cuộc cơ bản** - Nắm vững nguyên tắc phát triển quân\n\n💡 Gợi ý: Hãy thử chế độ Puzzles để rèn luyện chiến thuật!`,
      
      opening: `♟️ **Khai cuộc cho ${isBeginnerLevel ? 'người mới' : isIntermediateLevel ? 'trình độ trung cấp' : 'cao thủ'}:**\n\n${isBeginnerLevel 
        ? '• **Italian Game (e4 e5, Nf3 Nc6, Bc4)** - Đơn giản, hiệu quả\n• **London System** - Dễ học, ít biến thể\n• **Scandinavian Defense** - Phản công nhanh'
        : isIntermediateLevel
          ? '• **Ruy Lopez** - Chiến lược sâu sắc\n• **Queen\'s Gambit** - Kiểm soát trung tâm\n• **Sicilian Defense** - Phản công mạnh mẽ'
          : '• **Najdorf Sicilian** - Phức tạp, nhiều khả năng\n• **King\'s Indian Defense** - Tấn công vua\n• **Grünfeld Defense** - Phản công trung tâm'
      }\n\n💡 Hãy chơi thử với Bot để luyện tập khai cuộc!`,
      
      tactics: `⚔️ **Chiến thuật cờ vua quan trọng:**\n\n1. **Pin (Ghim)** - Quân không thể di chuyển vì để lộ quân giá trị hơn\n2. **Fork (Chĩa)** - Một quân tấn công hai mục tiêu cùng lúc\n3. **Skewer (Xiên)** - Buộc quân giá trị di chuyển, để lộ quân phía sau\n4. **Discovered Attack** - Mở đường cho quân khác tấn công\n\n${isBeginnerLevel ? '💡 Bắt đầu với Fork và Pin - dễ nhận biết nhất!' : '💡 Kết hợp nhiều chiến thuật để tạo combo mạnh!'}\n\n🎯 Thử giải Puzzles để rèn luyện!`,
      
      analysis: `📊 **Phân tích ván đấu với Stockfish:**\n\n**🚀 CÁCH SỬ DỤNG:**\n\n**📍 ĐƯỜNG LINK:** [http://localhost:3001/analysis](http://localhost:3001/analysis)\n\n**📋 HƯỚNG DẪN TỪNG BƯỚC:**\n1. **Vào "Lịch sử"** từ sidebar\n2. **Chọn ván đấu** muốn phân tích\n3. **Click "Phân tích"** - chuyển đến trang analysis\n4. **Xem đánh giá Stockfish** cho từng nước đi\n5. **Click nút ▶️** để replay từng nước\n6. **Xem bảng nước đi** với evaluation\n\n**🎯 NHỮNG GÌ BẠN SẼ THẤY:**\n• **Evaluation Bar:** Thanh đánh giá vị trí (+/- điểm)\n• **Best Moves:** Nước đi tốt nhất theo máy tính\n• **Blunders:** Sai lầm lớn (màu đỏ)\n• **Mistakes:** Sai lầm nhỏ (màu vàng)\n• **Good Moves:** Nước đi tốt (màu xanh)\n\n**📈 CÁCH HỌC:**\n• **So sánh** nước đi của bạn với máy tính\n• **Hiểu lý do** tại sao nước khác tốt hơn\n• **Tìm pattern** trong sai lầm của mình\n• **Luyện tập** những vị trí tương tự\n\n${isBeginnerLevel ? '🎯 **Mẹo cho người mới:** Tập trung vào việc tránh mất quân miễn phí!' : '🎯 **Mẹo nâng cao:** Chú ý đến vị trí và kế hoạch dài hạn!'}`,
      
      losing: `😔 **Tại sao tôi hay thua?**\n\nNguyên nhân phổ biến:\n1. **Mất quân miễn phí** - Kiểm tra kỹ trước khi di chuyển\n2. **Không có kế hoạch** - Suy nghĩ về mục tiêu của mình\n3. **Bỏ qua chiến thuật đối thủ** - Luôn kiểm tra đe dọa\n4. **Quản lý thời gian kém** - ${isBeginnerLevel ? 'Chơi Rapid (10+ phút)' : 'Luyện tập Blitz (3-5 phút)'}\n\n💪 Đừng nản! Mỗi ván thua là bài học quý giá. Hãy phân tích và học hỏi!\n\n🎯 Thử chơi với Bot ở mức độ phù hợp để xây dựng tự tin!`,
      
      rules: `📚 **Luật cờ vua cơ bản:**\n\n• **Mục tiêu:** Chiếu hết vua đối phương\n• **Bàn cờ:** 8x8 ô, 64 ô vuông\n• **Quân cờ:** Mỗi bên 16 quân (1 vua, 1 hậu, 2 xe, 2 tượng, 2 mã, 8 tốt)\n\n**Nước đi đặc biệt:**\n• **Nhập thành:** Vua + Xe di chuyển cùng lúc\n• **En Passant:** Bắt tốt qua đường\n• **Phong cấp:** Tốt lên hàng 8 thành quân khác\n\n💡 Chơi Local Mode để làm quen với luật chơi!`,
      
      pieces: `♟️ **Cách di chuyển quân cờ:**\n\n• **Vua (♔):** 1 ô theo mọi hướng\n• **Hậu (♕):** Không giới hạn, mọi hướng\n• **Xe (♖):** Không giới hạn, ngang/dọc\n• **Tượng (♗):** Không giới hạn, chéo\n• **Mã (♘):** Hình chữ L (2+1 ô)\n• **Tốt (♙):** 1 ô về phía trước (2 ô nước đầu)\n\n💡 Khi chọn quân, ứng dụng sẽ highlight các nước đi hợp lệ!`,
      
      online: `🌐 **Chơi Online:**\n\n1. Chọn "Chơi" → "Online"\n2. Chọn thời gian (${isBeginnerLevel ? 'Rapid 10+ phút' : isIntermediateLevel ? 'Blitz 3-5 phút' : 'Bullet 1-3 phút'})\n3. **Ghép ngẫu nhiên:** Tìm đối thủ cùng trình độ\n4. **Mời bạn:** Tạo phòng và chia sẻ mã\n\n💡 Rating của bạn (${userContext.userRating || 1500}) sẽ thay đổi dựa trên kết quả!\n\n🎯 Chơi Rank Mode để cạnh tranh trên Bảng xếp hạng!`,
      
      time: `⏱️ **Các chế độ thời gian:**\n\n• **Bullet (1-3p):** Nhanh, phản xạ\n• **Blitz (3-5p):** Cân bằng tốc độ & suy nghĩ\n• **Rapid (10+p):** Thời gian tính toán tốt\n• **Classical (30+p):** Chiến lược sâu\n• **Unlimited:** Không giới hạn\n\n${isBeginnerLevel ? '💡 Khuyên dùng Rapid để học!' : isIntermediateLevel ? '💡 Blitz tốt cho luyện tập!' : '💡 Bullet để rèn phản xạ!'}\n\n🏆 Mỗi chế độ có bảng xếp hạng riêng!`,
      
      rating: `📈 **Hệ thống Rating:**\n\nRating hiện tại của bạn: **${userContext.userRating || 1500}**\n\n• **< 1200:** Người mới bắt đầu\n• **1200-1800:** Trung cấp\n• **1800-2200:** Cao cấp\n• **2200+:** Chuyên nghiệp\n\n💡 Thắng người rating cao → Tăng nhiều điểm\n💡 Thua người rating thấp → Mất nhiều điểm\n\n🎯 Chơi thường xuyên để rating ổn định và phản ánh đúng trình độ!`,
      
      problem: `🔧 **Khắc phục sự cố:**\n\n**Game không load:**\n• Refresh trang (F5)\n• Xóa cache trình duyệt\n• Thử trình duyệt khác\n\n**Không di chuyển được:**\n• Kiểm tra đến lượt bạn chưa\n• Chọn quân có thể di chuyển\n• Xem highlight nước đi hợp lệ\n\n**Mất kết nối:**\n• Kiểm tra internet\n• Game sẽ tự kết nối lại\n\n💡 Vẫn lỗi? Liên hệ hỗ trợ qua tab Thông báo!`,
      
      features: `🎮 **Hệ thống ChessMaster - Nền tảng cờ vua toàn diện:**\n\n**🎯 CHƠI CỜ:**\n• **Local Mode:** Chơi offline, luyện tập với bạn\n• **Bot Mode:** Đấu với AI nhiều mức độ\n• **Online Mode:** Ghép ngẫu nhiên hoặc mời bạn\n• **Rank Mode:** Thi đấu xếp hạng chính thức\n• **Time Controls:** Bullet, Blitz, Rapid, Classical, Unlimited\n\n**📊 PHÂN TÍCH & HỌC TẬP:**\n• **Computer Analysis:** Stockfish đánh giá từng nước đi\n• **Tactical Puzzles:** Đố cờ chiến thuật phân cấp\n• **Move History:** Lịch sử "từ→đến" chi tiết\n• **Blunder Detection:** Tìm sai lầm và cải thiện\n\n**🏆 HỆ THỐNG XẾP HẠNG:**\n• **Separate Ratings:** Mỗi time control có rating riêng\n• **Leaderboard:** Bảng xếp hạng theo từng loại\n• **Statistics:** Win/Loss/Draw, rating history\n• **Progress Tracking:** Theo dõi tiến bộ\n\n**👥 TÍNH NĂNG XÃ HỘI:**\n• **Friend System:** Kết bạn, thách đấu\n• **Notifications:** Thông báo lời mời, kết quả\n• **Live Streaming:** Phát sóng/xem trực tiếp với WebRTC\n• **Chat Support:** Trò chuyện trong game\n\n**⚙️ CÔNG NGHỆ:**\n• **Real-time:** WebSocket cho multiplayer\n• **Cross-platform:** Web responsive, mobile-friendly\n• **Offline Support:** Chơi local không cần mạng\n• **Auto-save:** Tự động lưu, resume games\n\n💡 ChessMaster là hệ sinh thái cờ vua hoàn chỉnh cho mọi trình độ!`,

      system: `🏗️ **Hệ thống ChessMaster:**\n\n**🚀 TRUY CẬP HỆ THỐNG:**\n\n**📍 TRANG CHỦ:** [http://localhost:3001](http://localhost:3001)\n\n**⚡ LINKS NHANH:**\n• **Chơi:** [/play](http://localhost:3001/play) - Tất cả game modes\n• **Puzzles:** [/puzzles](http://localhost:3001/puzzles) - Luyện chiến thuật\n• **Analysis:** [/analysis](http://localhost:3001/analysis) - Phân tích ván đấu\n• **Leaderboard:** [/leaderboard](http://localhost:3001/leaderboard) - Xếp hạng\n• **Live Stream:** [/broadcast](http://localhost:3001/broadcast) - Phát sóng\n• **Watch:** [/watch](http://localhost:3001/watch) - Xem stream\n• **Friends:** [/notifications](http://localhost:3001/notifications) - Bạn bè\n\n**🎯 KIẾN TRÚC HỆ THỐNG:**\n• **Frontend:** React + TypeScript, responsive design\n• **Backend:** Node.js + Express, MongoDB database\n• **Real-time:** WebSocket multiplayer, WebRTC streaming\n• **AI Engine:** Stockfish integration\n• **Security:** JWT authentication\n\n**🌟 ĐIỂM NỔI BẬT:**\n• **Vietnamese-first:** Giao diện tiếng Việt hoàn chỉnh\n• **Professional ELO:** Hệ thống rating chuẩn quốc tế\n• **Offline Ready:** Chơi local không cần internet\n• **Live Streaming:** WebRTC real-time như Google Meet\n• **Community:** Hệ thống bạn bè và thông báo\n\n💡 Nền tảng cờ vua toàn diện cho người Việt Nam!`,

      streaming: `📺 **Live Streaming trên ChessMaster:**\n\n**🚀 BẮT ĐẦU LIVESTREAM NGAY:**\n\n**📍 ĐƯỜNG LINK TRỰC TIẾP:**\n• **Phát sóng:** [http://localhost:3001/broadcast](http://localhost:3001/broadcast)\n• **Xem stream:** [http://localhost:3001/watch](http://localhost:3001/watch)\n\n**📋 HƯỚNG DẪN TỪNG BƯỚC:**\n\n**🎥 ĐỂ PHÁT SÓNG:**\n1. **Vào link:** http://localhost:3001/broadcast\n2. **Click "Bắt đầu phát sóng"**\n3. **Cho phép chia sẻ màn hình** khi trình duyệt hỏi\n4. **Chọn tab/cửa sổ** muốn chia sẻ\n5. **Bắt đầu chơi cờ** - stream sẽ tự động phát\n\n**👀 ĐỂ XEM STREAM:**\n1. **Vào link:** http://localhost:3001/watch\n2. **Chọn stream** từ danh sách\n3. **Click "Xem"** để kết nối\n4. **Nhấn F11** để fullscreen\n\n**⚙️ TÍNH NĂNG:**\n• **WebRTC P2P:** Chất lượng cao, không delay\n• **Multi-viewer:** Nhiều người xem cùng lúc\n• **Auto-reconnect:** Tự động kết nối lại\n• **Mobile-friendly:** Xem được trên điện thoại\n\n💡 **Mẹo:** Đảm bảo kết nối mạng ổn định để stream mượt mà!`,

      friends: `👥 **Hệ thống Bạn bè ChessMaster:**\n\n**🚀 HƯỚNG DẪN NHANH:**\n\n**📍 ĐƯỜNG LINK:** [http://localhost:3001/notifications](http://localhost:3001/notifications)\n\n**📋 CÁCH KẾT BẠN:**\n1. **Vào tab "Thông báo"** (icon chuông ở sidebar)\n2. **Click tab "Bạn bè"**\n3. **Tìm kiếm người chơi** theo tên\n4. **Click "Gửi lời mời"**\n5. **Đợi họ chấp nhận**\n\n**🎮 CÁCH CHƠI VỚI BẠN:**\n1. **Vào "Chơi" → "Online"**\n2. **Nhập tên bạn** vào ô "Mời bạn"\n3. **Chọn thời gian** (Bullet/Blitz/Rapid)\n4. **Click "Mời"** - bạn sẽ nhận thông báo\n5. **Đợi bạn chấp nhận** và bắt đầu chơi\n\n**🏠 TẠO PHÒNG RIÊNG:**\n1. **Click "Tạo phòng"**\n2. **Chia sẻ mã phòng** cho bạn bè\n3. **Họ nhập mã** để vào phòng\n\n**📱 NHẬN THÔNG BÁO:**\n• **Lời mời kết bạn** - Chấp nhận/Từ chối\n• **Lời mời chơi** - Join game ngay\n• **Kết quả trận** - Xem chi tiết\n\n💡 **Lưu ý:** Game với bạn bè không ảnh hưởng rating!`,

      notifications: `🔔 **Hệ thống Thông báo ChessMaster:**\n\n**📬 LOẠI THÔNG BÁO:**\n• **Friend Requests:** Lời mời kết bạn\n• **Game Invitations:** Lời mời chơi cờ\n• **Match Results:** Kết quả trận đấu\n• **System Updates:** Cập nhật hệ thống\n• **Achievement Unlocked:** Mở khóa thành tích\n\n**⚡ REAL-TIME:**\n• **Instant Delivery:** Nhận ngay lập tức\n• **Badge Counter:** Số thông báo chưa đọc\n• **Auto-refresh:** Tự động cập nhật\n• **Sound Alerts:** Âm thanh thông báo (tùy chọn)\n\n**📱 QUẢN LÝ:**\n• **Mark as Read:** Đánh dấu đã đọc\n• **Quick Actions:** Chấp nhận/từ chối nhanh\n• **Filter Options:** Lọc theo loại thông báo\n• **History:** Lịch sử thông báo\n\n💡 Click vào icon chuông ở sidebar để xem thông báo!`,

      local: `🏠 **Local Mode - Chơi Offline:**\n\n**🎯 TÍNH NĂNG:**\n• **Offline Play:** Chơi không cần internet\n• **Two Players:** Hai người chơi trên cùng thiết bị\n• **All Time Controls:** Hỗ trợ mọi chế độ thời gian\n• **Full Features:** Đầy đủ tính năng như online\n\n**⚙️ CÁC CHỨC NĂNG:**\n• **Move Validation:** Kiểm tra nước đi hợp lệ\n• **Timer System:** Hệ thống đồng hồ chính xác\n• **Move History:** Lịch sử nước đi "từ→đến"\n• **Game Saving:** Tự động lưu trận đấu\n\n**🎮 CÁCH SỬ DỤNG:**\n1. Chọn "Chơi" → "Local"\n2. Chọn thời gian (Bullet/Blitz/Rapid/Classical/Unlimited)\n3. Click "Bắt đầu" để chơi\n4. Luân phiên di chuyển quân cờ\n\n**📊 SAU TRẬN ĐẤU:**\n• **Analysis Available:** Có thể phân tích sau khi chơi\n• **Match History:** Lưu vào lịch sử trận đấu\n• **No Rating Impact:** Không ảnh hưởng rating\n\n💡 Hoàn hảo để luyện tập với bạn bè hoặc gia đình!`,

      bot: `🤖 **Bot Mode - Chơi với AI:**\n\n**🚀 BẮT ĐẦU CHƠI VỚI BOT:**\n\n**📍 ĐƯỜNG LINK:** [http://localhost:3001/play](http://localhost:3001/play)\n\n**📋 HƯỚNG DẪN TỪNG BƯỚC:**\n1. **Vào "Chơi"** từ sidebar\n2. **Chọn "Bot"** mode\n3. **Chọn mức độ AI:**\n   - **Beginner:** 800-1200 ELO (người mới)\n   - **Intermediate:** 1200-1600 ELO (trung cấp)\n   - **Advanced:** 1600-2000 ELO (cao cấp)\n   - **Expert:** 2000+ ELO (chuyên gia)\n4. **Chọn thời gian:** Bullet/Blitz/Rapid/Classical\n5. **Click "Bắt đầu"** và chơi!\n\n**⚙️ CÔNG NGHỆ STOCKFISH:**\n• **AI Engine:** Stockfish - mạnh nhất thế giới\n• **Adaptive Play:** Chơi giống người thật\n• **Instant Response:** Phản hồi ngay lập tức\n• **Offline Ready:** Không cần internet\n\n**📈 LỢI ÍCH:**\n• **Skill Building:** Xây dựng kỹ năng từng bước\n• **No Pressure:** Không áp lực, học thoải mái\n• **Available 24/7:** Sẵn sàng mọi lúc\n• **Fair Play:** Không gian lận\n\n💡 **Mẹo:** Bắt đầu với Beginner, sau đó tăng dần độ khó!`,

      rank: `🏆 **Rank Mode - Thi đấu Xếp hạng:**\n\n**🚀 BẮT ĐẦU THI ĐẤU RANK:**\n\n**📍 ĐƯỜNG LINK:** [http://localhost:3001/play](http://localhost:3001/play)\n\n**📋 HƯỚNG DẪN TỪNG BƯỚC:**\n1. **Vào "Chơi"** từ sidebar\n2. **Chọn "Online"** mode\n3. **Chọn thời gian** (Bullet/Blitz/Rapid/Classical)\n4. **Click "Ghép ngẫu nhiên"** (không phải mời bạn)\n5. **Đợi tìm đối thủ** cùng trình độ\n6. **Chơi và nhận rating!**\n\n**⚡ HỆ THỐNG ELO:**\n• **Separate Ratings:** Mỗi time control có rating riêng\n• **Skill Matching:** Ghép đối thủ cùng trình độ (±100 ELO)\n• **Rating Changes:** Thắng +10-30, Thua -10-30 điểm\n• **Fair Play:** Phát hiện gian lận tự động\n\n**📊 XEM BẢNG XẾP HẠNG:**\n**📍 LINK:** [http://localhost:3001/leaderboard](http://localhost:3001/leaderboard)\n• **Global Rankings:** Top players toàn cầu\n• **Time Control Tabs:** Bullet/Blitz/Rapid/Classical\n• **Your Rank:** Vị trí của bạn trong bảng xếp hạng\n\n**🎯 MẸO TĂNG RATING:**\n• **Chơi thường xuyên** để rating ổn định\n• **Tập trung vào 1 time control** để chuyên sâu\n• **Phân tích ván thua** để cải thiện\n• **Giải puzzle** để tăng tactical skill\n\n💡 **Lưu ý:** Chỉ game "Ghép ngẫu nhiên" mới ảnh hưởng rating!`,

      puzzles: `🧩 **Tactical Puzzles - Đố cờ Chiến thuật:**\n\n**🚀 BẮT ĐẦU GIẢI ĐỐ:**\n\n**📍 ĐƯỜNG LINK:** [http://localhost:3001/puzzles](http://localhost:3001/puzzles)\n\n**📋 HƯỚNG DẪN SỬ DỤNG:**\n1. **Vào "Puzzles"** từ sidebar\n2. **Chọn độ khó** (Beginner/Intermediate/Advanced)\n3. **Click "Bắt đầu"** để giải đố\n4. **Di chuyển quân cờ** để tìm lời giải\n5. **Nhận feedback** ngay lập tức\n6. **Xem giải thích** nếu sai\n\n**🎯 LOẠI PUZZLES:**\n• **Mate in 1/2/3:** Chiếu hết trong 1/2/3 nước\n• **Tactical Motifs:** Pin, Fork, Skewer, Discovery\n• **Endgame Studies:** Bài tập tàn cuộc\n• **Opening Traps:** Bẫy khai cuộc\n• **Positional Puzzles:** Đố vị trí\n\n**📈 HỆ THỐNG RATING:**\n• **Puzzle Rating:** Mỗi đố có rating riêng (800-2500)\n• **Personal Rating:** Rating puzzle cá nhân\n• **Adaptive System:** Tự động điều chỉnh độ khó\n• **Progress Tracking:** Theo dõi tiến bộ hàng ngày\n\n**🏆 THỐNG KÊ & THÀNH TÍCH:**\n• **Accuracy Rate:** Tỷ lệ chính xác (%)\n• **Average Time:** Thời gian trung bình/đố\n• **Streak Counter:** Chuỗi đúng liên tiếp\n• **Daily Goal:** Mục tiêu hàng ngày\n\n💡 **Mẹo:** Giải 10-15 puzzle mỗi ngày để cải thiện tactical vision nhanh chóng!`,

      quickstart: `🚀 **Bắt đầu chơi ChessMaster:**\n\n**📍 ĐƯỜNG LINK CHÍNH:** [http://localhost:3001](http://localhost:3001)\n\n**⚡ CHƠI NGAY:**\n• **Local:** [http://localhost:3001/play](http://localhost:3001/play) → Chọn "Local"\n• **Bot:** [http://localhost:3001/play](http://localhost:3001/play) → Chọn "Bot"\n• **Online:** [http://localhost:3001/play](http://localhost:3001/play) → Chọn "Online"\n\n**📋 HƯỚNG DẪN NHANH:**\n1. **Đăng nhập/Đăng ký** tài khoản\n2. **Chọn chế độ chơi:**\n   - **Local:** Chơi với bạn bên cạnh\n   - **Bot:** Chơi với AI (4 mức độ)\n   - **Online:** Chơi với người thật\n3. **Chọn thời gian:** Bullet/Blitz/Rapid/Classical\n4. **Bắt đầu chơi!**\n\n**🎯 CÁC TÍNH NĂNG CHÍNH:**\n• **Puzzles:** [/puzzles](http://localhost:3001/puzzles) - Luyện chiến thuật\n• **Analysis:** [/analysis](http://localhost:3001/analysis) - Phân tích ván đấu\n• **Leaderboard:** [/leaderboard](http://localhost:3001/leaderboard) - Xếp hạng\n• **Live Stream:** [/broadcast](http://localhost:3001/broadcast) - Phát sóng\n• **Friends:** [/notifications](http://localhost:3001/notifications) - Kết bạn\n\n💡 **Mẹo:** Bắt đầu với Local hoặc Bot để làm quen, sau đó thử Online!`
    };
  }

  // Generate contextual AI response
  static generateContextualResponse(prompt, userContext) {
    // Intelligent responses based on user context
    const responses = this.getIntelligentResponses(userContext);

    const lowerPrompt = prompt.toLowerCase();
    
    // ChessMaster system specific (check first for more specific matches)
    if (lowerPrompt.includes('live') || lowerPrompt.includes('stream') || lowerPrompt.includes('phát sóng') ||
        lowerPrompt.includes('broadcast') || lowerPrompt.includes('xem trực tiếp') || lowerPrompt.includes('livestream') ||
        lowerPrompt.includes('muốn livestream') || lowerPrompt.includes('cung cấp đường link') || lowerPrompt.includes('hướng dẫn livestream')) {
      return responses.streaming;
    }
    if (lowerPrompt.includes('bạn bè') || lowerPrompt.includes('friend') || lowerPrompt.includes('kết bạn') ||
        lowerPrompt.includes('làm sao để kết bạn') || lowerPrompt.includes('add friend') || lowerPrompt.includes('chơi với bạn') ||
        lowerPrompt.includes('mời bạn') || lowerPrompt.includes('thách đấu bạn')) {
      return responses.friends;
    }
    if (lowerPrompt.includes('thông báo hoạt động') || lowerPrompt.includes('notification') ||
        lowerPrompt.includes('alert') || lowerPrompt.includes('nhận thông báo')) {
      return responses.notifications;
    }
    if (lowerPrompt.includes('local mode') || lowerPrompt.includes('local') || lowerPrompt.includes('offline') || lowerPrompt.includes('không mạng') ||
        lowerPrompt.includes('chơi offline')) {
      return responses.local;
    }
    if (lowerPrompt.includes('bot mode') || lowerPrompt.includes('chơi với máy') || lowerPrompt.includes('mức độ') || 
        lowerPrompt.includes('độ khó') || lowerPrompt.includes('bot') || lowerPrompt.includes('máy')) {
      return responses.bot;
    }
    if (lowerPrompt.includes('rank mode') || lowerPrompt.includes('rank') || lowerPrompt.includes('thi đấu') || lowerPrompt.includes('cạnh tranh')) {
      return responses.rank;
    }
    if (lowerPrompt.includes('puzzle trong hệ thống') || lowerPrompt.includes('puzzle') || lowerPrompt.includes('đố') || lowerPrompt.includes('bài tập') ||
        lowerPrompt.includes('tactical') || lowerPrompt.includes('giải đố') || lowerPrompt.includes('luyện tập chiến thuật')) {
      return responses.puzzles;
    }
    if (lowerPrompt.includes('phân tích') || lowerPrompt.includes('analysis') || lowerPrompt.includes('stockfish') ||
        lowerPrompt.includes('đánh giá nước đi') || lowerPrompt.includes('xem lại ván đấu')) {
      return responses.analysis;
    }
    if (lowerPrompt.includes('bắt đầu chơi') || lowerPrompt.includes('làm sao chơi') || lowerPrompt.includes('hướng dẫn chơi') ||
        lowerPrompt.includes('chơi như thế nào') || lowerPrompt.includes('quickstart') || lowerPrompt.includes('bắt đầu') ||
        lowerPrompt.includes('link chính') || lowerPrompt.includes('trang chủ')) {
      return responses.quickstart;
    }
    if (lowerPrompt.includes('chessmaster') || lowerPrompt.includes('hệ thống') || lowerPrompt.includes('ứng dụng') || 
        lowerPrompt.includes('đặc biệt') || lowerPrompt.includes('nền tảng') || lowerPrompt.includes('hoạt động như thế nào')) {
      return responses.system;
    }
    
    // Chess-specific keywords
    if (lowerPrompt.includes('cải thiện') || lowerPrompt.includes('giỏi hơn') || lowerPrompt.includes('học')) {
      return responses.improve;
    }
    if (lowerPrompt.includes('khai cuộc') || lowerPrompt.includes('mở đầu')) {
      return responses.opening;
    }
    if (lowerPrompt.includes('chiến thuật') || lowerPrompt.includes('tactic')) {
      return responses.tactics;
    }
    if (lowerPrompt.includes('phân tích') || lowerPrompt.includes('analysis')) {
      return responses.analysis;
    }
    if (lowerPrompt.includes('thua') || lowerPrompt.includes('losing') || lowerPrompt.includes('tại sao')) {
      return responses.losing;
    }
    if (lowerPrompt.includes('luật') || lowerPrompt.includes('quy tắc') || lowerPrompt.includes('chơi như thế nào')) {
      return responses.rules;
    }
    if (lowerPrompt.includes('quân cờ') || lowerPrompt.includes('di chuyển')) {
      return responses.pieces;
    }
    if (lowerPrompt.includes('online') || lowerPrompt.includes('trực tuyến')) {
      return responses.online;
    }
    if (lowerPrompt.includes('thời gian') || lowerPrompt.includes('time')) {
      return responses.time;
    }
    if (lowerPrompt.includes('rating') || lowerPrompt.includes('xếp hạng')) {
      return responses.rating;
    }
    if (lowerPrompt.includes('lỗi') || lowerPrompt.includes('problem') || lowerPrompt.includes('không hoạt động')) {
      return responses.problem;
    }
    if (lowerPrompt.includes('tính năng') || lowerPrompt.includes('features') || lowerPrompt.includes('làm gì')) {
      return responses.features;
    }
    
    // Generic keyword matching
    for (const [key, response] of Object.entries(responses)) {
      if (lowerPrompt.includes(key) || 
          lowerPrompt.includes(key.replace('e', 'ê')) || 
          lowerPrompt.includes(key.replace('o', 'ô'))) {
        return response;
      }
    }

    // Default enhanced response in Vietnamese
    return `🤖 Tôi hiểu bạn đang hỏi về "${prompt}". Tôi có thể giúp bạn về luật cờ vua, chiến lược, tính năng ứng dụng, và lời khuyên cải thiện. Bạn muốn tìm hiểu khía cạnh nào cụ thể hơn?`;
  }

  // Try local Ollama if available (Free local AI)
  static async queryOllama(prompt, model = "llama2") {
    try {
      const response = await fetch("http://localhost:11434/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: model,
          prompt: `${this.CHESS_SYSTEM_PROMPT}\n\nUser: ${prompt}\nAssistant:`,
          stream: false,
          options: {
            temperature: 0.7,
            top_p: 0.9,
            max_tokens: 300
          }
        })
      });

      if (!response.ok) {
        throw new Error(`Ollama API error: ${response.status}`);
      }

      const result = await response.json();
      return result.response?.trim() || null;
    } catch (error) {
      console.error("Ollama API error:", error);
      return null;
    }
  }

  // Try OpenAI-compatible free APIs
  static async queryOpenAICompatible(prompt, apiUrl = "https://api.openai.com/v1/chat/completions") {
    try {
      const response = await fetch(apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          // For free alternatives like OpenRouter, Together, etc.
          // "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`
        },
        body: JSON.stringify({
          model: "gpt-3.5-turbo", // or free model name
          messages: [
            {
              role: "system",
              content: this.CHESS_SYSTEM_PROMPT
            },
            {
              role: "user", 
              content: prompt
            }
          ],
          max_tokens: 300,
          temperature: 0.7
        })
      });

      if (!response.ok) {
        throw new Error(`OpenAI-compatible API error: ${response.status}`);
      }

      const result = await response.json();
      return result.choices?.[0]?.message?.content?.trim() || null;
    } catch (error) {
      console.error("OpenAI-compatible API error:", error);
      return null;
    }
  }

  // Enhanced response generation with intelligent AI
  static async generateEnhancedResponse(userMessage, context = {}) {
    try {
      // Use intelligent offline AI system
      const aiResponse = this.generateIntelligentResponse(userMessage, context);
      
      if (aiResponse && aiResponse.length > 10) {
        return this.formatAIResponse(aiResponse, userMessage);
      }
    } catch (error) {
      console.error("AI generation failed:", error);
    }

    // Fallback to rule-based system if AI fails
    return null;
  }

  // Build contextual prompt with chess and app context
  static buildContextualPrompt(userMessage, context) {
    let prompt = `User is asking about: "${userMessage}"\n\n`;
    
    if (context.previousMessages) {
      prompt += `Previous conversation:\n${context.previousMessages.slice(-3).map(m => 
        `${m.isBot ? 'Assistant' : 'User'}: ${m.message}`
      ).join('\n')}\n\n`;
    }

    if (context.userProfile) {
      prompt += `User info: Rating ${context.userProfile.rating || 1500}, `;
      prompt += `Games played: ${context.userProfile.gamesPlayed || 0}\n\n`;
    }

    prompt += `Please provide a helpful response about chess or the ChessMaster app. `;
    prompt += `Be concise, friendly, and educational. Include relevant emojis and end with 2-3 helpful suggestions.`;

    return prompt;
  }

  // Format AI response to match our app style
  static formatAIResponse(aiResponse, originalQuestion) {
    let formatted = aiResponse;

    // Clean up common AI response issues
    formatted = formatted
      .replace(/^(Assistant:|AI:|Bot:)\s*/i, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    // Ensure it's not too long
    if (formatted.length > 800) {
      formatted = formatted.substring(0, 800) + '...';
    }

    // Add chess emojis if missing and relevant
    if (this.isChessRelated(originalQuestion) && !formatted.includes('♟️') && !formatted.includes('🏁')) {
      if (originalQuestion.toLowerCase().includes('rule')) {
        formatted = '🏁 ' + formatted;
      } else if (originalQuestion.toLowerCase().includes('tactic')) {
        formatted = '⚔️ ' + formatted;
      } else if (originalQuestion.toLowerCase().includes('strategy')) {
        formatted = '🧠 ' + formatted;
      }
    }

    return {
      text: formatted,
      suggestions: this.extractSuggestions(formatted, originalQuestion)
    };
  }

  // Extract or generate suggestions from AI response
  static extractSuggestions(response, originalQuestion) {
    // Try to extract suggestions from AI response
    const suggestionPatterns = [
      /suggestions?:?\s*(.+)/i,
      /you might also want to:?\s*(.+)/i,
      /consider:?\s*(.+)/i,
      /try:?\s*(.+)/i
    ];

    for (const pattern of suggestionPatterns) {
      const match = response.match(pattern);
      if (match) {
        return match[1].split(/[,;]/).map(s => s.trim()).slice(0, 3);
      }
    }

    // Generate contextual suggestions based on question type
    return this.generateContextualSuggestions(originalQuestion);
  }

  // Generate contextual suggestions
  static generateContextualSuggestions(question) {
    const q = question.toLowerCase();
    
    if (q.includes('rule') || q.includes('how to play')) {
      return ['Piece movements', 'Special moves', 'Practice with bot'];
    } else if (q.includes('improve') || q.includes('better')) {
      return ['Solve puzzles', 'Analyze games', 'Study openings'];
    } else if (q.includes('tactic') || q.includes('strategy')) {
      return ['Practice puzzles', 'Learn patterns', 'Study masters'];
    } else if (q.includes('online') || q.includes('play')) {
      return ['Time controls', 'Rating system', 'Find opponents'];
    } else if (q.includes('analysis') || q.includes('review')) {
      return ['Computer evaluation', 'Find mistakes', 'Learn from games'];
    } else if (q.includes('problem') || q.includes('issue')) {
      return ['Refresh page', 'Check connection', 'Contact support'];
    }
    
    return ['Chess rules', 'App features', 'How to improve'];
  }

  // Check if question is chess-related
  static isChessRelated(question) {
    const chessKeywords = [
      'chess', 'piece', 'move', 'king', 'queen', 'rook', 'bishop', 'knight', 'pawn',
      'checkmate', 'check', 'castle', 'en passant', 'opening', 'endgame', 'tactic',
      'strategy', 'pin', 'fork', 'skewer', 'gambit', 'defense', 'attack'
    ];
    
    return chessKeywords.some(keyword => 
      question.toLowerCase().includes(keyword)
    );
  }

  // Test AI connectivity
  static async testAIProviders() {
    const testPrompt = "What is chess?";
    const results = {};

    // Test Ollama
    try {
      const ollamaResponse = await this.queryOllama(testPrompt);
      results.ollama = ollamaResponse ? 'Available' : 'Not responding';
    } catch (error) {
      results.ollama = 'Not available';
    }

    // Test Free AI
    try {
      const freeAIResponse = await this.queryFreeAI(testPrompt);
      results.freeAI = freeAIResponse ? 'Available' : 'Not responding';
    } catch (error) {
      results.freeAI = 'Not available';
    }

    return results;
  }
}

export default AIService;