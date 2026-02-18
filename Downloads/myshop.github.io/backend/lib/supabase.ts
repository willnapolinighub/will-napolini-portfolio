import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Database types
export type DbType = 'posts' | 'products' | 'subscribers' | 'analytics' | 'settings';

// Connection config interface
interface DbConnection {
  url: string;
  anonKey: string;
  connected?: boolean;
}

// Default connection from environment (for settings DB)
const defaultUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const defaultKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Cache for connections
const clientCache = new Map<string, SupabaseClient>();

// Fetch DB connections from settings
async function getDbConnections(): Promise<Record<string, DbConnection>> {
  try {
    // Use default client to fetch settings
    const defaultClient = createClient(defaultUrl, defaultKey);
    const { data, error } = await defaultClient
      .from('settings')
      .select('value')
      .eq('key', 'db_connections')
      .single();

    if (error || !data) {
      return {};
    }

    return data.value as Record<string, DbConnection>;
  } catch (error) {
    console.error('Failed to fetch DB connections:', error);
    return {};
  }
}

// Get or create a Supabase client for a specific database type
export async function getSupabaseClient(dbType: DbType): Promise<SupabaseClient> {
  // For settings, always use the default connection
  if (dbType === 'settings') {
    if (!clientCache.has('settings')) {
      clientCache.set('settings', createClient(defaultUrl, serviceKey || defaultKey));
    }
    return clientCache.get('settings')!;
  }

  // Check cache first
  if (clientCache.has(dbType)) {
    return clientCache.get(dbType)!;
  }

  // Fetch connections from settings
  const connections = await getDbConnections();
  const connection = connections[dbType];

  if (!connection || !connection.url || !connection.anonKey) {
    // Fall back to default connection if not configured
    console.warn(`No connection configured for ${dbType}, using default`);
    if (!clientCache.has('default')) {
      clientCache.set('default', createClient(defaultUrl, defaultKey));
    }
    return clientCache.get('default')!;
  }

  // Create and cache client
  const client = createClient(connection.url, connection.anonKey);
  clientCache.set(dbType, client);

  return client;
}

// Sync function for client-side (uses default connection)
export function getSupabaseClientSync(): SupabaseClient {
  return createClient(defaultUrl, defaultKey);
}

// Test a database connection
export async function testDbConnection(url: string, anonKey: string): Promise<{ success: boolean; error?: string }> {
  try {
    const client = createClient(url, anonKey);
    const { error } = await client.from('settings').select('key').limit(1);
    
    if (error && error.code !== 'PGRST116') {
      return { success: false, error: error.message };
    }
    
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Connection failed' };
  }
}

// Clear connection cache (useful when updating settings)
export function clearConnectionCache(): void {
  clientCache.clear();
}

// Check if Supabase is configured
export const isSupabaseConfigured = !!(defaultUrl && defaultKey);

// Types for database rows
export interface PostRow {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  content: string | null;
  image: string | null;
  category: 'Mindset' | 'Skillset' | 'Toolset' | null;
  ai_prompt: string | null;
  published: boolean;
  read_time: string;
  created_at: string;
  updated_at: string;
}

export interface ProductRow {
  id: string;
  title: string;
  description: string | null;
  image: string | null;
  category: 'Mindset' | 'Skillset' | 'Toolset' | null;
  price: string | null;
  original_price: string | null;
  stripe_link: string | null;
  ai_prompt: string | null;
  active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

// Default export for backwards compatibility
export const supabase = createClient(defaultUrl, defaultKey);
