'use client';

import { useState, useRef, useEffect } from 'react';
import { Send, X, AlertCircle } from 'lucide-react';
import { ShopProduct, BlogPost } from '@/lib/types';
import { ShopCard } from './ShopCard';
import { BlogChatCard } from './BlogChatCard';
import MarkdownRenderer from './MarkdownRenderer';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  productCard?: ShopProduct;
  blogCard?: BlogPost;
}

interface ContextChatProps {
  isOpen: boolean;
  onClose: () => void;
  product?: ShopProduct;
  blog?: BlogPost;
}

interface ChatSettings {
  provider: 'ollama' | 'openai' | 'anthropic';
  model: string;
  endpoint: string;
  apiKey: string;
  systemPrompt: string;
  enableProductChat: boolean;
  enableBlogChat: boolean;
}

export function ContextChat({ isOpen, onClose, product, blog }: ContextChatProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chatSettings, setChatSettings] = useState<ChatSettings | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load chat settings from localStorage
  useEffect(() => {
    const savedSettings = localStorage.getItem('chat_ai_settings');
    if (savedSettings) {
      setChatSettings(JSON.parse(savedSettings));
    }
  }, []);

  // Reset messages when chat opens with new context
  useEffect(() => {
    if (isOpen) {
      setError(null);
      if (product) {
        const welcomeMessage: Message = {
          id: '1',
          role: 'assistant',
          content: `Hey! 👋 I see you're interested in **${product.title}**!\n\nThis is one of our most popular ${product.category.toLowerCase()} products. I'm here to answer any questions you have about it.\n\nWant to know what's included, how it works, or if it's right for you?`,
          timestamp: new Date(),
          productCard: product,
        };
        setMessages([welcomeMessage]);
      } else if (blog) {
        const welcomeMessage: Message = {
          id: '1',
          role: 'assistant',
          content: `Hey! 👋 You're reading about **${blog.title}**!\n\nThis article covers some powerful insights about ${blog.category.toLowerCase()}. I can discuss the key points with you or answer any questions.\n\nWhat would you like to explore?`,
          timestamp: new Date(),
          blogCard: blog,
        };
        setMessages([welcomeMessage]);
      }
    }
  }, [isOpen, product?.id, blog?.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isTyping) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsTyping(true);
    setError(null);

    try {
      // Build context for API
      const context = product ? {
        type: 'product' as const,
        title: product.title,
        description: product.description,
        category: product.category,
        price: product.price,
        aiPrompt: product.aiPrompt,
      } : blog ? {
        type: 'blog' as const,
        title: blog.title,
        description: blog.description,
        category: blog.category,
        aiPrompt: blog.aiPrompt,
      } : undefined;

      // Call the chat API with stored settings
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages.filter(m => m.id !== '1').map(m => ({
            role: m.role,
            content: m.content,
          })), { role: 'user', content: userMessage.content }],
          context,
          config: chatSettings ? {
            provider: chatSettings.provider,
            model: chatSettings.model,
            endpoint: chatSettings.endpoint,
            apiKey: chatSettings.apiKey,
          } : undefined,
        }),
      });

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Failed to get response');
      }

      const aiResponse: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.response,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, aiResponse]);
    } catch (err) {
      console.error('Chat error:', err);
      setError(err instanceof Error ? err.message : 'Failed to get response');
      
      // Add fallback response
      const fallbackResponse: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `I'm having trouble connecting to my AI backend. Please make sure Ollama is running locally, or check the AI configuration.\n\nIn the meantime, feel free to browse the ${product ? 'product' : 'article'} details above!`,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, fallbackResponse]);
    } finally {
      setIsTyping(false);
    }
  };

  const quickQuestions = product 
    ? ["What's included?", "Is it worth the price?", "Any discounts?"]
    : blog 
    ? ["Key takeaways?", "How can I apply this?"]
    : [];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Chat Container */}
      <div className="relative w-full sm:max-w-lg lg:max-w-xl h-[85vh] sm:h-[80vh] lg:h-[75vh] max-h-[700px] sm:max-h-[750px] lg:max-h-[800px] glass-card rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-white/10 gradient-bg">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full gradient-bg p-0.5 flex-shrink-0">
              <img
                src="https://avatars.githubusercontent.com/u/192521042?v=4"
                alt="Will Napolini"
                className="w-full h-full rounded-full object-cover"
              />
            </div>
            <div>
              <h3 className="font-bold text-white">Will Napolini</h3>
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                <span className="text-xs text-white/80">AI Assistant</span>
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors"
          >
            <X className="w-4 h-4 text-white" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-hide">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex flex-col ${message.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <span className="text-[10px] opacity-50 mb-1 px-1">
                {message.role === 'user' ? 'You' : 'Will'}
              </span>
              
              {/* Product Card */}
              {message.productCard && (
                <div className="mb-2 w-[200px]">
                  <ShopCard 
                    product={message.productCard} 
                    onInfoClick={() => {}} 
                    compact
                  />
                </div>
              )}
              
              {/* Blog Card */}
              {message.blogCard && (
                <div className="mb-2">
                  <BlogChatCard post={message.blogCard} />
                </div>
              )}
              
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                  message.role === 'user'
                    ? 'bg-gradient-to-r from-cyan-400 to-accent-blue text-white rounded-tr-md'
                    : 'bg-black/5 dark:bg-white/10 border border-black/10 dark:border-white/10 rounded-tl-md'
                }`}
              >
                <MarkdownRenderer content={message.content} />
              </div>
            </div>
          ))}
          
          {/* Error Message */}
          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-xs">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}
          
          {/* Typing Indicator */}
          {isTyping && (
            <div className="flex flex-col items-start">
              <span className="text-[10px] opacity-50 mb-1 px-1">Will</span>
              <div className="bg-black/5 dark:bg-white/10 border border-black/10 dark:border-white/10 rounded-2xl rounded-tl-md px-4 py-3">
                <div className="flex gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>

        {/* Quick Questions */}
        {messages.length <= 2 && quickQuestions.length > 0 && (
          <div className="px-4 pb-2">
            <p className="text-xs opacity-50 mb-2">Quick questions:</p>
            <div className="flex flex-wrap gap-2">
              {quickQuestions.map((question, index) => (
                <button
                  key={index}
                  onClick={() => setInput(question)}
                  className="text-xs px-3 py-1.5 rounded-full bg-black/5 dark:bg-white/10 border border-black/10 dark:border-white/10 hover:bg-black/10 dark:hover:bg-white/20 transition-colors"
                >
                  {question}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input */}
        <form onSubmit={handleSubmit} className="p-4 border-t border-black/10 dark:border-white/10">
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask me anything..."
              className="flex-1 px-4 py-2.5 rounded-xl bg-black/5 dark:bg-white/10 border border-black/10 dark:border-white/10 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition-all text-sm"
            />
            <button
              type="submit"
              disabled={!input.trim() || isTyping}
              className="w-10 h-10 rounded-xl gradient-bg flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-95"
            >
              <Send className="w-4 h-4 text-white" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}