import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  GeminiServiceError,
  generateStructuredWithGemini,
  normalizeGeneratedContent,
} from '../api/_lib/gemini';

const SAMPLE_VALID_PAYLOAD = JSON.stringify({
  titles: [
    {
      text: '  Clean Architecture in TypeScript \u0000 ',
      style: 'Educational',
      reasoning: 'Clear and direct.',
      quality_score: 120, // should clamp to 100
    },
  ],
  description: 'A practical walkthrough.',
  descriptions: [],
  hashtags: ['TypeScript', '#typescript', '#CleanCode'],
  tags: ['typescript', 'TypeScript', 'clean code'],
  hooks: ['Here is why most codebases slow down after month six.'],
  thumbnail_ideas: [
    {
      concept: 'Minimal diagram',
      text: 'CLEAN CODE',
      composition: 'Diagram left, face right',
      colors: 'Dark slate with purple highlight',
    },
  ],
  pinned_comments: ['Which pattern helped your team the most?'],
});

describe('Gemini Failover, Normalization & Resilience', () => {
  const prevEnv = { ...process.env };

  beforeEach(() => {
    process.env.GEMINI_API_KEY_1 = 'primary-secret-key';
    process.env.GEMINI_API_KEY_2 = 'secondary-secret-key';
    process.env.GEMINI_PRIMARY_MODEL = 'gemini-3.8-flash';
    process.env.GEMINI_FALLBACK_MODEL = 'gemini-3.1-flash-lite';
  });

  afterEach(() => {
    process.env = { ...prevEnv };
  });

  it('uses Key 1 by default and does not call Key 2 when Key 1 succeeds', async () => {
    const usedKeys: string[] = [];
    const result = await generateStructuredWithGemini('prompt', {
      callModel: async ({ apiKey }) => {
        usedKeys.push(apiKey);
        return SAMPLE_VALID_PAYLOAD;
      },
    });

    expect(usedKeys.length).toBeGreaterThan(0);
    expect(usedKeys).not.toContain('secondary-secret-key');
    expect(result.titles[0].text).toBe('Clean Architecture in TypeScript');
    expect(result.titles[0].quality_score).toBe(100);
    expect(result.hashtags).toEqual(['#TypeScript', '#CleanCode']);
    expect(result.tags).toEqual(['typescript', 'clean code']);
  });

  it('rotates to Key 2 on eligible key-specific 401/403 failure', async () => {
    const usedKeys: string[] = [];
    const result = await generateStructuredWithGemini('prompt', {
      callModel: async ({ apiKey }) => {
        usedKeys.push(apiKey);
        if (apiKey === 'primary-secret-key') {
          throw Object.assign(new Error('API_KEY_INVALID'), { status: 401 });
        }
        return SAMPLE_VALID_PAYLOAD;
      },
    });

    expect(usedKeys).toEqual(['primary-secret-key', 'secondary-secret-key']);
    expect(result.titles.length).toBe(1);
  });

  it('does NOT rotate keys on 429 quota errors', async () => {
    const usedKeys: string[] = [];
    await expect(
      generateStructuredWithGemini('prompt', {
        callModel: async ({ apiKey }) => {
          usedKeys.push(apiKey);
          throw Object.assign(new Error('RESOURCE_EXHAUSTED'), { status: 429 });
        },
      }),
    ).rejects.toThrow(GeminiServiceError);

    expect(usedKeys.length).toBeGreaterThan(0);
    expect(usedKeys).not.toContain('secondary-secret-key');
  });

  it('falls back to secondary model when primary model returns 404', async () => {
    const usedModels: string[] = [];
    const result = await generateStructuredWithGemini('prompt', {
      callModel: async ({ model }) => {
        usedModels.push(model);
        if (model === 'gemini-3.8-flash') {
          throw Object.assign(new Error('Model not found'), { status: 404 });
        }
        return SAMPLE_VALID_PAYLOAD;
      },
    });

    expect(usedModels).toEqual(['gemini-3.8-flash', 'gemini-3.1-flash-lite']);
    expect(result.titles.length).toBe(1);
  });

  it('retries transient errors and returns controlled error if both keys fail without leaking keys', async () => {
    let errCaught: unknown;
    try {
      await generateStructuredWithGemini('prompt', {
        callModel: async () => {
          throw Object.assign(new Error('API_KEY_INVALID primary-secret-key'), {
            status: 401,
          });
        },
      });
    } catch (err) {
      errCaught = err;
    }

    expect(errCaught).toBeInstanceOf(GeminiServiceError);
    expect((errCaught as Error).message).not.toContain('primary-secret-key');
    expect((errCaught as Error).message).not.toContain('secondary-secret-key');
  });

  it('rejects malformed non-JSON model responses cleanly', () => {
    expect(() => normalizeGeneratedContent('not valid json at all')).toThrow();
    expect(() =>
      normalizeGeneratedContent(JSON.stringify({ titles: [] })),
    ).toThrow();
  });
});
