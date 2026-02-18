# Will Napolini — Personal Site Monorepo

> A production-ready, mobile-first personal brand platform with a headless admin dashboard, AI-powered content tools, and a blazing-fast public frontend.

[![Admin Build](https://img.shields.io/badge/admin-passing-brightgreen)](#)
[![Frontend Build](https://img.shields.io/badge/frontend-passing-brightgreen)](#)
[![Next.js](https://img.shields.io/badge/Next.js-14-black)](#)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue)](#)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow)](#)

| | |
|---|---|
| [![Deploy Admin with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/willnapolini/myshop.github.io&root-directory=apps/admin&env=NEXT_PUBLIC_SUPABASE_URL,NEXT_PUBLIC_SUPABASE_ANON_KEY,SUPABASE_SERVICE_ROLE_KEY,ADMIN_API_KEY,FRONTEND_URL,NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME&envDescription=See%20apps/admin/.env.example&envLink=https://github.com/willnapolini/myshop.github.io/blob/main/apps/admin/.env.example) | [![Deploy Frontend with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/willnapolini/myshop.github.io&root-directory=apps/frontend&env=ADMIN_API_URL,ADMIN_API_KEY&envDescription=See%20apps/frontend/.env.example&envLink=https://github.com/willnapolini/myshop.github.io/blob/main/apps/frontend/.env.example) |
| Deploy Admin (CMS + API) | Deploy Frontend (public site) |

---

## Architecture

```
monorepo/
├── apps/
│   ├── admin/        ← Headless CMS + Admin Dashboard (Next.js 14)
│   └── frontend/     ← Public-facing site (Next.js 14)
├── supabase/
│   └── schema.sql    ← Database schema
└── ...legacy files   ← (root app/ — superseded by apps/)
```

### How it works

```
┌─────────────────────┐     API calls      ┌──────────────────────┐
│   Frontend App      │ ──────────────────▶ │   Admin App          │
│   (public site)     │   /api/public/      │   (headless CMS)     │
│   :3000             │ ◀────────────────── │   :3001              │
└─────────────────────┘    JSON data        └──────────┬───────────┘
                                                        │ Supabase
                                                        ▼
                                              ┌──────────────────┐
                                              │   PostgreSQL DB   │
                                              │   (Supabase)      │
                                              └──────────────────┘
```

- **Frontend** is a pure consumer — it never touches the database directly
- **Admin** is the single source of truth — manages all content and exposes a public read API
- The public API is protected by a shared `ADMIN_API_KEY`

---

## Quick Start

### Prerequisites
- Node.js 18+
- A [Supabase](https://supabase.com) project
- (Optional) [Ollama](https://ollama.ai) for local AI generation

### 1. Clone and install
```bash
git clone https://github.com/willnapolini/myshop.github.io.git
cd myshop.github.io
npm install        # root deps (if any)
cd apps/admin && npm install
cd ../frontend && npm install
```

### 2. Set up the database
1. Create a [Supabase](https://supabase.com) project
2. Run `supabase/schema.sql` in the SQL Editor

### 3. Configure Admin
```bash
cp apps/admin/.env.example apps/admin/.env.local
# Fill in: SUPABASE_URL, SUPABASE_ANON_KEY, SERVICE_ROLE_KEY, ADMIN_API_KEY
```

### 4. Configure Frontend
```bash
cp apps/frontend/.env.example apps/frontend/.env.local
# Fill in: ADMIN_API_URL=http://localhost:3001, ADMIN_API_KEY=(same as admin)
```

### 5. Run both apps
```bash
# Terminal 1
cd apps/admin && npm run dev -- --port 3001

# Terminal 2
cd apps/frontend && npm run dev -- --port 3000
```

Open http://localhost:3000 (public site) and http://localhost:3001/admin (dashboard).

---

## Apps

| App | Port | Description |
|-----|------|-------------|
| [`apps/admin`](./apps/admin/README.md) | 3001 | Headless CMS, content editor, AI assistant |
| [`apps/frontend`](./apps/frontend/README.md) | 3000 | Public portfolio, blog, and shop |

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript 5 |
| Styling | Tailwind CSS v3 |
| Database | Supabase (PostgreSQL) |
| Auth | Supabase Auth + cookie-based admin sessions |
| Media | Cloudinary |
| AI | Ollama (local) / OpenAI / Anthropic |
| Deployment | Vercel (recommended) |

---

## Deployment

Both apps deploy independently to Vercel (or any Node.js host).

**Deploy Admin first**, then set `ADMIN_API_URL` in the frontend to the admin's production URL.

See individual app READMEs for full deployment guides:
- [Admin deployment guide](./apps/admin/README.md#deployment)
- [Frontend deployment guide](./apps/frontend/README.md#deployment)

---

## Contributing

1. Fork the repo
2. Create a feature branch (`git checkout -b feature/my-feature`)
3. Commit your changes
4. Open a pull request

---

## License

MIT — free to use, fork, and adapt.
