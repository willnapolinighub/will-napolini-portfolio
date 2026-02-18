import { createClient } from '@supabase/supabase-js';
import { BlogPost, ShopProduct, Category } from '@/lib/types';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

// Client-side supabase (limited by RLS)
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Admin client with service role key (bypasses RLS)
export function getAdminClient() {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceRoleKey || serviceRoleKey === 'your-service-role-key-here') {
    // Fallback to anon key if service role not configured
    console.warn('Service role key not configured, using anon key');
    return supabase;
  }
  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

// ============================================
// Posts API (Admin)
// ============================================

export async function getAdminPosts(): Promise<BlogPost[]> {
  const client = getAdminClient();
  const { data, error } = await client
    .from('posts')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching posts:', error);
    return [];
  }

  return data.map(mapPostRowToBlogPost);
}

export async function getAdminPostById(id: string): Promise<BlogPost | null> {
  const client = getAdminClient();
  const { data, error } = await client
    .from('posts')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    console.error('Error fetching post:', error);
    return null;
  }

  return mapPostRowToBlogPost(data);
}

export async function createPost(post: {
  title: string;
  slug: string;
  description?: string;
  content?: string;
  image?: string;
  category: 'Mindset' | 'Skillset' | 'Toolset';
  ai_prompt?: string;
  read_time?: string;
  published?: boolean;
}): Promise<{ success: boolean; data?: BlogPost; error?: string }> {
  const client = getAdminClient();
  const { data, error } = await client
    .from('posts')
    .insert([{
      title: post.title,
      slug: post.slug,
      description: post.description || '',
      content: post.content || '',
      image: post.image || '',
      category: post.category,
      ai_prompt: post.ai_prompt || '',
      read_time: post.read_time || '5 min read',
      published: post.published ?? true,
    }])
    .select()
    .single();

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true, data: mapPostRowToBlogPost(data) };
}

export async function updatePost(id: string, updates: Partial<{
  title: string;
  slug: string;
  description: string;
  content: string;
  image: string;
  category: 'Mindset' | 'Skillset' | 'Toolset';
  ai_prompt: string;
  read_time: string;
  published: boolean;
}>): Promise<{ success: boolean; error?: string }> {
  const client = getAdminClient();
  const { error } = await client
    .from('posts')
    .update(updates)
    .eq('id', id);

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true };
}

export async function deletePost(id: string): Promise<{ success: boolean; error?: string }> {
  const client = getAdminClient();
  const { error } = await client
    .from('posts')
    .delete()
    .eq('id', id);

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true };
}

// ============================================
// Products API (Admin)
// ============================================

export async function getAdminProducts(): Promise<ShopProduct[]> {
  const client = getAdminClient();
  const { data, error } = await client
    .from('products')
    .select('*')
    .order('sort_order', { ascending: true });

  if (error) {
    console.error('Error fetching products:', error);
    return [];
  }

  return data.map(mapProductRowToShopProduct);
}

export async function getAdminProductById(id: string): Promise<ShopProduct | null> {
  const client = getAdminClient();
  const { data, error } = await client
    .from('products')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    console.error('Error fetching product:', error);
    return null;
  }

  return mapProductRowToShopProduct(data);
}

export async function createProduct(product: {
  title: string;
  description?: string;
  image?: string;
  category: 'Mindset' | 'Skillset' | 'Toolset';
  price?: string;
  original_price?: string;
  stripe_link?: string;
  ai_prompt?: string;
  sort_order?: number;
  active?: boolean;
}): Promise<{ success: boolean; data?: ShopProduct; error?: string }> {
  const client = getAdminClient();
  const { data, error } = await client
    .from('products')
    .insert([{
      title: product.title,
      description: product.description || '',
      image: product.image || '',
      category: product.category,
      price: product.price || '',
      original_price: product.original_price || '',
      stripe_link: product.stripe_link || '',
      ai_prompt: product.ai_prompt || '',
      sort_order: product.sort_order ?? 0,
      active: product.active ?? true,
    }])
    .select()
    .single();

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true, data: mapProductRowToShopProduct(data) };
}

export async function updateProduct(id: string, updates: Partial<{
  title: string;
  description: string;
  image: string;
  category: 'Mindset' | 'Skillset' | 'Toolset';
  price: string;
  original_price: string;
  stripe_link: string;
  ai_prompt: string;
  sort_order: number;
  active: boolean;
}>): Promise<{ success: boolean; error?: string }> {
  const client = getAdminClient();
  const { error } = await client
    .from('products')
    .update(updates)
    .eq('id', id);

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true };
}

export async function deleteProduct(id: string): Promise<{ success: boolean; error?: string }> {
  const client = getAdminClient();
  const { error } = await client
    .from('products')
    .delete()
    .eq('id', id);

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true };
}

// ============================================
// Subscribers API (Admin)
// ============================================

export interface AdminSubscriber {
  id: string;
  email: string;
  name: string | null;
  source: string;
  subscribed_at: string;
  unsubscribed_at: string | null;
  active: boolean;
}

export async function getAdminSubscribers(): Promise<AdminSubscriber[]> {
  const client = getAdminClient();
  const { data, error } = await client
    .from('subscribers')
    .select('*')
    .order('subscribed_at', { ascending: false });

  if (error) {
    console.error('Error fetching subscribers:', error);
    return [];
  }

  return data;
}

export async function getSubscribersCount(): Promise<number> {
  const client = getAdminClient();
  const { count, error } = await client
    .from('subscribers')
    .select('*', { count: 'exact', head: true })
    .eq('active', true);

  if (error) {
    console.error('Error counting subscribers:', error);
    return 0;
  }

  return count || 0;
}

// ============================================
// Stats API
// ============================================

export async function getDashboardStats() {
  const client = getAdminClient();
  
  // Get counts in parallel
  const [postsResult, productsResult, subscribersResult] = await Promise.all([
    client.from('posts').select('id', { count: 'exact', head: true }),
    client.from('products').select('id', { count: 'exact', head: true }).eq('active', true),
    client.from('subscribers').select('id', { count: 'exact', head: true }).eq('active', true),
  ]);

  return {
    postsCount: postsResult.count || 0,
    productsCount: productsResult.count || 0,
    subscribersCount: subscribersResult.count || 0,
    viewsCount: 0, // TODO: implement analytics
  };
}

// ============================================
// Helper Functions
// ============================================

interface PostRow {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  content: string | null;
  image: string | null;
  category: 'Mindset' | 'Skillset' | 'Toolset';
  ai_prompt: string | null;
  published: boolean;
  read_time: string;
  created_at: string;
  updated_at: string;
}

interface ProductRow {
  id: string;
  title: string;
  description: string | null;
  image: string | null;
  category: 'Mindset' | 'Skillset' | 'Toolset';
  price: string | null;
  original_price: string | null;
  stripe_link: string | null;
  ai_prompt: string | null;
  active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

function mapPostRowToBlogPost(row: PostRow): BlogPost {
  return {
    id: row.id,
    title: row.title,
    description: row.description || '',
    image: row.image || '',
    category: row.category,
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
    category: row.category,
    price: row.price || '',
    originalPrice: row.original_price || '',
    stripeLink: row.stripe_link || '',
    aiPrompt: row.ai_prompt || '',
  };
}