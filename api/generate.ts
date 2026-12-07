import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  generateRequestSchema,
  type ApiSuccessPayload,
  type GeneratedContent,
} from '../shared/schemas.js';
import {
  applyApiSecurityHeaders,
  getTrustedClientIdentifier,
  parseJsonBody,
  sendError,
} from './_lib/http.js';
import { enforceRateLimit } from './_lib/rateLimit.js';
import { buildGenerateUserPrompt } from './_lib/prompts.js';
import {
  GeminiServiceError,
  generateStructuredWithGemini,
  type GeminiGatewayDeps,
} from './_lib/gemini.js';

export interface GenerateHandlerDeps {
  rateLimiter?: typeof enforceRateLimit;
  geminiDeps?: GeminiGatewayDeps;
}

export async function handleGenerate(
  req: VercelRequest,
  res: VercelResponse,
  deps: GenerateHandlerDeps = {},
) {
  const originAllowed = applyApiSecurityHeaders(req, res);
  if (!originAllowed) {
    return sendError(res, 403, 'CORS_FORBIDDEN', 'Origin not allowed.');
  }

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return sendError(res, 405, 'METHOD_NOT_ALLOWED', 'Only POST requests are allowed.');
  }

  const bodyResult = await parseJsonBody(req);
  if (!bodyResult.ok) {
    return sendError(res, bodyResult.status, bodyResult.code, bodyResult.message);
  }

  const validation = generateRequestSchema.safeParse(bodyResult.data);
  if (!validation.success) {
    const firstIssue = validation.error.issues[0];
    return sendError(
      res,
      400,
      'INVALID_INPUT',
      firstIssue?.message || 'Invalid generation parameters provided.',
    );
  }

  const clientId = getTrustedClientIdentifier(req);
  const limiter = deps.rateLimiter ?? enforceRateLimit;

  let releaseSlot: (() => Promise<void>) | undefined;
  try {
    const rl = await limiter(clientId);
    if (!rl.allowed) {
      if (rl.reason === 'UNCONFIGURED') {
        return sendError(
          res,
          503,
          'RATE_LIMITER_UNCONFIGURED',
          'Rate limiting environment variables are not configured.',
          false,
        );
      }
      if (rl.reason === 'REDIS_ERROR') {
        return sendError(
          res,
          503,
          'RATE_LIMITER_UNAVAILABLE',
          'Rate limit store is unreachable. Verify UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN.',
          true,
        );
      }
      return sendError(
        res,
        429,
        'RATE_LIMITED',
        'Too many requests. Please wait before generating again.',
        true,
        { 'Retry-After': String(rl.retryAfterSeconds ?? 60) },
      );
    }
    releaseSlot = rl.release;

    const { sections, prompt } = buildGenerateUserPrompt(validation.data);
    const data = await generateStructuredWithGemini(prompt, deps.geminiDeps);

    const payload: ApiSuccessPayload<GeneratedContent> = {
      success: true,
      data,
      meta: {
        generatedAt: new Date().toISOString(),
        sections,
      },
    };

    return res.status(200).json(payload);
  } catch (err) {
    if (err instanceof GeminiServiceError) {
      return sendError(res, err.httpStatus, err.code, err.message, err.retryable);
    }
    console.error('[TITLEi /api/generate] unexpected error');
    return sendError(
      res,
      500,
      'INTERNAL_ERROR',
      'An unexpected error occurred while generating content.',
      true,
    );
  } finally {
    if (releaseSlot) {
      await releaseSlot();
    }
  }
}

export default function handler(req: VercelRequest, res: VercelResponse) {
  return handleGenerate(req, res);
}
