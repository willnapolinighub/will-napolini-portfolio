-- ============================================================
-- Schema for myshop.github.io
-- Run this in Supabase SQL Editor to set up tables + RLS
-- ============================================================

-- ── Extensions ──────────────────────────────────────────────
create extension if not exists "uuid-ossp";

-- ── Posts ───────────────────────────────────────────────────
create table if not exists public.posts (
  id          uuid primary key default uuid_generate_v4(),
  title       text not null,
  slug        text unique not null,
  description text,
  content     text,
  image       text,
  category    text check (category in ('Mindset', 'Skillset', 'Toolset')),
  ai_prompt   text,
  published   boolean not null default true,
  read_time   text not null default '5 min read',
  views       integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Migration: add views to existing tables
alter table public.posts add column if not exists views integer not null default 0;

create index if not exists posts_slug_idx on public.posts (slug);
create index if not exists posts_category_idx on public.posts (category);
create index if not exists posts_published_idx on public.posts (published);

-- ── Products ─────────────────────────────────────────────────
create table if not exists public.products (
  id             uuid primary key default uuid_generate_v4(),
  title          text not null,
  description    text,
  image          text,
  category       text check (category in ('Mindset', 'Skillset', 'Toolset')),
  price          text,
  original_price text,
  stripe_link    text,
  ai_prompt      text,
  sort_order     integer not null default 0,
  active         boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- Migration: Add Stripe integration fields
alter table public.products add column if not exists stripe_product_id text;
alter table public.products add column if not exists stripe_price_id text;
alter table public.products add column if not exists stripe_payment_link_id text;
alter table public.products add column if not exists price_cents integer;
alter table public.products add column if not exists original_price_cents integer;
alter table public.products add column if not exists currency text default 'usd';
alter table public.products add column if not exists stripe_synced_at timestamptz;
alter table public.products add column if not exists stripe_sync_status text default 'not_synced';

create index if not exists products_category_idx on public.products (category);
create index if not exists products_active_idx on public.products (active);
create index if not exists products_sort_idx on public.products (sort_order);
create index if not exists products_stripe_product_idx on public.products (stripe_product_id);

-- ── Subscribers ──────────────────────────────────────────────
create table if not exists public.subscribers (
  id              uuid primary key default uuid_generate_v4(),
  email           text unique not null,
  name            text,
  source          text not null default 'website',
  subscribed_at   timestamptz not null default now(),
  unsubscribed_at timestamptz,
  active          boolean not null default true
);

create index if not exists subscribers_email_idx on public.subscribers (email);
create index if not exists subscribers_active_idx on public.subscribers (active);

-- ── Settings ─────────────────────────────────────────────────
create table if not exists public.settings (
  key        text primary key,
  value      jsonb not null default '{}',
  updated_at timestamptz not null default now()
);

-- Insert default settings
insert into public.settings (key, value) values
  ('profile', '{"name":"Will Napolini","bio":"","avatar":""}'),
  ('chat_ai', '{"provider":"ollama","model":"qwen3:0.6b","endpoint":"http://127.0.0.1:11434/api/chat","systemPrompt":"You are a helpful assistant.","enableProductChat":true,"enableBlogChat":true}'),
  ('contact', '{"email":"","telegram":"","whatsapp":"","instagram":""}'),
  ('portfolio', '{"items":[]}')
on conflict (key) do nothing;

-- ── Admin Users (linked to Supabase Auth) ────────────────────
create table if not exists public.admin_users (
  id         uuid primary key references auth.users(id) on delete cascade,
  email      text not null,
  role       text not null default 'admin',
  created_at timestamptz not null default now()
);

-- ── Auto-update updated_at ────────────────────────────────────
create or replace function public.handle_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists posts_updated_at on public.posts;
create trigger posts_updated_at
  before update on public.posts
  for each row execute function public.handle_updated_at();

drop trigger if exists products_updated_at on public.products;
create trigger products_updated_at
  before update on public.products
  for each row execute function public.handle_updated_at();

-- ── Row Level Security ────────────────────────────────────────
-- Enable RLS on all tables
alter table public.posts enable row level security;
alter table public.products enable row level security;
alter table public.subscribers enable row level security;
alter table public.settings enable row level security;
alter table public.admin_users enable row level security;

-- ── Drop existing policies (idempotent) ──────────────────────
drop policy if exists "Public can read published posts" on public.posts;
drop policy if exists "Admins can do everything on posts" on public.posts;
drop policy if exists "Public can read active products" on public.products;
drop policy if exists "Admins can do everything on products" on public.products;
drop policy if exists "Admins can do everything on subscribers" on public.subscribers;
drop policy if exists "Public can subscribe" on public.subscribers;
drop policy if exists "Public can read settings" on public.settings;
drop policy if exists "Admins can update settings" on public.settings;
drop policy if exists "Admins can read admin_users" on public.admin_users;

-- Helper: check if the current user is an admin
create or replace function public.is_admin()
returns boolean language sql security definer as $$
  select exists (
    select 1 from public.admin_users
    where id = auth.uid()
  );
$$;

-- Posts: anyone can read published posts; admins can write
create policy "Public can read published posts"
  on public.posts for select
  using (published = true);

create policy "Admins can do everything on posts"
  on public.posts for all
  using (public.is_admin())
  with check (public.is_admin());

-- Products: anyone can read active products; admins can write
create policy "Public can read active products"
  on public.products for select
  using (active = true);

create policy "Admins can do everything on products"
  on public.products for all
  using (public.is_admin())
  with check (public.is_admin());

-- Subscribers: anyone can insert (subscribe); admins can read/write
create policy "Public can subscribe"
  on public.subscribers for insert
  with check (true);

create policy "Admins can do everything on subscribers"
  on public.subscribers for all
  using (public.is_admin())
  with check (public.is_admin());

-- Settings: anyone can read; admins can write
create policy "Public can read settings"
  on public.settings for select
  using (true);

create policy "Admins can update settings"
  on public.settings for all
  using (public.is_admin())
  with check (public.is_admin());

-- admin_users: only admins can see the list
create policy "Admins can read admin_users"
  on public.admin_users for select
  using (public.is_admin());

-- ── increment_post_views RPC (safe counter, no RLS bypass needed) ──
create or replace function public.increment_post_views(post_id uuid)
returns void language sql security definer as $$
  update public.posts set views = views + 1 where id = post_id;
$$;

-- ── How to create your first admin ───────────────────────────
-- 1. Create a user in Supabase Dashboard → Authentication → Users
-- 2. Run this with their user UUID:
--    INSERT INTO public.admin_users (id, email) VALUES ('user-uuid-here', 'admin@example.com');
