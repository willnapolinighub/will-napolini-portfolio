import { BlogPost, ShopProduct, Category } from './types';
import { supabase, isSupabaseConfigured, PostRow, ProductRow } from '@/backend/lib/supabase';
import { getBlogPosts as getStaticBlogPosts, getShopProducts as getStaticShopProducts } from './data';

// ============================================
// Blog Posts API
// ============================================

export async function getBlogPosts(): Promise<BlogPost[]> {
  if (!isSupabaseConfigured || !supabase) {
    // Fallback to static data
    return getStaticBlogPosts();
  }

  try {
    const { data, error } = await supabase
      .from('posts')
      .select('*')
      .eq('published', true)
      .order('created_at', { ascending: false });

    if (error) throw error;

    return (data as PostRow[]).map(mapPostRowToBlogPost);
  } catch (error) {
    console.error('Error fetching posts from Supabase:', error);
    // Fallback to static data on error
    return getStaticBlogPosts();
  }
}

export async function getBlogPostById(id: string): Promise<BlogPost | undefined> {
  if (!isSupabaseConfigured || !supabase) {
    return getStaticBlogPosts().find(post => post.id === id);
  }

  try {
    const { data, error } = await supabase
      .from('posts')
      .select('*')
      .eq('id', id)
      .eq('published', true)
      .single();

    if (error) throw error;

    return mapPostRowToBlogPost(data as PostRow);
  } catch (error) {
    console.error('Error fetching post from Supabase:', error);
    return getStaticBlogPosts().find(post => post.id === id);
  }
}

export async function getBlogPostsByCategory(category: Category): Promise<BlogPost[]> {
  if (category === 'All') {
    return getBlogPosts();
  }

  if (!isSupabaseConfigured || !supabase) {
    return getStaticBlogPosts().filter(post => post.category === category);
  }

  try {
    const { data, error } = await supabase
      .from('posts')
      .select('*')
      .eq('published', true)
      .eq('category', category)
      .order('created_at', { ascending: false });

    if (error) throw error;

    return (data as PostRow[]).map(mapPostRowToBlogPost);
  } catch (error) {
    console.error('Error fetching posts from Supabase:', error);
    return getStaticBlogPosts().filter(post => post.category === category);
  }
}

// ============================================
// Products API
// ============================================

export async function getShopProducts(): Promise<ShopProduct[]> {
  if (!isSupabaseConfigured || !supabase) {
    // Fallback to static data
    return getStaticShopProducts();
  }

  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('active', true)
      .order('sort_order', { ascending: true });

    if (error) throw error;

    return (data as ProductRow[]).map(mapProductRowToShopProduct);
  } catch (error) {
    console.error('Error fetching products from Supabase:', error);
    // Fallback to static data on error
    return getStaticShopProducts();
  }
}

export async function getShopProductById(id: string): Promise<ShopProduct | undefined> {
  if (!isSupabaseConfigured || !supabase) {
    return getStaticShopProducts().find(product => product.id === id);
  }

  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('id', id)
      .eq('active', true)
      .single();

    if (error) throw error;

    return mapProductRowToShopProduct(data as ProductRow);
  } catch (error) {
    console.error('Error fetching product from Supabase:', error);
    return getStaticShopProducts().find(product => product.id === id);
  }
}

export async function getShopProductsByCategory(category: Category): Promise<ShopProduct[]> {
  if (category === 'All') {
    return getShopProducts();
  }

  if (!isSupabaseConfigured || !supabase) {
    return getStaticShopProducts().filter(product => product.category === category);
  }

  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('active', true)
      .eq('category', category)
      .order('sort_order', { ascending: true });

    if (error) throw error;

    return (data as ProductRow[]).map(mapProductRowToShopProduct);
  } catch (error) {
    console.error('Error fetching products from Supabase:', error);
    return getStaticShopProducts().filter(product => product.category === category);
  }
}

// ============================================
// Newsletter Subscription API
// ============================================

export async function subscribeToNewsletter(email: string): Promise<{ success: boolean; message: string }> {
  // Use n8n webhook if configured
  const webhookUrl = process.env.NEXT_PUBLIC_N8N_NEWSLETTER_WEBHOOK;
  
  if (webhookUrl) {
    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          source: 'website',
          timestamp: new Date().toISOString(),
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to subscribe');
      }

      return { success: true, message: 'Successfully subscribed!' };
    } catch (error) {
      console.error('Newsletter subscription error:', error);
      return { success: false, message: 'Failed to subscribe. Please try again.' };
    }
  }

  // Fallback to Supabase direct insert
  if (isSupabaseConfigured && supabase) {
    try {
      const { error } = await supabase
        .from('subscribers')
        .insert([{ email, source: 'website' }]);

      if (error) {
        if (error.code === '23505') {
          return { success: false, message: 'This email is already subscribed.' };
        }
        throw error;
      }

      return { success: true, message: 'Successfully subscribed!' };
    } catch (error) {
      console.error('Newsletter subscription error:', error);
      return { success: false, message: 'Failed to subscribe. Please try again.' };
    }
  }

  // No backend configured
  console.warn('Newsletter: No backend configured');
  return { success: false, message: 'Newsletter subscription is not configured.' };
}

// ============================================
// AI Chat API
// ============================================

export async function sendChatMessage(
  message: string,
  context?: { product?: ShopProduct; blog?: BlogPost }
): Promise<string> {
  const webhookUrl = process.env.NEXT_PUBLIC_N8N_CHAT_WEBHOOK;

  if (!webhookUrl) {
    // Return fallback response based on context
    return getFallbackChatResponse(message, context);
  }

  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message,
        context: context ? {
          productId: context.product?.id,
          blogId: context.blog?.id,
          category: context.product?.category || context.blog?.category,
        } : null,
        timestamp: new Date().toISOString(),
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to get AI response');
    }

    const data = await response.json();
    return data.response || data.message || 'Sorry, I could not process your request.';
  } catch (error) {
    console.error('Chat error:', error);
    return getFallbackChatResponse(message, context);
  }
}

// ============================================
// Helper Functions
// ============================================

function mapPostRowToBlogPost(row: PostRow): BlogPost {
  return {
    id: row.id,
    title: row.title,
    description: row.description || '',
    image: row.image || '',
    category: row.category || 'Mindset',
    date: new Date(row.created_at).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }),
    readTime: row.read_time,
    content: row.content || '',
    aiPrompt: row.ai_prompt || '',
  };
}

function mapProductRowToShopProduct(row: ProductRow): ShopProduct {
  return {
    id: row.id,
    title: row.title,
    description: row.description || '',
    image: row.image || '',
    category: row.category || 'Mindset',
    price: row.price || '',
    originalPrice: row.original_price || '',
    stripeLink: row.stripe_link || '',
    aiPrompt: row.ai_prompt || '',
  };
}

function getFallbackChatResponse(message: string, context?: { product?: ShopProduct; blog?: BlogPost }): string {
  const lowerMessage = message.toLowerCase();
  
  if (context?.product) {
    if (lowerMessage.includes('price') || lowerMessage.includes('cost')) {
      return `${context.product.title} is currently available for ${context.product.price} (${context.product.originalPrice} value).`;
    }
    if (lowerMessage.includes('buy') || lowerMessage.includes('purchase')) {
      return `You can purchase ${context.product.title} through our secure checkout.`;
    }
    return `Thanks for your interest in ${context.product.title}! How can I help you learn more about it?`;
  }
  
  if (context?.blog) {
    return `Thanks for reading "${context.blog.title}"! What would you like to know more about?`;
  }
  
  return "Thanks for your message! I'm here to help with any questions about our content and products.";
}