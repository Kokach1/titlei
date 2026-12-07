# TITLEi — AI YouTube Content Studio

> **Your ideas. Better titles.**  
> An AI-powered YouTube content generation studio that transforms simple video ideas into engaging titles, descriptions, hashtags, tags, opening hooks, thumbnail concepts, and pinned comments.

---

## Features

- **Structured Content Studio (`/`)**: Generate complete packages or targeted sections (`Titles`, `Description`, `Hashtags`, `Custom`) with configurable category, audience, language, tone, video format, keywords, and counts.
- **Interactive Result Workspace**: Inline title editing, favourite marking, preferred title selection, per-item or full-package regeneration, heuristic writing-quality insights, and plain-text/JSON exports.
- **Local-First Persistence**:
  - **History (`/history`)** and **Custom Templates (`/templates`)** stored privately in browser **IndexedDB**.
  - **Preferences & Theme (`/settings`)** stored in **LocalStorage** (`Dark`, `Light`, `System`).
  - Zero user accounts, zero tracking scripts, and zero remote databases.
- **Progressive Web App (PWA)**: Installable on desktop and mobile with offline app-shell caching (`public/sw.js`) while strictly bypassing cache for `/api/*` endpoints.
- **Serverless AI Security**:
  - All Google Gemini calls run server-side through Vercel Functions (`/api/generate`, `/api/regenerate`, `/api/health`) using `@google/genai`.
  - Strict Zod schema validation (`.strict()`), 32 KB request size cap, CORS origin allowlisting, prompt-injection data isolation, and distributed Upstash Redis rate limiting (`5/min`, `30/hr`, `2` max concurrent).
  - Bounded exponential backoff retries, model fallback, and eligible key-specific failover (`GEMINI_API_KEY_1` → `GEMINI_API_KEY_2`) without exposing secrets or stack traces.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS, Radix UI primitives, Lucide React, Framer Motion, Zustand, Zod
- **Backend**: Vercel Serverless Functions (`@vercel/node`), `@google/genai`, `@upstash/redis`
- **Storage**: IndexedDB (`idb`) + LocalStorage
- **Testing**: Vitest

---

## Project Structure

```text
├── api/
│   ├── _lib/
│   │   ├── gemini.ts        # @google/genai client, structured schema, retries & key failover
│   │   ├── http.ts          # CORS, headers, payload size guard, trusted IP hashing
│   │   ├── prompts.ts       # Server-controlled system prompts & untrusted input framing
│   │   └── rateLimit.ts     # Upstash Redis distributed rate limiter
│   ├── generate.ts          # POST /api/generate
│   ├── regenerate.ts        # POST /api/regenerate
│   └── health.ts            # GET /api/health
├── public/
│   ├── icons/               # PWA icons (192x192, 512x512, apple-touch-icon)
│   ├── favicon.svg
│   ├── manifest.webmanifest
│   └── sw.js                # PWA service worker (static shell only, network-only for /api/*)
├── shared/
│   └── schemas.ts           # Shared Zod schemas & domain constants
├── src/
│   ├── components/          # UI primitives, Brand logo, AppShell, Create workspace panels & tabs
│   ├── data/                # Predefined creator templates
│   ├── lib/                 # API client, IndexedDB storage, TXT/JSON exporters
│   ├── pages/               # Create, History, Templates, Settings, About
│   └── stores/              # Zustand preferences, studio, and toast stores
├── tests/                   # Schema, API security, Gemini failover, and bundle checks
├── .env.example             # Environment variable template (never commit .env)
└── vercel.json              # Security headers, CSP, caching rules, SPA rewrites
```

---

## Environment Variables

Copy `.env.example` to `.env` (for local development) and configure the same keys in **Vercel → Project Settings → Environment Variables**. **Never** prefix secret keys with `VITE_` and **never** commit `.env` files.

| Variable | Required | Description |
| --- | --- | --- |
| `GEMINI_API_KEY_1` | Yes | Primary Google Gemini API key (server-side only) |
| `GEMINI_API_KEY_2` | Optional | Secondary Gemini API key for eligible key-level failover |
| `GEMINI_PRIMARY_MODEL` | Optional | Defaults to `gemini-3.8-flash` |
| `GEMINI_FALLBACK_MODEL` | Optional | Defaults to `gemini-3.1-flash-lite` |
| `UPSTASH_REDIS_REST_URL` | Production | Upstash Redis REST URL for distributed rate limiting |
| `UPSTASH_REDIS_REST_TOKEN` | Production | Upstash Redis REST token |
| `APP_ORIGIN` | Production | Comma-separated allowed origin(s), e.g. `https://titlei.vercel.app` |

---

## Local Development

```bash
# 1. Install dependencies
npm install

# 2. Configure local environment variables
cp .env.example .env

# 3. Run frontend dev server (or `npx vercel dev` to run frontend + /api/* functions together)
npm run dev
```

### Verification Commands

```bash
npm run typecheck   # TypeScript strict check
npm run build       # Production TypeScript + Vite build into dist/
npm test            # Run Vitest unit & security test suite
```

---

## Deployment (Vercel)

1. Import the repository into [Vercel](https://vercel.com).
2. Keep the build settings from `vercel.json`:
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Add all environment variables from `.env.example` in Vercel Project Settings.
4. Deploy. `vercel.json` automatically configures HSTS, CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, and `no-store` headers on `/api/*`.

---

## Security & Privacy

See [SECURITY.md](./SECURITY.md) for details on secret handling, rate limiting, prompt-injection isolation, and local browser storage.
