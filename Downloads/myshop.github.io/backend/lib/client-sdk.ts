/**
 * Admin Panel Client SDK
 * 
 * Use this SDK to connect any app to the Admin Microservice
 * 
 * Installation:
 *   1. Copy this file to your project
 *   2. Set ADMIN_API_URL and ADMIN_API_KEY in your environment
 * 
 * Usage:
 *   import { AdminClient } from './client-sdk'
 *   const client = new AdminClient('https://admin.yourdomain.com', 'sk_xxx')
 *   const posts = await client.getPosts()
 */

export class AdminClient {
  private baseUrl: string;
  private apiKey: string;

  constructor(baseUrl: string, apiKey: string) {
    this.baseUrl = baseUrl.replace(/\/$/, ''); // Remove trailing slash
    this.apiKey = apiKey;
  }

  private async request(resource: string, params?: Record<string, string>) {
    const url = new URL(`${this.baseUrl}/api/public`);
    url.searchParams.set('resource', resource);
    
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        url.searchParams.set(key, value);
      });
    }

    const response = await fetch(url.toString(), {
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || `HTTP ${response.status}`);
    }

    return response.json();
  }

  // Posts
  async getPosts(options?: { category?: string; limit?: number; offset?: number }) {
    const params: Record<string, string> = {};
    if (options?.category) params.category = options.category;
    if (options?.limit) params.limit = String(options.limit);
    if (options?.offset) params.offset = String(options.offset);
    
    return this.request('posts', params);
  }

  async getPost(id: string) {
    return this.request('post', { id });
  }

  // Products
  async getProducts(options?: { category?: string }) {
    const params: Record<string, string> = {};
    if (options?.category) params.category = options.category;
    
    return this.request('products', params);
  }

  async getProduct(id: string) {
    return this.request('product', { id });
  }

  // Subscribers
  async getSubscribers(limit?: number) {
    const params: Record<string, string> = {};
    if (limit) params.limit = String(limit);
    
    return this.request('subscribers', params);
  }

  // Settings
  async getSettings() {
    return this.request('settings');
  }
}

// React Hook for easy integration
export function useAdminClient(baseUrl: string, apiKey: string) {
  return new AdminClient(baseUrl, apiKey);
}

// Next.js API Route Helper
// Use this in your Next.js app to proxy requests to the admin service
export async function proxyToAdmin(
  adminUrl: string,
  apiKey: string,
  resource: string,
  params?: Record<string, string>
) {
  const client = new AdminClient(adminUrl, apiKey);
  // Use the public methods instead of private request
  switch (resource) {
    case 'posts':
      return client.getPosts(params as any);
    case 'post':
      return client.getPost(params?.id || '');
    case 'products':
      return client.getProducts(params as any);
    case 'product':
      return client.getProduct(params?.id || '');
    case 'subscribers':
      return client.getSubscribers(params?.limit ? Number(params.limit) : undefined);
    case 'settings':
      return client.getSettings();
    default:
      throw new Error(`Unknown resource: ${resource}`);
  }
}

/**
 * Integration Examples:
 * 
 * // Next.js getStaticProps
 * export async function getStaticProps() {
 *   const client = new AdminClient(process.env.ADMIN_API_URL!, process.env.ADMIN_API_KEY!);
 *   const { data: posts } = await client.getPosts();
 *   return { props: { posts }, revalidate: 60 };
 * }
 * 
 * // React Component
 * function Blog() {
 *   const [posts, setPosts] = useState([]);
 *   
 *   useEffect(() => {
 *     const client = new AdminClient(ADMIN_URL, API_KEY);
 *     client.getPosts().then(res => setPosts(res.data));
 *   }, []);
 *   
 *   return <div>{posts.map(p => <PostCard key={p.id} post={p} />)}</div>;
 * }
 * 
 * // Vue.js
 * async mounted() {
 *   const client = new AdminClient(import.meta.env.VITE_ADMIN_URL, import.meta.env.VITE_ADMIN_KEY);
 *   this.posts = (await client.getPosts()).data;
 * }
 */