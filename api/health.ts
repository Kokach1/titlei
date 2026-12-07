import type { VercelRequest, VercelResponse } from '@vercel/node';
import { applyApiSecurityHeaders, sendError } from './_lib/http.js';

export default function handler(req: VercelRequest, res: VercelResponse) {
  const originAllowed = applyApiSecurityHeaders(req, res);
  if (!originAllowed) {
    return sendError(res, 403, 'CORS_FORBIDDEN', 'Origin not allowed.');
  }

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET, OPTIONS');
    return sendError(res, 405, 'METHOD_NOT_ALLOWED', 'Only GET requests are allowed.');
  }

  return res.status(200).json({
    status: 'ok',
    service: 'TITLEi',
    timestamp: new Date().toISOString(),
  });
}
