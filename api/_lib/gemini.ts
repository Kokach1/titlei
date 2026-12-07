import { GoogleGenAI, ThinkingLevel, Type, type Schema } from '@google/genai';
import {
  generatedContentSchema,
  type GeneratedContent,
} from '../../shared/schemas.js';
import { sanitizePlainText } from './http.js';
import { GLOBAL_SYSTEM_PROMPT } from './prompts.js';

const DEFAULT_PRIMARY_MODEL = 'gemini-3.5-flash-lite';
const DEFAULT_FALLBACK_MODEL = 'gemini-2.5-flash';
const FAST_FREE_FLASH_BACKUP = 'gemini-3.5-flash-lite';
const UNIVERSAL_FREE_FLASH_BACKUP = 'gemini-2.5-flash';
const CONGESTED_PROBE_TIMEOUT_MS = 5500;
const PER_ATTEMPT_TIMEOUT_MS = 14500;
const TOTAL_GEMINI_BUDGET_MS = 23500;
const MAX_TRANSIENT_RETRIES = 1;

let cachedDiscoveredModel: string | null = null;
const unavailableModels = new Set<string>();

function cleanEnv(val?: string): string {
  return (val ?? '').trim().replace(/^["']|["']$/g, '');
}

const GEMINI_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  required: [
    'titles',
    'description',
    'hashtags',
    'tags',
    'hooks',
    'thumbnail_ideas',
    'pinned_comments',
  ],
  properties: {
    titles: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ['text', 'style', 'reasoning', 'quality_score'],
        properties: {
          text: { type: Type.STRING },
          style: { type: Type.STRING },
          reasoning: { type: Type.STRING },
          quality_score: { type: Type.INTEGER },
        },
      },
    },
    description: { type: Type.STRING },
    descriptions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    hashtags: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    tags: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    hooks: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    thumbnail_ideas: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ['concept', 'text', 'composition', 'colors'],
        properties: {
          concept: { type: Type.STRING },
          text: { type: Type.STRING },
          composition: { type: Type.STRING },
          colors: { type: Type.STRING },
        },
      },
    },
    pinned_comments: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
};

export interface GeminiGatewayDeps {
  callModel?: (params: {
    apiKey: string;
    model: string;
    prompt: string;
    systemInstruction: string;
    timeoutMs: number;
  }) => Promise<string>;
}

interface ClassifiedError {
  kind: 'key_invalid' | 'quota' | 'transient' | 'model_unavailable' | 'malformed' | 'fatal';
  statusCode: number;
}

export function classifyProviderError(err: unknown): ClassifiedError {
  if (err instanceof SyntaxError || (err && typeof err === 'object' && (err as { name?: string }).name === 'ZodError')) {
    return { kind: 'malformed', statusCode: 502 };
  }

  const obj = (err ?? {}) as { status?: number; code?: number; message?: string; name?: string };
  const status = Number(obj.status ?? obj.code ?? 0);
  const msg = String(obj.message ?? '').toLowerCase();

  if (obj.name === 'AbortError' || obj.name === 'TimeoutError') {
    return { kind: 'transient', statusCode: 504 };
  }

  if (
    status === 401 ||
    status === 403 ||
    msg.includes('api key not valid') ||
    msg.includes('api_key_invalid') ||
    msg.includes('permission_denied') ||
    msg.includes('unauthenticated')
  ) {
    return { kind: 'key_invalid', statusCode: status || 401 };
  }

  if (
    status === 429 ||
    msg.includes('resource_exhausted') ||
    msg.includes('quota') ||
    msg.includes('rate limit')
  ) {
    return { kind: 'quota', statusCode: 429 };
  }

  if (status === 404 || msg.includes('model') && msg.includes('not found')) {
    return { kind: 'model_unavailable', statusCode: 404 };
  }

  if (
    status === 408 ||
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504 ||
    msg.includes('timeout') ||
    msg.includes('aborted') ||
    msg.includes('econnreset') ||
    msg.includes('fetch failed')
  ) {
    return { kind: 'transient', statusCode: status || 503 };
  }

  return { kind: 'fatal', statusCode: status || 500 };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildThinkingConfig(model: string) {
  const lower = model.toLowerCase();
  if (lower.includes('gemini-3') && lower.includes('lite')) {
    return { thinkingLevel: ThinkingLevel.MINIMAL };
  }
  if (lower.includes('gemini-3')) {
    return { thinkingLevel: ThinkingLevel.LOW };
  }
  if (lower.includes('gemini-2.5') || lower.includes('latest')) {
    return { thinkingBudget: 0 };
  }
  return undefined;
}

async function defaultCallModel(params: {
  apiKey: string;
  model: string;
  prompt: string;
  systemInstruction: string;
  timeoutMs: number;
}): Promise<string> {
  const ai = new GoogleGenAI({ apiKey: params.apiKey });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), params.timeoutMs);

  const thinkingConfig = buildThinkingConfig(params.model);

  const execute = (withThinking: boolean) =>
    ai.models.generateContent({
      model: params.model,
      contents: params.prompt,
      config: {
        systemInstruction: params.systemInstruction,
        temperature: 0.8,
        maxOutputTokens: 4096,
        responseMimeType: 'application/json',
        responseSchema: GEMINI_RESPONSE_SCHEMA,
        ...(withThinking && thinkingConfig ? { thinkingConfig } : {}),
        abortSignal: controller.signal,
      },
    });

  try {
    try {
      const response = await execute(true);
      return response.text ?? '';
    } catch (err) {
      const msg = String((err as { message?: string })?.message ?? '').toLowerCase();
      if (thinkingConfig && msg.includes('thinking')) {
        const response = await execute(false);
        return response.text ?? '';
      }
      throw err;
    }
  } finally {
    clearTimeout(timer);
  }
}

export function normalizeGeneratedContent(rawJsonText: string): GeneratedContent {
  let clean = rawJsonText.trim();
  if (clean.startsWith('```')) {
    clean = clean.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }

  const parsedJson = JSON.parse(clean) as Record<string, unknown>;
  if (parsedJson && parsedJson.descriptions === null) {
    delete parsedJson.descriptions;
  }
  if (parsedJson && Array.isArray(parsedJson.titles)) {
    parsedJson.titles = parsedJson.titles.map((item) => {
      if (item && typeof item === 'object' && 'quality_score' in item) {
        const score = Number((item as { quality_score: unknown }).quality_score);
        return {
          ...item,
          quality_score: Number.isFinite(score)
            ? Math.max(0, Math.min(100, Math.round(score)))
            : 75,
        };
      }
      return item;
    });
  }
  const validated = generatedContentSchema.parse(parsedJson);

  const uniqueHashtags: string[] = [];
  const seenHashtags = new Set<string>();
  for (const tag of validated.hashtags) {
    const cleanTag = sanitizePlainText(tag).replace(/\s+/g, '');
    if (!cleanTag) continue;
    const withHash = cleanTag.startsWith('#') ? cleanTag : `#${cleanTag}`;
    if (!seenHashtags.has(withHash.toLowerCase())) {
      seenHashtags.add(withHash.toLowerCase());
      uniqueHashtags.push(withHash);
    }
  }

  const uniqueTags: string[] = [];
  const seenTags = new Set<string>();
  for (const t of validated.tags) {
    const cleanTag = sanitizePlainText(t);
    if (!cleanTag || seenTags.has(cleanTag.toLowerCase())) continue;
    seenTags.add(cleanTag.toLowerCase());
    uniqueTags.push(cleanTag);
  }

  return {
    titles: validated.titles.map((t) => ({
      text: sanitizePlainText(t.text),
      style: sanitizePlainText(t.style),
      reasoning: sanitizePlainText(t.reasoning),
      quality_score: Math.max(0, Math.min(100, Math.round(t.quality_score))),
    })),
    description: sanitizePlainText(validated.description),
    descriptions: validated.descriptions ? validated.descriptions.map(sanitizePlainText).filter(Boolean) : undefined,
    hashtags: uniqueHashtags,
    tags: uniqueTags,
    hooks: validated.hooks.map(sanitizePlainText).filter(Boolean),
    thumbnail_ideas: validated.thumbnail_ideas.map((idea) => ({
      concept: sanitizePlainText(idea.concept),
      text: sanitizePlainText(idea.text),
      composition: sanitizePlainText(idea.composition),
      colors: sanitizePlainText(idea.colors),
    })),
    pinned_comments: validated.pinned_comments.map(sanitizePlainText).filter(Boolean),
  };
}

export class GeminiServiceError extends Error {
  code: string;
  httpStatus: number;
  retryable: boolean;

  constructor(code: string, message: string, httpStatus: number, retryable: boolean) {
    super(message);
    this.name = 'GeminiServiceError';
    this.code = code;
    this.httpStatus = httpStatus;
    this.retryable = retryable;
  }
}

async function discoverActiveFlashModels(
  apiKey: string,
  excludeModels: Set<string>,
): Promise<string[]> {
  try {
    const ai = new GoogleGenAI({ apiKey });
    const pager = await ai.models.list({ config: { pageSize: 100 } });
    const textGeminiModels = pager.page
      .filter((m) => {
        const name = (m.name ?? '').replace(/^models\//, '');
        if (!name || excludeModels.has(name)) return false;
        const lower = name.toLowerCase();
        if (!lower.includes('gemini')) return false;
        if (
          lower.includes('image') ||
          lower.includes('audio') ||
          lower.includes('tts') ||
          lower.includes('embedding') ||
          lower.includes('robotics') ||
          lower.includes('computer-use') ||
          lower === 'gemini-2.5-flash-lite' ||
          lower === 'gemini-2.0-flash'
        ) {
          return false;
        }
        const actions = m.supportedActions ?? [];
        return actions.length === 0 || actions.includes('generateContent');
      })
      .map((m) => (m.name ?? '').replace(/^models\//, ''));

    const scoreModel = (name: string): number => {
      const l = name.toLowerCase();
      let score = 0;
      if (l.includes('flash')) score += 50;
      // Known Google AI Studio free-tier Flash models get highest priority
      if (l === 'gemini-2.5-flash' || l === 'gemini-2.5-flash-lite') score += 45;
      else if (l === 'gemini-2.0-flash' || l === 'gemini-2.0-flash-lite') score += 40;
      else if (l === 'gemini-flash-latest' || l === 'gemini-flash-lite-latest') score += 35;
      else if (l.includes('gemini-2.5')) score += 26;
      else if (l.includes('gemini-2.0')) score += 20;
      else if (l.includes('gemini-3')) score += 15;
      if (l.includes('lite')) score += 5;
      if (l.includes('preview')) score -= 28;
      if (l.includes('exp') || l.includes('thinking') || l.includes('001')) score -= 18;
      return score;
    };

    textGeminiModels.sort((a, b) => scoreModel(b) - scoreModel(a) || b.localeCompare(a));
    const selected: string[] = [];
    const pickFirst = (pred: (n: string) => boolean) => {
      const match = textGeminiModels.find((n) => pred(n) && !selected.includes(n));
      if (match) selected.push(match);
    };
    pickFirst((n) => n.toLowerCase() === 'gemini-2.5-flash');
    pickFirst((n) => n.toLowerCase() === 'gemini-2.5-flash-lite');
    pickFirst((n) => n.toLowerCase() === 'gemini-2.0-flash');
    pickFirst((n) => n.toLowerCase() === 'gemini-flash-latest');
    for (const m of textGeminiModels) {
      if (selected.length >= 5) break;
      if (!selected.includes(m)) selected.push(m);
    }

    console.info(
      `[TITLEi Gemini] discovered candidateCount=${textGeminiModels.length} top=${selected.join(',') || 'none'}`,
    );
    return selected;
  } catch (err) {
    const classified = classifyProviderError(err);
    console.error(`[TITLEi Gemini] models.list failed: kind=${classified.kind} status=${classified.statusCode}`);
    return [];
  }
}

export async function generateStructuredWithGemini(
  prompt: string,
  deps: GeminiGatewayDeps = {},
): Promise<GeneratedContent> {
  const key1 = cleanEnv(process.env.GEMINI_API_KEY_1);
  const key2 = cleanEnv(process.env.GEMINI_API_KEY_2);
  const primaryModel = cleanEnv(process.env.GEMINI_PRIMARY_MODEL) || DEFAULT_PRIMARY_MODEL;
  const fallbackModel = cleanEnv(process.env.GEMINI_FALLBACK_MODEL) || DEFAULT_FALLBACK_MODEL;

  const keys = [key1, key2].filter((k): k is string => Boolean(k));
  if (keys.length === 0) {
    throw new GeminiServiceError(
      'AI_NOT_CONFIGURED',
      'AI generation service is not configured yet.',
      503,
      false,
    );
  }

  const callModel = deps.callModel ?? defaultCallModel;
  const models = [
    cachedDiscoveredModel,
    primaryModel,
    fallbackModel,
    FAST_FREE_FLASH_BACKUP,
    UNIVERSAL_FREE_FLASH_BACKUP,
  ]
    .filter((m): m is string => Boolean(m))
    .filter(
      (m, i, arr) =>
        arr.indexOf(m) === i &&
        (Boolean(deps.callModel) || !unavailableModels.has(m)),
    );

  const startedAt = Date.now();
  let lastClassified: ClassifiedError = { kind: 'fatal', statusCode: 500 };

  for (let keyIdx = 0; keyIdx < keys.length; keyIdx++) {
    const apiKey = keys[keyIdx];
    let keyFailedPermanently = false;
    let shouldDiscoverModels = true;

    for (let modelIdx = 0; modelIdx < models.length; modelIdx++) {
      const model = models[modelIdx];
      const isSlowOrUnstableCandidate =
        model === 'gemini-3.8-flash' ||
        model === 'gemini-3.7-flash' ||
        model === 'gemini-3.6-flash' ||
        model === 'gemini-3.1-flash-lite';

      for (let attempt = 0; attempt <= MAX_TRANSIENT_RETRIES; attempt++) {
        const elapsed = Date.now() - startedAt;
        const remainingBudget = TOTAL_GEMINI_BUDGET_MS - elapsed;
        if (remainingBudget <= 1200) {
          lastClassified = { kind: 'transient', statusCode: 504 };
          shouldDiscoverModels = false;
          break;
        }

        const cap =
          isSlowOrUnstableCandidate && modelIdx < models.length - 1
            ? CONGESTED_PROBE_TIMEOUT_MS
            : PER_ATTEMPT_TIMEOUT_MS;
        const attemptTimeout = Math.min(cap, remainingBudget);

        try {
          const text = await callModel({
            apiKey,
            model,
            prompt,
            systemInstruction: GLOBAL_SYSTEM_PROMPT,
            timeoutMs: attemptTimeout,
          });
          if (!deps.callModel) {
            cachedDiscoveredModel = model;
          }
          return normalizeGeneratedContent(text);
        } catch (err) {
          const classified = classifyProviderError(err);
          lastClassified = classified;

          // Sanitized error log without ever printing API keys or raw user topics
          console.error(
            `[TITLEi Gemini] attempt failed: keySlot=${keyIdx + 1} model=${model} kind=${classified.kind} status=${classified.statusCode} elapsedMs=${Date.now() - startedAt}`,
          );

          if (classified.kind === 'key_invalid') {
            // Eligible key-specific failure -> rotate to key 2 if available
            keyFailedPermanently = true;
            shouldDiscoverModels = false;
            break;
          }

          if (classified.kind === 'quota') {
            // Do not rotate keys on 429, but try other models on the same key (free-tier limits are per-model)
            break;
          }

          if (classified.kind === 'model_unavailable') {
            // Remember 404 model in warm instance and move to fallback
            if (!deps.callModel) {
              unavailableModels.add(model);
            }
            break;
          }

          shouldDiscoverModels = false;

          const isLastModel = modelIdx === models.length - 1;
          if (
            (classified.kind === 'malformed' || (classified.kind === 'transient' && isLastModel)) &&
            attempt < MAX_TRANSIENT_RETRIES
          ) {
            const backoffMs = 350 * Math.pow(2, attempt);
            if (Date.now() - startedAt + backoffMs + 1500 < TOTAL_GEMINI_BUDGET_MS) {
              await sleep(backoffMs);
              continue;
            }
          }

          // Exhausted retries or budget for this model
          break;
        }
      }

      if (keyFailedPermanently || Date.now() - startedAt >= TOTAL_GEMINI_BUDGET_MS - 1200) break;
    }

    // If static model IDs returned 404 or 429 on a real SDK call, discover active free-tier Flash models on the same key
    if (
      shouldDiscoverModels &&
      !deps.callModel &&
      Date.now() - startedAt < TOTAL_GEMINI_BUDGET_MS - 3000
    ) {
      const discoveredList = await discoverActiveFlashModels(apiKey, new Set(models));
      for (const discovered of discoveredList) {
        const remaining = TOTAL_GEMINI_BUDGET_MS - (Date.now() - startedAt);
        if (remaining < 2500) break;
        try {
          const text = await callModel({
            apiKey,
            model: discovered,
            prompt,
            systemInstruction: GLOBAL_SYSTEM_PROMPT,
            timeoutMs: Math.min(PER_ATTEMPT_TIMEOUT_MS, remaining),
          });
          cachedDiscoveredModel = discovered;
          return normalizeGeneratedContent(text);
        } catch (err) {
          const discClassified = classifyProviderError(err);
          if (discClassified.kind !== 'model_unavailable') {
            lastClassified = discClassified;
          }
          console.error(
            `[TITLEi Gemini] discovered model failed: model=${discovered} kind=${discClassified.kind} status=${discClassified.statusCode}`,
          );
          if (discClassified.kind === 'key_invalid') {
            break;
          }
        }
      }
    }

    // Never rotate keys on quota errors
    if (lastClassified.kind === 'quota') {
      throw new GeminiServiceError(
        'AI_QUOTA_EXCEEDED',
        'Google Gemini free-tier quota is exhausted or unavailable for this API key. Check your rate limits in Google AI Studio.',
        429,
        true,
      );
    }

    // Only attempt secondary key on eligible key-specific failures
    if (!keyFailedPermanently) {
      break;
    }
  }

  if (lastClassified.kind === 'transient') {
    const isOverload = lastClassified.statusCode === 503;
    throw new GeminiServiceError(
      'AI_TEMPORARILY_UNAVAILABLE',
      isOverload
        ? 'Google AI models are experiencing temporary high demand. Please try again in a moment.'
        : 'The AI service took too long to respond. Please try again.',
      isOverload ? 503 : 504,
      true,
    );
  }

  if (lastClassified.kind === 'key_invalid') {
    throw new GeminiServiceError(
      'AI_KEY_INVALID',
      'The configured Gemini API key was rejected by Google AI. Verify GEMINI_API_KEY_1 in Vercel Environment Variables.',
      502,
      false,
    );
  }

  if (lastClassified.kind === 'model_unavailable') {
    throw new GeminiServiceError(
      'AI_MODEL_UNAVAILABLE',
      'The configured Gemini model is unavailable. Set GEMINI_PRIMARY_MODEL to an active model (e.g. gemini-2.5-flash).',
      502,
      false,
    );
  }

  if (lastClassified.kind === 'malformed') {
    throw new GeminiServiceError(
      'AI_OUTPUT_INVALID',
      'The AI returned an incomplete response. Please try again.',
      502,
      true,
    );
  }

  throw new GeminiServiceError(
    'AI_GENERATION_FAILED',
    'Unable to generate content right now. Please try again shortly.',
    502,
    true,
  );
}
