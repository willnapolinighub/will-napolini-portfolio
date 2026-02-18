import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

interface ChatSettings {
  provider: 'ollama' | 'openai' | 'anthropic';
  model: string;
  endpoint: string;
  apiKey: string;
  systemPrompt: string;
  enableProductChat: boolean;
  enableBlogChat: boolean;
}

// Default settings (fallback)
const defaultSettings: ChatSettings = {
  provider: 'ollama',
  model: 'qwen3:0.6b',
  endpoint: 'http://127.0.0.1:11434/api/chat',
  apiKey: '',
  systemPrompt: 'You are a helpful AI assistant for Will Napolini\'s website. You help visitors learn about courses, products, and blog content. Be friendly, helpful, and concise.',
  enableProductChat: true,
  enableBlogChat: true,
};

export async function GET() {
  try {
    const { data, error } = await supabase
      .from('settings')
      .select('value')
      .eq('key', 'chat_ai')
      .single();

    if (error || !data) {
      // Return defaults if not found
      return NextResponse.json({
        success: true,
        settings: defaultSettings,
        source: 'default'
      });
    }

    return NextResponse.json({
      success: true,
      settings: data.value as ChatSettings,
      source: 'supabase'
    });
  } catch (error) {
    console.error('Error fetching chat settings:', error);
    return NextResponse.json({
      success: true,
      settings: defaultSettings,
      source: 'default'
    });
  }
}

export async function POST(request: Request) {
  try {
    const settings = await request.json();

    // Upsert settings to Supabase
    const { error } = await supabase
      .from('settings')
      .upsert(
        { 
          key: 'chat_ai', 
          value: settings,
          updated_at: new Date().toISOString()
        },
        { onConflict: 'key' }
      );

    if (error) {
      console.error('Error saving chat settings:', error);
      return NextResponse.json({
        success: false,
        error: 'Failed to save settings to database'
      }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: 'Settings saved to Supabase',
      settings
    });
  } catch (error) {
    console.error('Error saving chat settings:', error);
    return NextResponse.json({
      success: false,
      error: 'Failed to save settings'
    }, { status: 500 });
  }
}