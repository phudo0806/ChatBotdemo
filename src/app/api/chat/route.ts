import { GoogleGenerativeAI, GenerateContentResult } from '@google/generative-ai';
import { NextRequest, NextResponse } from 'next/server';

interface Message {
  text: string;
  isUser: boolean;
}

const genAI = new GoogleGenerativeAI(process.env.NEXT_PUBLIC_GEMINI_API_KEY!);

export async function POST(request: NextRequest) {
  try {
    const { message, conversationHistory }: { message: string; conversationHistory: Message[] } = await request.json();

    if (!message) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }
    let model;
    let modelName = 'gemini-1.5-flash';
    
    try {
      model = genAI.getGenerativeModel({ model: modelName });
    } catch {
      modelName = 'gemini-1.5-pro';
      model = genAI.getGenerativeModel({ model: modelName });
    }

    let contextPrompt = '';
    if (conversationHistory && conversationHistory.length > 0) {
      const recentHistory = conversationHistory.slice(-5);
      contextPrompt = 'Ngữ cảnh cuộc hội thoại gần đây:\n';
      recentHistory.forEach((msg: Message) => {
        contextPrompt += `${msg.isUser ? 'Người dùng' : 'AI'}: ${msg.text.substring(0, 100)}...\n`;
      });
      contextPrompt += '\nHãy trả lời tin nhắn mới:\n';
    }

    const prompt = contextPrompt + message;
    
    const maxRetries = 2;
    
    for (let i = 0; i < maxRetries; i++) {
      try {
        const result = await Promise.race([
          model.generateContent(prompt),
          new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Request timeout')), 15000)
          )
        ]) as GenerateContentResult;
        
        const response = await result.response;
        const text = response.text();

        return NextResponse.json({ 
          success: true, 
          message: text,
          timestamp: new Date().toISOString(),
          model: modelName
        });
      } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        console.log(`Attempt ${i + 1} failed:`, errorMessage);
        
        if (errorMessage.includes('overloaded') || errorMessage.includes('503')) {
          await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)));
          continue;
        }
        break;
      }
    }
    return NextResponse.json({ 
      success: true, 
      message: 'Xin lỗi, tôi đang gặp một chút vấn đề kỹ thuật. Tôi là một AI assistant và tôi sẵn sàng giúp đỡ bạn. Bạn có thể thử hỏi lại câu hỏi không?',
      timestamp: new Date().toISOString(),
      fallback: true
    });

  } catch (error) {
    console.error('Error in chat API:', error);
    return NextResponse.json(
      { error: 'Có lỗi xảy ra khi kết nối với AI. Vui lòng thử lại.' },
      { status: 500 }
    );
  }
}
