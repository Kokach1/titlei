import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  regenerateRequestSchema,
  type ApiSuccessPayload,
  type CustomSection,
  type GeneratedContent,
} from '../shared/schemas.js';
import {
  applyApiSecurityHeaders,
  getTrustedClientIdentifier,
  parseJsonBody,
  sendError,
} from './_lib/http.js';
import { enforceRateLimit } from './_lib/rateLimit.js';
import { buildRegenerateUserPrompt } from './_lib/prompts.js';
import {
  GeminiServiceError,
  generateStructuredWithGemini,
  type GeminiGatewayDeps,
} from './_lib/gemini.js';

export interface RegenerateHandlerDeps {
  rateLimiter?: typeof enforceRateLimit;
  geminiDeps?: GeminiGatewayDeps;
}

const TARGET_TO_SECTION: Record<string, CustomSection> = {
  title: 'titles',
  description: 'description',
  hashtags: 'hashtags',
  tags: 'tags',
  hook: 'hooks',
  thumbnail_idea: 'thumbnail_ideas',
  pinned_comment: 'pinned_comments',
};

export async function handleRegenerate(
  req: VercelRequest,
  res: VercelResponse,
  deps: RegenerateHandlerDeps = {},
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

  const validation = regenerateRequestSchema.safeParse(bodyResult.data);
  if (!validation.success) {
    const firstIssue = validation.error.issues[0];
    return sendError(
      res,
      400,
      'INVALID_INPUT',
      firstIssue?.message || 'Invalid regeneration request.',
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
        'Too many requests. Please wait before regenerating.',
        true,
        { 'Retry-After': String(rl.retryAfterSeconds ?? 60) },
      );
    }
    releaseSlot = rl.release;

    const prompt = buildRegenerateUserPrompt(validation.data);
    const full = await generateStructuredWithGemini(prompt, deps.geminiDeps);

    const partial: Partial<GeneratedContent> = {};
    switch (validation.data.target) {
      case 'title':
        partial.titles = full.titles.slice(0, 1);
        break;
      case 'description':
        partial.description = full.description;
        break;
      case 'hashtags':
        partial.hashtags = full.hashtags;
        break;
      case 'tags':
        partial.tags = full.tags;
        break;
      case 'hook':
        partial.hooks = full.hooks.slice(0, 1);
        break;
      case 'thumbnail_idea':
        partial.thumbnail_ideas = full.thumbnail_ideas;
        break;
      case 'pinned_comment':
        partial.pinned_comments = full.pinned_comments.slice(0, 1);
        break;
    }

    const payload: ApiSuccessPayload<Partial<GeneratedContent>> = {
      success: true,
      data: partial,
      meta: {
        generatedAt: new Date().toISOString(),
        sections: [TARGET_TO_SECTION[validation.data.target]],
      },
    };

    return res.status(200).json(payload);
  } catch (err) {
    if (err instanceof GeminiServiceError) {
      return sendError(res, err.httpStatus, err.code, err.message, err.retryable);
    }
    console.error('[TITLEi /api/regenerate] unexpected error');
    return sendError(
      res,
      500,
      'INTERNAL_ERROR',
      'An unexpected error occurred while regenerating content.',
      true,
    );
  } finally {
    if (releaseSlot) {
      await releaseSlot();
    }
  }
}

export default function handler(req: VercelRequest, res: VercelResponse) {
  return handleRegenerate(req, res);
}
