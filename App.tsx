import React, { useState, useEffect, useRef } from 'react';
import { Send, Menu, X } from 'lucide-react';
import Sidebar from './components/Sidebar';
import ChatMessage from './components/ChatMessage';
import { ChatMessage as ChatMessageType, Role } from './types';
import { createChatSession, sendMessageToGemini } from './services/geminiService';

const App: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessageType[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [hasApiKey, setHasApiKey] = useState(true);
  
  // Ref for the Gemini Chat Session
  const chatSessionRef = useRef<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Check for API key presence
    if (!process.env.API_KEY) {
      setHasApiKey(false);
      return;
    }
    // Initialize Chat Session
    try {
      chatSessionRef.current = createChatSession();
      // Initial greeting
      setMessages([
        {
          id: '1',
          role: Role.MODEL,
          text: "Hello! I'm MarketMinds. I can help you analyze the crypto market. Ask me about the price of Bitcoin, Ethereum, or any other coin!"
        }
      ]);
    } catch (e) {
      console.error("Failed to init chat", e);
    }
  }, []);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading || !chatSessionRef.current) return;

    const userText = input;
    setInput('');
    setIsLoading(true);

    // Add User Message
    const newUserMsg: ChatMessageType = {
      id: Date.now().toString(),
      role: Role.USER,
      text: userText
    };
    
    // Add Temporary Bot "Thinking" Message
    const thinkingMsgId = (Date.now() + 1).toString();
    const thinkingMsg: ChatMessageType = {
      id: thinkingMsgId,
      role: Role.MODEL,
      text: '',
      isThinking: true
    };

    setMessages(prev => [...prev, newUserMsg, thinkingMsg]);

    try {
      const response = await sendMessageToGemini(chatSessionRef.current, userText);
      
      // Replace thinking message with actual response
      setMessages(prev => prev.map(msg => {
        if (msg.id === thinkingMsgId) {
          return {
            ...msg,
            isThinking: false,
            text: response.text,
            toolResult: response.toolData
          };
        }
        return msg;
      }));

    } catch (error) {
      setMessages(prev => prev.map(msg => {
        if (msg.id === thinkingMsgId) {
          return { ...msg, isThinking: false, text: "Sorry, something went wrong processing your request." };
        }
        return msg;
      }));
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (!hasApiKey) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-slate-950 text-white">
        <div className="p-8 bg-slate-900 rounded-xl border border-red-500/50 max-w-md text-center">
            <h2 className="text-xl font-bold mb-4 text-red-400">Configuration Error</h2>
            <p className="text-slate-300">
                Please set the <code>API_KEY</code> environment variable in your project configuration to use Google Gemini.
            </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-slate-950 overflow-hidden">
      {/* Sidebar (Desktop) */}
      <Sidebar />

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950 lg:hidden">
            <div className="p-4 flex justify-end">
                <button onClick={() => setIsMobileMenuOpen(false)} className="text-slate-400">
                    <X size={24} />
                </button>
            </div>
            <div className="h-full overflow-y-auto pb-20">
             {/* Reusing sidebar content structure for mobile manually for simplicity, 
                 in a larger app we'd make Sidebar responsive */}
              <div className="p-6">
                <h1 className="text-2xl font-bold text-white mb-6">MarketMinds Info</h1>
                <p className="text-slate-400 mb-4">
                    <strong>Problem:</strong> Complexity of financial data for retail investors.
                </p>
                <p className="text-slate-400 mb-4">
                    <strong>Solution:</strong> AI Chatbot with real-time CoinGecko API integration.
                </p>
              </div>
            </div>
        </div>
      )}

      {/* Main Chat Area */}
      <main className="flex-1 flex flex-col h-full relative">
        
        {/* Header (Mobile Only mostly) */}
        <header className="h-16 border-b border-slate-800 flex items-center justify-between px-6 bg-slate-900/50 backdrop-blur-sm lg:hidden">
          <h1 className="text-lg font-bold text-white">MarketMinds</h1>
          <button onClick={() => setIsMobileMenuOpen(true)} className="text-slate-400 hover:text-white">
            <Menu size={24} />
          </button>
        </header>

        {/* Chat History */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-2 scroll-smooth">
            <div className="max-w-3xl mx-auto w-full">
                {messages.map(msg => (
                    <ChatMessage key={msg.id} message={msg} />
                ))}
                <div ref={messagesEndRef} />
            </div>
        </div>

        {/* Input Area */}
        <div className="p-4 md:p-6 bg-slate-950 border-t border-slate-800">
            <div className="max-w-3xl mx-auto relative flex items-end bg-slate-900 border border-slate-700 rounded-xl shadow-lg focus-within:ring-2 focus-within:ring-primary-600 transition-all">
                <textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Ask about crypto prices (e.g. 'How is Solana doing?')"
                    className="w-full bg-transparent text-white p-4 pr-12 rounded-xl resize-none focus:outline-none max-h-32 min-h-[60px]"
                    rows={1}
                    disabled={isLoading}
                />
                <button
                    onClick={handleSend}
                    disabled={isLoading || !input.trim()}
                    className={`absolute right-3 bottom-3 p-2 rounded-lg transition-colors ${
                        input.trim() && !isLoading 
                        ? 'bg-primary-600 text-white hover:bg-primary-500' 
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                >
                    <Send size={18} />
                </button>
            </div>
            <p className="text-center text-slate-600 text-xs mt-3">
                AI can make mistakes. Market data provided by CoinGecko (Free Tier).
            </p>
        </div>
      </main>
    </div>
  );
};

export default App;
