import { NextRequest, NextResponse } from 'next/server';
import { validateApiKey } from '@/backend/lib/tenant';
import { supabase } from '@/backend/lib/supabase';

// Public API for client apps to fetch content
// Requires API key authentication

export async function GET(request: NextRequest) {
  // Validate API key
  const authHeader = request.headers.get('Authorization') || request.headers.get('X-Api-Key');
  const { valid, tenant } = validateApiKey(authHeader);

  if (!valid || !tenant) {
    return NextResponse.json(
      { error: 'Unauthorized. Provide valid API key in Authorization header or X-Api-Key.' },
      { status: 401 }
    );
  }

  const searchParams = request.nextUrl.searchParams;
  const resource = searchParams.get('resource') || 'posts';

  try {
    let data: any = null;

    switch (resource) {
      case 'posts':
        data = await fetchPosts(searchParams);
        break;
      case 'post':
        data = await fetchPost(searchParams);
        break;
      case 'products':
        data = await fetchProducts(searchParams);
        break;
      case 'product':
        data = await fetchProduct(searchParams);
        break;
      case 'subscribers':
        data = await fetchSubscribers(searchParams);
        break;
      case 'settings':
        data = await fetchSettings();
        break;
      default:
        return NextResponse.json(
          { error: `Unknown resource: ${resource}` },
          { status: 404 }
        );
    }

    return NextResponse.json({
      success: true,
      tenant: tenant.slug,
      data,
    });
  } catch (error) {
    console.error(`API error for ${resource}:`, error);
    return NextResponse.json(
      { error: 'Failed to fetch data' },
      { status: 500 }
    );
  }
}

// Fetch posts
async function fetchPosts(params: URLSearchParams) {
  const category = params.get('category');
  const limit = parseInt(params.get('limit') || '20');
  const offset = parseInt(params.get('offset') || '0');

  let query = supabase
    .from('posts')
    .select('id, title, description, image, category, created_at, read_time')
    .eq('published', true)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (category) {
    query = query.eq('category', category);
  }

  const { data, error } = await query;

  if (error) throw error;
  return data;
}

// Fetch single post
async function fetchPost(params: URLSearchParams) {
  const id = params.get('id');
  const slug = params.get('slug');

  if (!id && !slug) {
    throw new Error('Provide id or slug parameter');
  }

  let query = supabase.from('posts').select('*').eq('published', true);

  if (id) {
    query = query.eq('id', id);
  } else if (slug) {
    query = query.eq('id', slug);
  }

  const { data, error } = await query.single();

  if (error) throw error;
  return data;
}

// Fetch products
async function fetchProducts(params: URLSearchParams) {
  const category = params.get('category');

  let query = supabase
    .from('products')
    .select('id, title, description, image, category, price, original_price')
    .eq('active', true)
    .order('created_at', { ascending: false });

  if (category) {
    query = query.eq('category', category);
  }

  const { data, error } = await query;

  if (error) throw error;
  return data;
}

// Fetch single product
async function fetchProduct(params: URLSearchParams) {
  const id = params.get('id');

  if (!id) {
    throw new Error('Provide id parameter');
  }

  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('id', id)
    .eq('active', true)
    .single();

  if (error) throw error;
  return data;
}

// Fetch subscribers
async function fetchSubscribers(params: URLSearchParams) {
  const limit = parseInt(params.get('limit') || '100');

  const { data, error } = await supabase
    .from('subscribers')
    .select('email, created_at')
    .eq('active', true)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw error;
  
  return {
    count: data?.length || 0,
    emails: data?.map(s => s.email) || [],
  };
}

// Fetch settings
async function fetchSettings() {
  const { data, error } = await supabase
    .from('settings')
    .select('key, value');

  if (error) throw error;

  const settings: Record<string, string> = {};
  data?.forEach((item: any) => {
    settings[item.key] = item.value;
  });

  return settings;
}