# Frontend App

> Public-facing portfolio, blog, and shop for the Will Napolini personal brand platform.
> Fetches all content from the Admin API — zero direct database access.

[![Build](https://img.shields.io/badge/build-passing-brightgreen)](#)
[![Next.js 14](https://img.shields.io/badge/Next.js-14-black)](#)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue)](#)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/willnapolini/myshop.github.io&root-directory=apps/frontend&env=ADMIN_API_URL,ADMIN_API_KEY&envDescription=ADMIN_API_URL%3D%20your%20deployed%20admin%20URL.%20ADMIN_API_KEY%3D%20same%20key%20as%20admin%20app.&envLink=https://github.com/willnapolini/myshop.github.io/blob/main/apps/frontend/.env.example)

---

## Features

- 🖼️ **Profile card** — avatar, social links, theme toggle
- 📝 **Blog** — posts fetched from admin API, category filter
- 🛍️ **Shop** — digital products with buy buttons (Stripe)
- 🤖 **AI chat** — context-aware chatbot (per post / per product)
- 💬 **Newsletter** — subscribe via n8n webhook or admin API
- 🎨 **Dark/light/system theme** — persistent, no flash
- 📱 **Mobile-first PWA** — locked viewport, safe-area support, no overscroll

---

## Project Structure

```
apps/frontend/
├── app/
│   ├── layout.tsx          ← Root layout (ThemeProvider, Inter font, mobile shell)
│   ├── page.tsx            ← Home page (ProfileCard + PortfolioSection + ContactSection)
│   ├── loading.tsx         ← Loading spinner
│   ├── error.tsx           ← Error boundary
│   ├── not-found.tsx       ← 404 page
│   └── api/
│       └── chat/route.ts   ← AI chat proxy (calls admin /api/chat)
├── components/
│   ├── ProfileCard.tsx     ← Avatar, name, social links, theme toggle
│   ├── PortfolioSection.tsx← Blog/Shop toggle with category filter
│   ├── ContactSection.tsx  ← Newsletter + ChatBot buttons
│   ├── BlogCard.tsx        ← Blog post card
│   ├── ShopCard.tsx        ← Product card with buy button
│   ├── CategoryFilter.tsx  ← Pill-style category filters
│   ├── ChatBot.tsx         ← General AI assistant chat
│   ├── ContextChat.tsx     ← Context-aware chat (post/product)
│   ├── BlogChatCard.tsx    ← Post preview in chat
│   ├── ProductChatCard.tsx ← Product preview in chat
│   ├── Modal.tsx           ← Animated modal (newsletter)
│   ├── MarkdownRenderer.tsx← Markdown with syntax highlighting
│   ├── ThemeProvider.tsx   ← next-themes provider
│   └── ThemeToggle.tsx     ← Sun/moon button
└── lib/
    ├── api.ts              ← Data fetching layer (calls AdminClient)
    ├── client-sdk.ts       ← AdminClient SDK (typed API wrapper)
    ├── types.ts            ← BlogPost, ShopProduct, Category types
    └── utils.ts            ← Utility functions
```

---

## Setup

### 1. Install dependencies
```bash
cd apps/frontend
npm install
```

### 2. Start the Admin App first
The frontend requires the admin app to be running (it reads all data from it):
```bash
cd apps/admin && npm run dev -- --port 3001
```

### 3. Configure environment
```bash
cp .env.example .env.local
```

Edit `.env.local`:
```env
# URL of the admin app (local or deployed)
ADMIN_API_URL=http://localhost:3001

# Must match ADMIN_API_KEY in the admin app
ADMIN_API_KEY=your-secret-key

# Optional: Cloudinary (for any media uploads)
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=your-cloud-name

# Optional: n8n webhook for newsletter signups
NEXT_PUBLIC_N8N_NEWSLETTER_WEBHOOK=https://your-n8n.com/webhook/newsletter
```

### 4. Run
```bash
npm run dev -- --port 3000
```

Open http://localhost:3000

---

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `ADMIN_API_URL` | ✅ | URL of the admin app (`http://localhost:3001` locally, production URL when deployed) |
| `ADMIN_API_KEY` | ✅ | Must match the `ADMIN_API_KEY` set in the admin app |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | ❌ | Cloudinary cloud name (for image handling) |
| `NEXT_PUBLIC_N8N_NEWSLETTER_WEBHOOK` | ❌ | n8n webhook URL for newsletter subscriptions |

> **Note:** `ADMIN_API_URL` and `ADMIN_API_KEY` are server-only (no `NEXT_PUBLIC_` prefix). They are never sent to the browser — all API calls happen server-side in `page.tsx`.

---

## How Data Flows

```
Browser
  │
  ▼
Next.js page.tsx (server component)
  │  calls getBlogPosts() / getShopProducts()
  │
  ▼
apps/frontend/lib/api.ts
  │  uses AdminClient SDK
  │
  ▼
apps/frontend/lib/client-sdk.ts
  │  fetch → ADMIN_API_URL/api/public/?resource=posts
  │          Authorization: Bearer ADMIN_API_KEY
  ▼
Admin App /api/public/ route
  │  validates Bearer token
  │  queries Supabase
  ▼
PostgreSQL (Supabase)
```

Data is fetched **server-side** at request time (with 60-second ISR revalidation) and passed as props to client components — no client-side API calls needed.

---

## Customization

### Change profile info
Edit `components/ProfileCard.tsx` — update name, avatar URL, and social links.

### Change AI chat behavior
Edit `app/api/chat/route.ts` — this proxies chat requests to the admin app's `/api/chat`. The admin's AI config (provider, model, system prompt) controls behavior.

### Change theme colors
Edit `app/globals.css` — CSS variables at `:root` (light) and `.dark` (dark theme).

### Add pages
Create new files in `app/` following Next.js App Router conventions.

---

## Deployment

### Vercel (recommended)
```bash
cd apps/frontend
npx vercel --prod
```

Add environment variables in the Vercel dashboard:
- `ADMIN_API_URL` → your deployed admin app URL (e.g. `https://admin.yoursite.com`)
- `ADMIN_API_KEY` → same value as in the admin app

### Other hosts
```bash
npm run build
npm start
```

Any Node.js 18+ host works.

---

## Fallback Data

If `ADMIN_API_URL` / `ADMIN_API_KEY` are not configured, the app gracefully falls back to hardcoded demo data (2 posts, 1 product). This ensures the site never shows a blank page during development or misconfiguration.
