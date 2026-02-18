# Database — Supabase Setup

This directory contains the PostgreSQL schema for the platform.

---

## Quick Setup

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor** in your Supabase dashboard
3. Paste and run the contents of `schema.sql`

---

## Tables

### `posts`
Blog posts managed in the admin dashboard.

| Column | Type | Description |
|--------|------|-------------|
| `id` | uuid | Primary key |
| `title` | text | Post title |
| `slug` | text | URL-friendly identifier (unique) |
| `description` | text | SEO meta description |
| `content` | text | Full post content (HTML) |
| `image` | text | Cover image URL |
| `category` | text | `Mindset` \| `Skillset` \| `Toolset` |
| `read_time` | text | e.g. `5 min read` |
| `ai_prompt` | text | Suggested AI prompt for readers |
| `published` | boolean | Only published posts are served publicly |
| `created_at` | timestamptz | Auto-set on insert |

### `products`
Digital products available in the shop.

| Column | Type | Description |
|--------|------|-------------|
| `id` | uuid | Primary key |
| `title` | text | Product title |
| `description` | text | Short description |
| `image` | text | Product image URL |
| `category` | text | `Mindset` \| `Skillset` \| `Toolset` |
| `price` | text | Display price (e.g. `$49`) |
| `original_price` | text | Original/crossed-out price (e.g. `$99`) |
| `stripe_link` | text | Stripe payment link URL |
| `ai_prompt` | text | Suggested AI prompt for customers |
| `sort_order` | int | Display order |
| `active` | boolean | Only active products are served publicly |
| `created_at` | timestamptz | Auto-set on insert |

### `subscribers`
Newsletter subscribers.

| Column | Type | Description |
|--------|------|-------------|
| `id` | uuid | Primary key |
| `email` | text | Email address (unique) |
| `source` | text | Where they subscribed from (e.g. `website`) |
| `created_at` | timestamptz | Subscribe date |

### `settings`
Key-value store for site configuration (AI settings, etc.)

| Column | Type | Description |
|--------|------|-------------|
| `key` | text | Setting key (primary key) |
| `value` | jsonb | Setting value |
| `updated_at` | timestamptz | Last updated |

---

## Row Level Security (RLS)

The schema enables RLS on all tables:

- **Public read:** `posts` (published only), `products` (active only), `settings` — readable without auth
- **Admin write:** All write operations require an authenticated Supabase session (enforced server-side via `SUPABASE_SERVICE_ROLE_KEY`)

---

## Credentials

Copy from your Supabase project dashboard under **Settings → API**:

| Value | Where to use |
|-------|-------------|
| Project URL | `NEXT_PUBLIC_SUPABASE_URL` in admin `.env.local` |
| `anon` key | `NEXT_PUBLIC_SUPABASE_ANON_KEY` in admin `.env.local` |
| `service_role` key | `SUPABASE_SERVICE_ROLE_KEY` in admin `.env.local` (server-only) |

> ⚠️ Never expose the `service_role` key to the browser. It bypasses all Row Level Security policies.
