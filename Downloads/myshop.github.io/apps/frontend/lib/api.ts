/**
 * Frontend data-fetching layer.
 * Calls the admin API via AdminClient — zero direct Supabase access.
 * Falls back to static demo data if the admin API is unavailable.
 */
import { BlogPost, ShopProduct } from './types';
import { getAdminClient } from './client-sdk';

function getClient() {
  try {
    return getAdminClient();
  } catch {
    return null;
  }
}

// ── Blog Posts ────────────────────────────────────────────────

export async function getBlogPosts(category?: string): Promise<BlogPost[]> {
  const client = getClient();
  if (!client) return getFallbackBlogPosts();

  const { data, error } = await client.getPosts(category ? { category } : undefined);
  if (error || !data?.length) return getFallbackBlogPosts();

  return data.map(normalizePost);
}

export async function getBlogPost(idOrSlug: string): Promise<BlogPost | null> {
  const client = getClient();
  if (!client) return null;

  // Try slug first, then id
  const isUuid = /^[0-9a-f-]{36}$/.test(idOrSlug);
  const { data, error } = await client.getPost(idOrSlug, !isUuid);
  if (error || !data) return null;
  return normalizePost(data);
}

// ── Products ──────────────────────────────────────────────────

export async function getProducts(category?: string): Promise<ShopProduct[]> {
  const client = getClient();
  if (!client) return getFallbackProducts();

  const { data, error } = await client.getProducts(category ? { category } : undefined);
  if (error || !data?.length) return getFallbackProducts();

  return data.map(normalizeProduct);
}

// ── Settings ──────────────────────────────────────────────────

export async function getSiteSettings(): Promise<Record<string, unknown>> {
  const client = getClient();
  if (!client) return {};
  const { data } = await client.getSettings();
  return data || {};
}

// ── Normalizers ───────────────────────────────────────────────
// Transform DB rows (snake_case) → frontend types (camelCase)

// Raw API row may include snake_case fields alongside the typed camelCase ones
type RawPost = BlogPost & { created_at?: string; read_time?: string; ai_prompt?: string };
type RawProduct = ShopProduct & { original_price?: string; stripe_link?: string; ai_prompt?: string };

function normalizePost(raw: RawPost): BlogPost {
  return {
    id: raw.id,
    title: raw.title,
    description: raw.description || '',
    image: raw.image || '',
    category: raw.category || 'Mindset',
    date: raw.date || formatDate(raw.created_at || new Date().toISOString()),
    readTime: raw.readTime || raw.read_time || '5 min read',
    content: raw.content || '',
    aiPrompt: raw.aiPrompt || raw.ai_prompt || '',
  };
}

function normalizeProduct(raw: RawProduct): ShopProduct {
  return {
    id: raw.id,
    title: raw.title,
    description: raw.description || '',
    image: raw.image || '',
    category: raw.category || 'Mindset',
    price: raw.price || '',
    originalPrice: raw.originalPrice || raw.original_price || '',
    stripeLink: raw.stripeLink || raw.stripe_link || '',
    aiPrompt: raw.aiPrompt || raw.ai_prompt || '',
  };
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric',
  });
}

// ── Aliases & Extra Functions ─────────────────────────────────

/** Alias so components can import getShopProducts like the original app */
export const getShopProducts = getProducts;

export async function subscribeToNewsletter(email: string): Promise<{ success: boolean; message: string }> {
  const webhookUrl = process.env.NEXT_PUBLIC_N8N_NEWSLETTER_WEBHOOK;
  if (webhookUrl) {
    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, source: 'website', timestamp: new Date().toISOString() }),
      });
      if (!response.ok) throw new Error('Failed to subscribe');
      return { success: true, message: 'Successfully subscribed!' };
    } catch {
      return { success: false, message: 'Failed to subscribe. Please try again.' };
    }
  }
  // Try admin API subscriber endpoint if available
  const client = getClient();
  if (client) {
    try {
      const res = await fetch(`${process.env.ADMIN_API_URL}/api/public`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.ADMIN_API_KEY}`,
        },
        body: JSON.stringify({ resource: 'subscribe', email }),
      });
      if (res.ok) return { success: true, message: 'Successfully subscribed!' };
    } catch { /* fall through */ }
  }
  return { success: false, message: 'Newsletter subscription is not configured.' };
}

// ── Static Fallbacks ──────────────────────────────────────────

function getFallbackBlogPosts(): BlogPost[] {
  return [
    {
      id: '1', title: 'The Power of Growth Mindset', description: 'Unlock your potential by embracing challenges and learning from failure.',
      image: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800', category: 'Mindset',
      date: 'January 15, 2025', readTime: '5 min read', content: '<p>Loading content...</p>', aiPrompt: '',
    },
    {
      id: '2', title: 'Master These 5 Essential Skills', description: 'The key abilities that separate high performers from the rest.',
      image: 'https://images.unsplash.com/photo-1552664730-d307ca884978?w=800', category: 'Skillset',
      date: 'February 2, 2025', readTime: '7 min read', content: '<p>Loading content...</p>', aiPrompt: '',
    },
  ];
}

function getFallbackProducts(): ShopProduct[] {
  return [
    {
      id: '1', title: 'Growth Mindset Masterclass', description: 'Transform your thinking with this comprehensive digital course.',
      image: 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=800', category: 'Mindset',
      price: '$49', originalPrice: '$99', stripeLink: '', aiPrompt: '',
    },
  ];
}
