# n8n Tool Calling — Complete Workflow Guide

Connect the **AI Assistant** in the admin dashboard to n8n so the AI can create posts, create products, delete content, and fetch data — all from the chat interface.

---

## Architecture

```
Admin Chat  ──POST──▶  n8n Webhook  ──▶  Switch (route by tool)
                                              │
                        ┌────────────────────┬┴──────────────────────┐
                        ▼                    ▼                       ▼
                   get_posts          create_post              delete_post
                   get_products       create_product
                        │                    │                       │
                        └────────────────────┴───────────────────────┘
                                             │
                                      Supabase Node
                                             │
                                    Respond to Webhook
                                    { success, data/error }
```

**One webhook URL handles all tools.** The `tool` field in the request body routes to the correct Supabase operation.

---

## 1 — Supabase Credentials in n8n

> ⚠️ Use the **service_role** key, NOT the anon key. The service role bypasses RLS and is required for server-side writes.

1. In n8n → **Credentials** → **New** → choose **Supabase**
2. Fill in:
   | Field | Value |
   |---|---|
   | Host | `https://YOUR_PROJECT.supabase.co` |
   | Service Role Secret | `eyJ...` (from Supabase Dashboard → Settings → API → service_role key) |
3. Save as **"Supabase Admin"**

---

## 2 — Create the Workflow

### Node 1 — Webhook (Trigger)

| Setting | Value |
|---|---|
| HTTP Method | `POST` |
| Path | `admin-tools` *(or any slug you choose)* |
| Authentication | None *(or Header Auth if you want a secret)* |
| Response Mode | **Using 'Respond to Webhook' Node** |

**Copy the Production URL** — this goes into the admin AI Assistant → Settings → Tools → endpoint field for each POST tool.

---

### Node 2 — Switch (Route by `tool`)

Connect: **Webhook → Switch**

| Setting | Value |
|---|---|
| Mode | Rules |
| Value 1 | `{{ $json.body.tool }}` |

Add one rule per tool:

| Output | Condition | Value |
|---|---|---|
| Output 1 | equals | `get_posts` |
| Output 2 | equals | `get_products` |
| Output 3 | equals | `create_post` |
| Output 4 | equals | `create_product` |
| Output 5 | equals | `delete_post` |

---

### Node 3a — Get Posts

Connect: **Switch Output 1 → Supabase (Get Posts)**

| Setting | Value |
|---|---|
| Credential | Supabase Admin |
| Operation | **Get Many** |
| Table | `posts` |
| Filter | `published` equals `true` |
| Sort | `created_at` descending |
| Limit | `20` |
| Return All | false |

Then connect → **Respond to Webhook** (see §3f).

---

### Node 3b — Get Products

Connect: **Switch Output 2 → Supabase (Get Products)**

| Setting | Value |
|---|---|
| Credential | Supabase Admin |
| Operation | **Get Many** |
| Table | `products` |
| Filter | `active` equals `true` |
| Sort | `sort_order` ascending |
| Return All | true |

Then connect → **Respond to Webhook**.

---

### Node 3c — Create Post

Connect: **Switch Output 3 → Code Node (Build Post)**

Use a **Code** node to build the full row (slug generation, defaults):

```javascript
const params = $input.first().json.body.params;

// Generate slug from title
const slug = (params.title || '')
  .toLowerCase()
  .trim()
  .replace(/[^a-z0-9\s-]/g, '')
  .replace(/\s+/g, '-')
  .replace(/-+/g, '-');

return [{
  json: {
    title:       params.title,
    slug:        slug,
    description: params.description || '',
    content:     params.content || '',
    category:    params.category || 'Mindset',
    published:   params.published !== false,
    read_time:   params.read_time || '5 min read',
  }
}];
```

Then connect **Code → Supabase (Insert Post)**:

| Setting | Value |
|---|---|
| Credential | Supabase Admin |
| Operation | **Create** |
| Table | `posts` |
| Columns | Map from Code node output (title, slug, description, content, category, published, read_time) |

Then connect → **Respond to Webhook**.

---

### Node 3d — Create Product

Connect: **Switch Output 4 → Code Node (Build Product)**

```javascript
const params = $input.first().json.body.params;

return [{
  json: {
    title:       params.title,
    description: params.description || '',
    category:    params.category || 'Mindset',
    price:       params.price || '0',
    active:      true,
    sort_order:  0,
  }
}];
```

Then connect **Code → Supabase (Insert Product)**:

| Setting | Value |
|---|---|
| Credential | Supabase Admin |
| Operation | **Create** |
| Table | `products` |
| Columns | title, description, category, price, active, sort_order |

Then connect → **Respond to Webhook**.

---

### Node 3e — Delete Post

Connect: **Switch Output 5 → Supabase (Delete Post)**

| Setting | Value |
|---|---|
| Credential | Supabase Admin |
| Operation | **Delete** |
| Table | `posts` |
| ID | `{{ $json.body.params.id }}` |

Then connect → **Respond to Webhook**.

---

### Node 4 — Respond to Webhook (shared)

All Supabase nodes connect to **one** Respond to Webhook node.

| Setting | Value |
|---|---|
| Respond With | **JSON** |
| Response Body | (expression — see below) |
| Status Code | `200` |

Response body expression:
```json
{
  "success": true,
  "tool": "{{ $('Webhook').first().json.body.tool }}",
  "data": {{ JSON.stringify($input.first().json) }}
}
```

### Error Handler (optional but recommended)

Add an **Error Trigger** node + **Respond to Webhook** for errors:
```json
{
  "success": false,
  "error": "{{ $json.message }}"
}
```

---

## 3 — Configure Admin Dashboard

In the Admin → AI Assistant → `+` menu → **Settings** → **Tools** tab:

| Tool | Endpoint | Method |
|---|---|---|
| Get Posts | *(auto-configured — uses `/api/public`)* | GET |
| Get Products | *(auto-configured — uses `/api/public`)* | GET |
| Create Post | `https://your-n8n.app.n8n.cloud/webhook/admin-tools` | POST |
| Create Product | `https://your-n8n.app.n8n.cloud/webhook/admin-tools` | POST |
| Delete Post | `https://your-n8n.app.n8n.cloud/webhook/admin-tools` | POST |

> **Note:** Get Posts and Get Products call your Next.js API directly (no n8n needed). Only write operations go through n8n.

Hit **Save** — endpoints are stored in `localStorage`.

---

## 4 — AI System Prompt (for Auto Tool Calling)

Go to **Settings → AI tab → System Prompt** and add this block:

```
You are a helpful content assistant for a personal portfolio admin dashboard.

You have access to the following tools. When you need to use one, output ONLY the tool_call tag — nothing else on that line:

<tool_call>{"tool":"get_posts","params":{}}</tool_call>
  → Fetches all published blog posts

<tool_call>{"tool":"get_products","params":{}}</tool_call>
  → Fetches all active products

<tool_call>{"tool":"create_post","params":{"title":"...","category":"Mindset|Skillset|Toolset","content":"..."}}</tool_call>
  → Creates a new blog post. category must be one of: Mindset, Skillset, Toolset

<tool_call>{"tool":"create_product","params":{"title":"...","price":"97","category":"Mindset|Skillset|Toolset","description":"..."}}</tool_call>
  → Creates a new product listing

<tool_call>{"tool":"delete_post","params":{"id":"uuid-here"}}</tool_call>
  → Permanently deletes a post by its UUID

Rules:
- Always confirm with the user before calling create_post or create_product
- Always confirm with the user before calling delete_post — it is irreversible
- After a tool result, summarize what happened in plain language
- If the user asks "what posts do I have?" → call get_posts
- Generate concise, on-brand content: Mindset / Skillset / Toolset categories
```

---

## 5 — Example Conversations

**Fetch data:**
```
User: what posts do I have?
AI:   <tool_call>{"tool":"get_posts","params":{}}</tool_call>
      [Tool result injected as JSON]
AI:   You have 8 posts. The latest is "How I Build in Public" (Mindset, published 2 days ago).
```

**Create content:**
```
User: write and publish a post about building morning routines
AI:   Sure! I'll create a blog post about morning routines in the Mindset category.
      <tool_call>{"tool":"create_post","params":{"title":"The Morning Routine That Changed My Life","category":"Mindset","content":"## Why Mornings Matter\n\n..."}}</tool_call>
      [Tool result: { success: true, data: { id: "abc-123", slug: "the-morning-routine..." } }]
AI:   ✅ Post published! Slug: the-morning-routine-that-changed-my-life
```

**Delete:**
```
User: delete post id abc-123-def
AI:   Are you sure? This will permanently delete the post with ID abc-123-def.
User: yes
AI:   <tool_call>{"tool":"delete_post","params":{"id":"abc-123-def"}}</tool_call>
      ✅ Post deleted.
```

---

## 6 — Importable n8n Workflow JSON

Copy this JSON → n8n → **Import from clipboard**:

```json
{
  "name": "Admin Tool Calling",
  "nodes": [
    {
      "parameters": {
        "httpMethod": "POST",
        "path": "admin-tools",
        "responseMode": "responseNode",
        "options": {}
      },
      "id": "webhook-1",
      "name": "Webhook",
      "type": "n8n-nodes-base.webhook",
      "position": [240, 300],
      "webhookId": "admin-tools"
    },
    {
      "parameters": {
        "mode": "rules",
        "rules": {
          "rules": [
            { "conditions": { "boolean": [], "options": { "version": 2 }, "string": [{ "id": "tool-route", "leftValue": "={{ $json.body.tool }}", "rightValue": "get_posts", "operator": { "type": "string", "operation": "equals" } }] }, "renameOutput": true, "outputKey": "get_posts" },
            { "conditions": { "boolean": [], "options": { "version": 2 }, "string": [{ "id": "tool-route-2", "leftValue": "={{ $json.body.tool }}", "rightValue": "get_products", "operator": { "type": "string", "operation": "equals" } }] }, "renameOutput": true, "outputKey": "get_products" },
            { "conditions": { "boolean": [], "options": { "version": 2 }, "string": [{ "id": "tool-route-3", "leftValue": "={{ $json.body.tool }}", "rightValue": "create_post", "operator": { "type": "string", "operation": "equals" } }] }, "renameOutput": true, "outputKey": "create_post" },
            { "conditions": { "boolean": [], "options": { "version": 2 }, "string": [{ "id": "tool-route-4", "leftValue": "={{ $json.body.tool }}", "rightValue": "create_product", "operator": { "type": "string", "operation": "equals" } }] }, "renameOutput": true, "outputKey": "create_product" },
            { "conditions": { "boolean": [], "options": { "version": 2 }, "string": [{ "id": "tool-route-5", "leftValue": "={{ $json.body.tool }}", "rightValue": "delete_post", "operator": { "type": "string", "operation": "equals" } }] }, "renameOutput": true, "outputKey": "delete_post" }
          ]
        }
      },
      "id": "switch-1",
      "name": "Switch",
      "type": "n8n-nodes-base.switch",
      "position": [460, 300]
    },
    {
      "parameters": {
        "jsCode": "const params = $input.first().json.body.params || {};\nconst slug = (params.title || '')\n  .toLowerCase().trim()\n  .replace(/[^a-z0-9\\s-]/g, '')\n  .replace(/\\s+/g, '-')\n  .replace(/-+/g, '-');\nreturn [{ json: { title: params.title, slug, description: params.description || '', content: params.content || '', category: params.category || 'Mindset', published: params.published !== false, read_time: params.read_time || '5 min read' } }];"
      },
      "id": "code-post",
      "name": "Build Post",
      "type": "n8n-nodes-base.code",
      "position": [680, 180]
    },
    {
      "parameters": {
        "jsCode": "const params = $input.first().json.body.params || {};\nreturn [{ json: { title: params.title, description: params.description || '', category: params.category || 'Mindset', price: params.price || '0', active: true, sort_order: 0 } }];"
      },
      "id": "code-product",
      "name": "Build Product",
      "type": "n8n-nodes-base.code",
      "position": [680, 300]
    },
    {
      "parameters": {
        "respondWith": "json",
        "responseBody": "={\n  \"success\": true,\n  \"tool\": \"{{ $('Webhook').first().json.body.tool }}\",\n  \"data\": {{ JSON.stringify($input.first().json) }}\n}",
        "options": { "responseCode": 200 }
      },
      "id": "respond-1",
      "name": "Respond to Webhook",
      "type": "n8n-nodes-base.respondToWebhook",
      "position": [900, 300]
    }
  ],
  "connections": {
    "Webhook": { "main": [[{ "node": "Switch", "type": "main", "index": 0 }]] },
    "Switch": {
      "main": [
        [{ "node": "Respond to Webhook", "type": "main", "index": 0 }],
        [{ "node": "Respond to Webhook", "type": "main", "index": 0 }],
        [{ "node": "Build Post", "type": "main", "index": 0 }],
        [{ "node": "Build Product", "type": "main", "index": 0 }],
        [{ "node": "Respond to Webhook", "type": "main", "index": 0 }]
      ]
    },
    "Build Post": { "main": [[{ "node": "Respond to Webhook", "type": "main", "index": 0 }]] },
    "Build Product": { "main": [[{ "node": "Respond to Webhook", "type": "main", "index": 0 }]] }
  },
  "settings": { "executionOrder": "v1" }
}
```

> **Note:** After import, manually connect the Supabase nodes — they require your credentials so they can't be pre-configured in exported JSON. Follow the node-by-node guide in §2 to wire them up.

---

## 7 — Security Checklist

- [ ] Use `service_role` key in n8n credentials (never expose in frontend)
- [ ] Add a **Header Auth** check in the Webhook node (set a secret `X-Tool-Secret` header in the admin tool endpoint config)
- [ ] n8n Webhook runs server-side — the key never leaves your server
- [ ] Supabase RLS remains enabled — the service role bypasses it server-side only
- [ ] Restrict the Webhook path — don't use predictable slugs in production

---

## 8 — Troubleshooting

| Problem | Fix |
|---|---|
| `success: false, error: "..."` | Check n8n execution log for the exact Supabase error |
| Post created but no slug | Check slug generation in the Code node — title must not be empty |
| `category violates check constraint` | Must be exactly `Mindset`, `Skillset`, or `Toolset` (case-sensitive) |
| Tool fires but nothing in DB | Verify service_role key is correct and not the anon key |
| AI doesn't auto-call tools | Ensure system prompt is saved in Settings → AI tab and contains the `<tool_call>` examples |
| CORS error from browser | n8n cloud handles CORS automatically; self-hosted: add `Access-Control-Allow-Origin: *` header in Webhook response |
