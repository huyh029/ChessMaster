import React, { useState, useEffect, useRef } from 'react';
import { chatbotApi } from '../utils/api';

interface ChatMessage {
  _id: string;
  message: string;
  isBot: boolean;
  messageType: string;
  metadata?: {
    suggestions?: string[];
    quickActions?: QuickAction[];
  };
  createdAt: string;
}

interface QuickAction {
  label: string;
  url: string;
  color: string;
}

interface ChatWidgetProps {
  onNavigate: (view: ViewState) => void;
}

type ViewState = 'login' | 'game' | 'active-game' | 'profile' | 'settings' | 'leaderboard' | 'match-history' | 'notifications' | 'new-match' | 'analysis' | 'learn' | 'puzzles' | 'broadcast' | 'watch';

interface QuickHelpItem {
  title: string;
  description: string;
  keywords: string[];
}

const ChatWidget: React.FC<ChatWidgetProps> = ({ onNavigate }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [quickHelp, setQuickHelp] = useState<QuickHelpItem[]>([]);
  const [showQuickHelp, setShowQuickHelp] = useState(true);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const authToken = localStorage.getItem("authToken");

  // Scroll to bottom of messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load quick help on mount
  useEffect(() => {
    const loadQuickHelp = async () => {
      try {
        const result = await chatbotApi.getQuickHelp();
        setQuickHelp(result.quickHelp);
      } catch (err) {
        console.error('Failed to load quick help:', err);
      }
    };
    loadQuickHelp();
  }, []);

  // Start chat session when opened
  useEffect(() => {
    if (isOpen && !sessionId && authToken) {
      startChatSession();
    }
  }, [isOpen, authToken]);

  const startChatSession = async () => {
    if (!authToken) return;
    
    try {
      setLoading(true);
      const result = await chatbotApi.startSession(authToken);
      setSessionId(result.sessionId);
      setMessages([result.welcomeMessage]);
      setSuggestions(result.suggestions);
      setShowQuickHelp(false);
    } catch (err) {
      console.error('Failed to start chat session:', err);
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async (messageText?: string) => {
    const message = messageText || inputMessage.trim();
    if (!message || !authToken || !sessionId) return;

    try {
      setLoading(true);
      setInputMessage('');
      
      // Add user message to UI immediately
      const userMessage: ChatMessage = {
        _id: Date.now().toString(),
        message,
        isBot: false,
        messageType: 'text',
        createdAt: new Date().toISOString()
      };
      setMessages(prev => [...prev, userMessage]);

      // Send to bot
      const result = await chatbotApi.sendMessage({ message, sessionId }, authToken);
      
      // Add bot response
      setMessages(prev => [...prev, result.botMessage]);
      setSuggestions(result.suggestions);
      setShowQuickHelp(false);
      
    } catch (err) {
      console.error('Failed to send message:', err);
      // Add error message
      const errorMessage: ChatMessage = {
        _id: Date.now().toString(),
        message: 'Sorry, I encountered an error. Please try again.',
        isBot: true,
        messageType: 'error',
        createdAt: new Date().toISOString()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickHelpClick = (item: QuickHelpItem) => {
    const message = item.keywords[0];
    sendMessage(message);
  };

  const handleSuggestionClick = (suggestion: string) => {
    sendMessage(suggestion);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: false 
    });
  };

  // Map URL paths to ViewState
  const pathToViewState = (path: string): ViewState | null => {
    const pathMap: Record<string, ViewState> = {
      '/': 'game',
      '/play': 'new-match',
      '/puzzles': 'puzzles',
      '/analysis': 'analysis',
      '/leaderboard': 'leaderboard',
      '/broadcast': 'broadcast',
      '/watch': 'watch',
      '/notifications': 'notifications',
      '/profile': 'profile',
      '/settings': 'settings',
      '/match-history': 'match-history',
      '/learn': 'learn'
    };
    return pathMap[path] || null;
  };

  // Handle link clicks for navigation
  const handleLinkClick = (url: string) => {
    try {
      const urlObj = new URL(url);
      const path = urlObj.pathname;
      
      // Close chat widget
      setIsOpen(false);
      
      // Map path to ViewState and navigate
      const viewState = pathToViewState(path);
      if (viewState) {
        onNavigate(viewState);
      } else {
        console.warn('Unknown path:', path);
      }
    } catch (error) {
      console.error('Invalid URL:', url);
    }
  };

  const formatMessage = (text: string) => {
    // Convert markdown links to clickable buttons
    let formatted = text
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/\n/g, '<br>');

    // Replace markdown-style links with clickable buttons
    formatted = formatted.replace(
      /\[([^\]]+)\]\((http:\/\/localhost:3001[^)]+)\)/g,
      '<button class="chat-link-button" data-url="$2">$1</button>'
    );

    return formatted;
  };

  // Handle clicks on formatted message content
  const handleMessageClick = (event: React.MouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (target.classList.contains('chat-link-button')) {
      const url = target.getAttribute('data-url');
      if (url) {
        handleLinkClick(url);
      }
    }
  };

  if (!authToken) {
    return null; // Don't show chat widget if not authenticated
  }

  return (
    <>
      {/* Chat Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full shadow-lg transition-all duration-300 flex items-center justify-center ${
          isOpen 
            ? 'bg-red-500 hover:bg-red-600' 
            : 'bg-[#1152d4] hover:bg-[#0f48b9]'
        }`}
      >
        <span className="material-symbols-outlined text-white text-2xl">
          {isOpen ? 'close' : 'chat'}
        </span>
      </button>

      {/* Chat Window */}
      {isOpen && (
        <div className="fixed top-5 bottom-24 right-6 z-40 w-96 bg-white dark:bg-[#1e232e] rounded-xl shadow-2xl border border-slate-200 dark:border-slate-700 flex flex-col overflow-hidden">
          <style jsx>{`
            .chat-link-button {
              background: linear-gradient(135deg, #1152d4, #0f48b9);
              color: white;
              border: none;
              padding: 4px 8px;
              border-radius: 6px;
              font-size: 12px;
              font-weight: 500;
              cursor: pointer;
              margin: 2px;
              display: inline-block;
              text-decoration: none;
              transition: all 0.2s ease;
              box-shadow: 0 2px 4px rgba(17, 82, 212, 0.2);
            }
            .chat-link-button:hover {
              background: linear-gradient(135deg, #0f48b9, #0d3d9f);
              transform: translateY(-1px);
              box-shadow: 0 4px 8px rgba(17, 82, 212, 0.3);
            }
            .chat-link-button:active {
              transform: translateY(0);
              box-shadow: 0 2px 4px rgba(17, 82, 212, 0.2);
            }
          `}</style>
          {/* Header */}
          <div className="bg-[#1152d4] text-white p-4 flex items-center gap-3">
            <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
              <span className="material-symbols-outlined text-lg">smart_toy</span>
            </div>
            <div>
              <h3 className="font-semibold">Chess Assistant</h3>
              <p className="text-xs text-blue-100">Always here to help</p>
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50 dark:bg-[#151921]">
            {showQuickHelp && quickHelp.length > 0 ? (
              /* Quick Help */
              <div className="space-y-2">
                <div className="text-center text-sm text-slate-500 dark:text-slate-400 mb-3">
                  👋 Hi! I'm your chess assistant. What can I help you with?
                </div>
                {quickHelp.map((item, index) => (
                  <button
                    key={index}
                    onClick={() => handleQuickHelpClick(item)}
                    className="w-full text-left p-3 bg-white dark:bg-[#1e232e] rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#1152d4] transition-colors"
                  >
                    <div className="font-medium text-slate-900 dark:text-white text-sm">
                      {item.title}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {item.description}
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              /* Chat Messages */
              <>
                {messages.map((message) => (
                  <div
                    key={message._id}
                    className={`flex ${message.isBot ? 'justify-start' : 'justify-end'}`}
                  >
                    <div
                      className={`max-w-[80%] rounded-lg px-3 py-2 ${
                        message.isBot
                          ? 'bg-white dark:bg-[#1e232e] text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700'
                          : 'bg-[#1152d4] text-white'
                      }`}
                    >
                      <div 
                        className="text-sm cursor-pointer"
                        dangerouslySetInnerHTML={{ __html: formatMessage(message.message) }}
                        onClick={handleMessageClick}
                      />
                      <div className={`text-xs mt-1 ${
                        message.isBot ? 'text-slate-400' : 'text-blue-100'
                      }`}>
                        {formatTime(message.createdAt)}
                      </div>
                    </div>
                  </div>
                ))}

                {/* Quick Action Buttons from latest bot message */}
                {!showQuickHelp && messages.length > 0 && (() => {
                  const lastBotMessage = [...messages].reverse().find(m => m.isBot);
                  const quickActions = lastBotMessage?.metadata?.quickActions || [];
                  
                  if (quickActions.length > 0) {
                    return (
                      <div className="space-y-2">
                        <div className="text-xs text-slate-500 dark:text-slate-400 text-center">
                          Hành động nhanh:
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          {quickActions.map((action, index) => (
                            <button
                              key={index}
                              onClick={() => handleLinkClick(`http://localhost:3001${action.url}`)}
                              className={`px-2 py-1 bg-${action.color}-500/10 hover:bg-${action.color}-500/20 text-${action.color}-600 text-xs rounded border border-${action.color}-500/20 transition-colors`}
                            >
                              {action.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  }
                  
                  // Fallback default actions
                  return (
                    <div className="space-y-2">
                      <div className="text-xs text-slate-500 dark:text-slate-400 text-center">
                        Hành động nhanh:
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => handleLinkClick('http://localhost:3001/play')}
                          className="px-2 py-1 bg-green-500/10 hover:bg-green-500/20 text-green-600 text-xs rounded border border-green-500/20 transition-colors"
                        >
                          🎮 Chơi ngay
                        </button>
                        <button
                          onClick={() => handleLinkClick('http://localhost:3001/puzzles')}
                          className="px-2 py-1 bg-purple-500/10 hover:bg-purple-500/20 text-purple-600 text-xs rounded border border-purple-500/20 transition-colors"
                        >
                          🧩 Puzzles
                        </button>
                        <button
                          onClick={() => handleLinkClick('http://localhost:3001/broadcast')}
                          className="px-2 py-1 bg-red-500/10 hover:bg-red-500/20 text-red-600 text-xs rounded border border-red-500/20 transition-colors"
                        >
                          📺 Live Stream
                        </button>
                        <button
                          onClick={() => handleLinkClick('http://localhost:3001/leaderboard')}
                          className="px-2 py-1 bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-600 text-xs rounded border border-yellow-500/20 transition-colors"
                        >
                          🏆 Xếp hạng
                        </button>
                      </div>
                    </div>
                  );
                })()}

                {/* Suggestions */}
                {suggestions.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs text-slate-500 dark:text-slate-400 text-center">
                      Gợi ý:
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {suggestions.map((suggestion, index) => (
                        <button
                          key={index}
                          onClick={() => handleSuggestionClick(suggestion)}
                          className="px-2 py-1 bg-[#1152d4]/10 hover:bg-[#1152d4]/20 text-[#1152d4] text-xs rounded-full border border-[#1152d4]/20 transition-colors"
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {loading && (
                  <div className="flex justify-start">
                    <div className="bg-white dark:bg-[#1e232e] rounded-lg px-3 py-2 border border-slate-200 dark:border-slate-700">
                      <div className="flex items-center gap-2 text-slate-500">
                        <div className="flex space-x-1">
                          <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
                          <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                          <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                        </div>
                        <span className="text-xs">Typing...</span>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <div className="p-4 border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1e232e]">
            <div className="flex gap-2">
              <input
                ref={inputRef}
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Ask me anything about chess..."
                disabled={loading || !sessionId}
                className="flex-1 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1152d4]/50 disabled:opacity-50"
              />
              <button
                onClick={() => sendMessage()}
                disabled={loading || !inputMessage.trim() || !sessionId}
                className="bg-[#1152d4] hover:bg-[#0f48b9] disabled:opacity-50 disabled:cursor-not-allowed text-white p-2 rounded-lg transition-colors"
              >
                <span className="material-symbols-outlined text-lg">send</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ChatWidget;