import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

interface ChatRequest {
  messages: ChatMessage[];
  context?: {
    type: 'product' | 'blog';
    title: string;
    description?: string;
    category?: string;
    price?: string;
    aiPrompt?: string;
  };
  config?: {
    provider: string;
    apiKey?: string;
    endpoint?: string;
    model?: string;
  };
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

// Fetch settings from Supabase
async function getChatSettings(): Promise<ChatSettings> {
  try {
    const { data, error } = await supabase
      .from('settings')
      .select('value')
      .eq('key', 'chat_ai')
      .single();

    if (error || !data) {
      return {
        provider: 'ollama',
        model: 'qwen3:0.6b',
        endpoint: 'http://127.0.0.1:11434/api/chat',
        apiKey: '',
        systemPrompt: 'You are a helpful AI assistant for Will Napolini\'s website. You help visitors learn about courses, products, and blog content. Be friendly, helpful, and concise.',
        enableProductChat: true,
        enableBlogChat: true,
      };
    }

    return data.value as ChatSettings;
  } catch {
    return {
      provider: 'ollama',
      model: 'qwen3:0.6b',
      endpoint: 'http://127.0.0.1:11434/api/chat',
      apiKey: '',
      systemPrompt: 'You are a helpful AI assistant for Will Napolini\'s website. You help visitors learn about courses, products, and blog content. Be friendly, helpful, and concise.',
      enableProductChat: true,
      enableBlogChat: true,
    };
  }
}

// Ollama API call
async function callOllama(messages: ChatMessage[], config: { endpoint?: string; model?: string }): Promise<string> {
  const endpoint = config.endpoint || 'http://127.0.0.1:11434/api/chat';
  
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: config.model || 'qwen3:0.6b', // Using available model
      messages,
      stream: false,
      options: { temperature: 0.7, num_predict: 500 }
    })
  });

  if (!response.ok) throw new Error(`Ollama API error: ${response.status}`);

  const data = await response.json();
  return data.message?.content || 'No response from Ollama';
}

// OpenAI API call
async function callOpenAI(messages: ChatMessage[], config: { apiKey?: string; endpoint?: string; model?: string }): Promise<string> {
  const endpoint = config.endpoint || 'https://api.openai.com/v1/chat/completions';
  const apiKey = config.apiKey;
  
  if (!apiKey) throw new Error('OpenAI API key required');

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: config.model || 'gpt-4o-mini',
      messages,
      temperature: 0.7,
      max_tokens: 500
    })
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error?.message || `OpenAI API error: ${response.status}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content || 'No response from OpenAI';
}

// Anthropic API call
async function callAnthropic(messages: ChatMessage[], config: { apiKey?: string; model?: string }): Promise<string> {
  const apiKey = config.apiKey;
  if (!apiKey) throw new Error('Anthropic API key required');

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: config.model || 'claude-3-haiku-20240307',
      max_tokens: 500,
      system: messages.find(m => m.role === 'system')?.content,
      messages: messages.filter(m => m.role !== 'system').map(m => ({
        role: m.role,
        content: m.content
      }))
    })
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error?.message || `Anthropic API error: ${response.status}`);
  }

  const data = await response.json();
  return data.content?.[0]?.text || 'No response from Anthropic';
}

export async function POST(request: NextRequest) {
  try {
    const body: ChatRequest = await request.json();
    const { messages, context, config } = body;

    // Fetch settings from Supabase (or use provided config)
    const settings = await getChatSettings();
    
    // Use provided config or fall back to Supabase settings
    const provider = config?.provider || settings.provider;
    const model = config?.model || settings.model;
    const endpoint = config?.endpoint || settings.endpoint;
    const apiKey = config?.apiKey || settings.apiKey || process.env.OPENAI_API_KEY || process.env.ANTHROPIC_API_KEY;

    // Build system prompt with context
    let systemPrompt = settings.systemPrompt || `You are a helpful AI assistant for Will Napolini's website. You help visitors learn about courses, products, and blog content.

Key guidelines:
- Be friendly, helpful, and concise
- Use markdown formatting for better readability
- If asked about purchasing, guide users to the product links
- Focus on mindset, productivity, and personal development topics`;

    if (context) {
      if (context.type === 'product') {
        systemPrompt += `\n\nYou are currently helping a visitor interested in the product: "${context.title}"
Category: ${context.category || 'General'}
${context.price ? `Price: ${context.price}` : ''}
${context.description ? `Description: ${context.description}` : ''}
${context.aiPrompt ? `Additional context: ${context.aiPrompt}` : ''}

Help them understand the value, what's included, and guide them toward making a purchase if interested.`;
      } else if (context.type === 'blog') {
        systemPrompt += `\n\nYou are discussing the blog post: "${context.title}"
Category: ${context.category || 'General'}
${context.description ? `Description: ${context.description}` : ''}
${context.aiPrompt ? `Key insights: ${context.aiPrompt}` : ''}

Help them understand the key concepts and how to apply them.`;
      }
    }

    // Build messages array
    const fullMessages: ChatMessage[] = [
      { role: 'system', content: systemPrompt },
      ...messages.filter(m => m.role !== 'system')
    ];

    let response: string;

    switch (provider) {
      case 'openai':
        response = await callOpenAI(fullMessages, { apiKey, endpoint, model });
        break;
      case 'anthropic':
        response = await callAnthropic(fullMessages, { apiKey, model });
        break;
      case 'ollama':
      default:
        response = await callOllama(fullMessages, { endpoint, model });
        break;
    }

    return NextResponse.json({ 
      success: true, 
      response,
      provider 
    });

  } catch (error) {
    console.error('Chat API error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to get AI response' 
      },
      { status: 500 }
    );
  }
}
