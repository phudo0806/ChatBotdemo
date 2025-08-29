'use client';

import React, { useState, useRef, useEffect } from 'react';
import Image from 'next/image';

interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
  imageUrl?: string;
  isImage?: boolean;
}

const ChatBot: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: 'Xin chào! Tôi là trợ lý Chatbot đẹp trai. Tôi có thể trò chuyện với bạn và tạo ảnh từ mô tả của bạn. Hãy thử gõ "tạo ảnh [mô tả]" để tôi tạo ảnh cho bạn!',
      isUser: false,
      timestamp: new Date(),
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const isImageGenerationRequest = (text: string): boolean => {
    const imageKeywords = ['tạo ảnh', 'tạo hình', 'vẽ', 'generate image', 'create image', 'draw'];
    return imageKeywords.some(keyword => text.toLowerCase().includes(keyword));
  };

  const extractImagePrompt = (text: string): string => {
    const imageKeywords = ['tạo ảnh', 'tạo hình', 'vẽ', 'generate image', 'create image', 'draw'];
    let prompt = text;
    
    for (const keyword of imageKeywords) {
      const index = text.toLowerCase().indexOf(keyword);
      if (index !== -1) {
        prompt = text.substring(index + keyword.length).trim();
        break;
      }
    }
    
    return prompt || text;
  };

  const generateImage = async (prompt: string): Promise<string | null> => {
    try {
      setIsGeneratingImage(true);
      const response = await fetch('/api/generate-image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prompt }),
      });

      const data = await response.json();
      
      if (data.success) {
        return data.imageUrl;
      } else {
        throw new Error(data.error || 'Không thể tạo ảnh');
      }
    } catch (error) {
      console.error('Error generating image:', error);
      return null;
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const sendMessageToAI = async (userMessage: string, history: Message[]): Promise<string> => {
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          message: userMessage,
          conversationHistory: history.slice(-10)
        }),
      });

      const data = await response.json();
      
      if (data.success) {
        return data.message;
      } else {
        throw new Error(data.error || 'Không thể kết nối với AI');
      }
    } catch (error) {
      console.error('Error calling AI:', error);
      return 'Xin lỗi, tôi gặp sự cố khi kết nối. Vui lòng thử lại sau.';
    }
  };

  const sendMessage = async () => {
    if (!inputText.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: inputText,
      isUser: true,
      timestamp: new Date(),
    };

    const currentInput = inputText;
    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setIsTyping(true);

    try {
      if (isImageGenerationRequest(currentInput)) {
        const imagePrompt = extractImagePrompt(currentInput);
        const imageUrl = await generateImage(imagePrompt);
        
        if (imageUrl) {
          const imageMessage: Message = {
            id: (Date.now() + 1).toString(),
            text: `Đây là ảnh tôi đã tạo cho bạn từ mô tả: "${imagePrompt}"`,
            isUser: false,
            timestamp: new Date(),
            imageUrl: imageUrl,
            isImage: true,
          };
          setMessages(prev => [...prev, imageMessage]);
        } else {
          const errorMessage: Message = {
            id: (Date.now() + 1).toString(),
            text: 'Xin lỗi, tôi không thể tạo ảnh lúc này. Vui lòng thử lại sau.',
            isUser: false,
            timestamp: new Date(),
          };
          setMessages(prev => [...prev, errorMessage]);
        }
      } else {
        const aiResponse = await sendMessageToAI(currentInput, messages);
        const botResponse: Message = {
          id: (Date.now() + 1).toString(),
          text: aiResponse,
          isUser: false,
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, botResponse]);
      }
    } catch {
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: 'Xin lỗi, có lỗi xảy ra. Vui lòng thử lại.',
        isUser: false,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="flex flex-col h-screen max-w-4xl mx-auto bg-gray-50">
      <div className="bg-white border-b border-gray-200 p-4 shadow-sm">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
            <svg
              className="w-6 h-6 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
              />
            </svg>
          </div>
          <div>
            <h1 className="text-lg font-semibold text-gray-900">Chat Bot Test</h1>
            <p className="text-sm text-gray-500">
              {isGeneratingImage ? '🎨 Đang tạo ảnh...' : isTyping ? '💭 Đang suy nghĩ...' : '🟢 Đang hoạt động'}
            </p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.isUser ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-xs lg:max-w-md px-4 py-2 rounded-2xl ${
                message.isUser
                  ? 'bg-blue-500 text-white rounded-br-sm'
                  : 'bg-white text-gray-800 border border-gray-200 rounded-bl-sm shadow-sm'
              }`}
            >
              <p className="text-sm leading-relaxed">{message.text}</p>
              
              {message.imageUrl && (
                <div className="mt-2">
                  <Image
                    src={message.imageUrl}
                    alt="AI Generated Image"
                    width={256}
                    height={256}
                    className="rounded-lg border border-gray-200"
                    unoptimized
                  />
                </div>
              )}
              
              <p
                className={`text-xs mt-1 ${
                  message.isUser ? 'text-blue-100' : 'text-gray-500'
                }`}
              >
                {message.timestamp.toLocaleTimeString('vi-VN', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>
          </div>
        ))}

        {(isTyping || isGeneratingImage) && (
          <div className="flex justify-start">
            <div className="bg-white text-gray-800 border border-gray-200 rounded-2xl rounded-bl-sm shadow-sm px-4 py-2">
              <div className="flex space-x-1 items-center">
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                {isGeneratingImage && (
                  <span className="text-xs text-gray-500 ml-2">Đang tạo ảnh...</span>
                )}
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      <div className="bg-white border-t border-gray-200 p-4">
        <div className="flex space-x-2">
          <div className="flex-1 relative">
            <textarea
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Nhập tin nhắn hoặc 'tạo ảnh [mô tả]' để tạo ảnh..."
              className="w-full px-4 py-3 pr-12 bg-gray-50 border border-gray-300 rounded-2xl resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 placeholder-gray-500"
              rows={1}
              style={{ minHeight: '48px', maxHeight: '120px' }}
              disabled={isTyping || isGeneratingImage}
            />
          </div>
          <button
            onClick={sendMessage}
            disabled={!inputText.trim() || isTyping || isGeneratingImage}
            className="px-6 py-3 bg-blue-500 text-white rounded-2xl hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200 flex items-center justify-center"
          >
            {isGeneratingImage ? (
              <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            ) : (
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
                />
              </svg>
            )}
          </button>
        </div>
        
        <div className="flex flex-wrap gap-2 mt-3">
          <button
            onClick={() => setInputText('Xin chào! Bạn có thể giúp tôi về gì?')}
            className="px-3 py-1 text-xs bg-gray-100 text-gray-700 rounded-full hover:bg-gray-200 transition-colors duration-200"
            disabled={isTyping || isGeneratingImage}
          >
            👋 Chào hỏi
          </button>
          <button
            onClick={() => setInputText('tạo ảnh một con mèo dễ thương')}
            className="px-3 py-1 text-xs bg-purple-100 text-purple-700 rounded-full hover:bg-purple-200 transition-colors duration-200"
            disabled={isTyping || isGeneratingImage}
          >
            🎨 Tạo ảnh mèo
          </button>
          <button
            onClick={() => setInputText('tạo ảnh phong cảnh núi non hùng vĩ')}
            className="px-3 py-1 text-xs bg-green-100 text-green-700 rounded-full hover:bg-green-200 transition-colors duration-200"
            disabled={isTyping || isGeneratingImage}
          >
            🏔️ Phong cảnh
          </button>
          <button
            onClick={() => setInputText('Giải thích về trí tuệ nhân tạo')}
            className="px-3 py-1 text-xs bg-blue-100 text-blue-700 rounded-full hover:bg-blue-200 transition-colors duration-200"
            disabled={isTyping || isGeneratingImage}
          >
            🤖 Về AI
          </button>
        </div>
        
        <div className="mt-2 text-xs text-gray-500 text-center">
          💡 Mẹo: Gõ &quot;tạo ảnh [mô tả]&quot; để tôi tạo ảnh cho bạn
        </div>
      </div>
    </div>
  );
};

export default ChatBot;
