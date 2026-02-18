import { BlogPost, ShopProduct } from './types';

// ============================================================
// AdminClient — typed SDK for calling the admin app's Public API
//
// Usage (server-side Next.js):
//   const client = new AdminClient(process.env.ADMIN_API_URL!, process.env.ADMIN_API_KEY!);
//   const { data: posts } = await client.getPosts();
// ============================================================

export class AdminClient {
  private baseUrl: string;
  private apiKey: string;

  constructor(baseUrl: string, apiKey: string) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.apiKey = apiKey;
  }

  private async request<T>(path: string, params?: Record<string, string>): Promise<{ data: T | null; error: string | null }> {
    const url = new URL(`${this.baseUrl}/api/public/`);
    if (params) {
      Object.entries(params).forEach(([k, v]) => v && url.searchParams.set(k, v));
    }
    // Add path as resource param if no resource already set
    if (path && !url.searchParams.get('resource')) {
      url.searchParams.set('resource', path);
    }

    try {
      // Next.js extends RequestInit with { next: { revalidate } } — cast needed
      const init = { headers: { Authorization: `Bearer ${this.apiKey}` }, next: { revalidate: 60 } } as RequestInit;
      const res = await fetch(url.toString(), init);
      const json = await res.json();
      if (!res.ok) return { data: null, error: json.error || `HTTP ${res.status}` };
      return { data: json.data as T, error: null };
    } catch (err) {
      return { data: null, error: err instanceof Error ? err.message : 'Request failed' };
    }
  }

  async getPosts(params?: { category?: string; limit?: string; offset?: string }): Promise<{ data: BlogPost[] | null; error: string | null }> {
    return this.request<BlogPost[]>('posts', params ? { resource: 'posts', ...params } : { resource: 'posts' });
  }

  async getPost(idOrSlug: string, isSlug = false): Promise<{ data: BlogPost | null; error: string | null }> {
    const param: Record<string, string> = isSlug
      ? { resource: 'post', slug: idOrSlug }
      : { resource: 'post', id: idOrSlug };
    return this.request<BlogPost>('post', param);
  }

  async getProducts(params?: { category?: string }): Promise<{ data: ShopProduct[] | null; error: string | null }> {
    return this.request<ShopProduct[]>('products', params ? { resource: 'products', ...params } : { resource: 'products' });
  }

  async getProduct(id: string): Promise<{ data: ShopProduct | null; error: string | null }> {
    return this.request<ShopProduct>('product', { resource: 'product', id });
  }

  async getSettings(): Promise<{ data: Record<string, unknown> | null; error: string | null }> {
    return this.request<Record<string, unknown>>('settings', { resource: 'settings' });
  }

  /** Send a chat message. API keys are NOT passed — the server handles auth. */
  async chat(messages: { role: string; content: string }[], context?: Record<string, unknown>): Promise<{ response: string; error?: string }> {
    try {
      const res = await fetch(`${this.baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${this.apiKey}` },
        body: JSON.stringify({ messages, context }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) return { response: '', error: json.error || `HTTP ${res.status}` };
      return { response: json.response };
    } catch (err) {
      return { response: '', error: err instanceof Error ? err.message : 'Chat request failed' };
    }
  }
}

// Singleton instance — use this in Next.js App Router pages
export function getAdminClient(): AdminClient {
  const url = process.env.ADMIN_API_URL;
  const key = process.env.ADMIN_API_KEY;

  if (!url || !key) {
    throw new Error(
      'ADMIN_API_URL and ADMIN_API_KEY must be set in .env.local.\n' +
      'Set ADMIN_API_URL to your deployed admin app URL.'
    );
  }

  return new AdminClient(url, key);
}
