import type { VercelRequest, VercelResponse } from '@vercel/node';
import crypto from 'node:crypto';
import type { ApiErrorPayload } from '../../shared/schemas.js';

export const MAX_REQUEST_BYTES = 32 * 1024; // 32 KB

export function getAllowedOrigins(): string[] {
  const configured = process.env.APP_ORIGIN
    ? process.env.APP_ORIGIN.split(',')
        .map((s) => s.trim().replace(/\/+$/, ''))
        .filter(Boolean)
    : [];

  const devOrigins =
    process.env.NODE_ENV !== 'production'
      ? ['http://localhost:5173', 'http://localhost:3000', 'http://127.0.0.1:5173']
      : [];

  const vercelOrigins = [
    process.env.VERCEL_URL,
    process.env.VERCEL_BRANCH_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
  ]
    .filter((v): v is string => Boolean(v && v.trim()))
    .map((host) => (host.startsWith('http') ? host.trim() : `https://${host.trim()}`));

  return [...new Set([...configured, ...vercelOrigins, ...devOrigins])];
}

export function applyApiSecurityHeaders(req: VercelRequest, res: VercelResponse): boolean {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  const origin = typeof req.headers.origin === 'string' ? req.headers.origin : '';
  if (!origin) {
    // Same-origin or non-browser request without Origin header
    return true;
  }

  const allowed = getAllowedOrigins();
  if (allowed.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept');
    return true;
  }

  return false;
}

export function sendError(
  res: VercelResponse,
  status: number,
  code: string,
  message: string,
  retryable = false,
  extraHeaders?: Record<string, string>,
) {
  if (extraHeaders) {
    for (const [k, v] of Object.entries(extraHeaders)) {
      res.setHeader(k, v);
    }
  }
  const payload: ApiErrorPayload = {
    success: false,
    error: {
      code,
      message,
      retryable,
    },
  };
  return res.status(status).json(payload);
}

/**
 * Extracts client IP from Vercel-trusted headers first, avoiding blindly trusting
 * arbitrary multi-hop X-Forwarded-For chains outside managed edge proxies.
 */
export function getTrustedClientIdentifier(req: VercelRequest): string {
  const vercelForwarded = req.headers['x-vercel-forwarded-for'];
  const realIp = req.headers['x-real-ip'];
  const socketIp = req.socket?.remoteAddress;

  let rawIp = 'unknown';
  if (typeof vercelForwarded === 'string' && vercelForwarded.trim()) {
    rawIp = vercelForwarded.split(',')[0].trim();
  } else if (typeof realIp === 'string' && realIp.trim()) {
    rawIp = realIp.trim();
  } else if (socketIp) {
    rawIp = socketIp;
  }

  // Hash IP so raw client IP addresses are never stored in Redis keys or logs
  return crypto.createHash('sha256').update(rawIp).digest('hex').slice(0, 24);
}

export async function parseJsonBody(
  req: VercelRequest,
  maxBytes = MAX_REQUEST_BYTES,
): Promise<{ ok: true; data: unknown } | { ok: false; status: number; code: string; message: string }> {
  const contentType = req.headers['content-type'] ?? '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return {
      ok: false,
      status: 415,
      code: 'UNSUPPORTED_MEDIA_TYPE',
      message: 'Content-Type must be application/json.',
    };
  }

  const contentLengthHeader = req.headers['content-length'];
  if (contentLengthHeader) {
    const len = Number(contentLengthHeader);
    if (Number.isFinite(len) && len > maxBytes) {
      return {
        ok: false,
        status: 413,
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Request payload exceeds maximum allowed size.',
      };
    }
  }

  // If Vercel runtime already parsed req.body, enforce serialized size check
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'string') {
      if (Buffer.byteLength(req.body, 'utf8') > maxBytes) {
        return {
          ok: false,
          status: 413,
          code: 'PAYLOAD_TOO_LARGE',
          message: 'Request payload exceeds maximum allowed size.',
        };
      }
      try {
        return { ok: true, data: JSON.parse(req.body) };
      } catch {
        return {
          ok: false,
          status: 400,
          code: 'INVALID_JSON',
          message: 'Malformed JSON request body.',
        };
      }
    }

    if (typeof req.body === 'object') {
      const byteLength = Buffer.byteLength(JSON.stringify(req.body), 'utf8');
      if (byteLength > maxBytes) {
        return {
          ok: false,
          status: 413,
          code: 'PAYLOAD_TOO_LARGE',
          message: 'Request payload exceeds maximum allowed size.',
        };
      }
      return { ok: true, data: req.body };
    }
  }

  // Fallback raw stream reader with strict byte cap
  try {
    const chunks: Buffer[] = [];
    let total = 0;
    for await (const chunk of req) {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += buf.length;
      if (total > maxBytes) {
        return {
          ok: false,
          status: 413,
          code: 'PAYLOAD_TOO_LARGE',
          message: 'Request payload exceeds maximum allowed size.',
        };
      }
      chunks.push(buf);
    }

    const raw = Buffer.concat(chunks).toString('utf8');
    if (!raw.trim()) {
      return {
        ok: false,
        status: 400,
        code: 'EMPTY_BODY',
        message: 'Request body cannot be empty.',
      };
    }

    return { ok: true, data: JSON.parse(raw) };
  } catch {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_JSON',
      message: 'Malformed JSON request body.',
    };
  }
}

export function sanitizePlainText(input: string): string {
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim();
}
