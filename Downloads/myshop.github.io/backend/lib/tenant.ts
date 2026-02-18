// Tenant/Project Configuration for Multi-App Support
// This allows the admin to serve multiple client applications

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  api_key: string;
  webhook_url?: string;
  features: {
    blog: boolean;
    shop: boolean;
    subscribers: boolean;
    ai_assistant: boolean;
  };
  branding: {
    site_name: string;
    logo_url?: string;
    primary_color?: string;
  };
  database: {
    type: 'supabase' | 'firebase' | 'custom';
    url: string;
    anon_key?: string;
  };
  created_at: string;
  is_active: boolean;
}

// Default tenant configuration (current app)
export const DEFAULT_TENANT: Tenant = {
  id: 'default',
  name: 'Will Napolini',
  slug: 'will-napolini',
  api_key: process.env.ADMIN_API_KEY || '',
  webhook_url: process.env.ADMIN_WEBHOOK_URL,
  features: {
    blog: true,
    shop: true,
    subscribers: true,
    ai_assistant: true,
  },
  branding: {
    site_name: 'Will Napolini',
    logo_url: '/logo.png',
    primary_color: '#4ade80',
  },
  database: {
    type: 'supabase',
    url: process.env.NEXT_PUBLIC_SUPABASE_URL || '',
    anon_key: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  },
  created_at: new Date().toISOString(),
  is_active: true,
};

// Tenant management functions
export async function getTenantByApiKey(apiKey: string): Promise<Tenant | null> {
  // For now, return default tenant if API key matches
  // In production, this would query a tenants table
  if (apiKey === process.env.ADMIN_API_KEY) {
    return DEFAULT_TENANT;
  }
  return null;
}

export async function getTenantById(id: string): Promise<Tenant | null> {
  // For now, only support default tenant
  if (id === 'default') {
    return DEFAULT_TENANT;
  }
  return null;
}

export function validateApiKey(authHeader: string | null): { valid: boolean; tenant?: Tenant } {
  if (!authHeader) {
    return { valid: false };
  }

  // Support both "Bearer xxx" and "xxx" formats
  const apiKey = authHeader.startsWith('Bearer ') 
    ? authHeader.slice(7) 
    : authHeader;

  // Check against default tenant first
  if (apiKey === process.env.ADMIN_API_KEY) {
    return { valid: true, tenant: DEFAULT_TENANT };
  }

  return { valid: false };
}

// Webhook notification system
export async function notifyTenant(tenant: Tenant, event: string, data: any) {
  if (!tenant.webhook_url) {
    console.log(`No webhook URL for tenant ${tenant.name}`);
    return;
  }

  try {
    await fetch(tenant.webhook_url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Admin-Event': event,
        'X-Admin-Tenant': tenant.id,
      },
      body: JSON.stringify({
        event,
        tenant: tenant.id,
        data,
        timestamp: new Date().toISOString(),
      }),
    });
    console.log(`Webhook sent to ${tenant.name}: ${event}`);
  } catch (error) {
    console.error(`Webhook failed for ${tenant.name}:`, error);
  }
}