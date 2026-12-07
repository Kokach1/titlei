# Security Policy

## Architecture Safeguards

- **Server-Side Secrets Only**: `GEMINI_API_KEY_1`, `GEMINI_API_KEY_2`, `UPSTASH_REDIS_REST_TOKEN`, and `UPSTASH_REDIS_REST_URL` are read exclusively inside Vercel Serverless Functions (`api/`). No secret or `VITE_` API key variable is ever bundled into `dist/`.
- **Strict Input & Output Validation**: All `/api/generate` and `/api/regenerate` requests are validated with strict Zod schemas (`.strict()`), capped at 32 KB, and restricted to `application/json`. Gemini responses are validated against `generatedContentSchema` and sanitized to plain text before returning.
- **Prompt Injection Defense**: System instructions are strictly controlled on the backend (`api/_lib/prompts.ts`). User-supplied topics, context, and keywords are serialized inside `<UNTRUSTED_USER_CONTENT>` delimiters.
- **Distributed Rate Limiting**: Production API routes enforce per-client IP-hashed rate limits via Upstash Redis (`5` requests/minute, `30` requests/hour, `2` concurrent requests) and return HTTP `429` with `Retry-After`.
- **HTTP Security Headers**: Configured in `vercel.json` (`Strict-Transport-Security`, `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `Cache-Control: no-store` on `/api/*`).
- **Local Privacy**: No user accounts, login, or tracking cookies. History and custom templates stay strictly in the user's browser (`IndexedDB` / `LocalStorage`).

## Reporting a Vulnerability

If you discover a security issue, please open a private report or contact the repository maintainer directly rather than posting sensitive exploit details publicly. Never commit `.env` files, API keys, or credentials in issues or pull requests.
