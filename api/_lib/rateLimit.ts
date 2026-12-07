import { Redis } from '@upstash/redis';

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds?: number;
  reason?: 'MINUTE_LIMIT' | 'HOUR_LIMIT' | 'CONCURRENCY_LIMIT' | 'UNCONFIGURED' | 'REDIS_ERROR';
  release?: () => Promise<void>;
}

const MINUTE_LIMIT = 5;
const HOUR_LIMIT = 30;
const MAX_CONCURRENT = 2;
const REDIS_OP_TIMEOUT_MS = 3500;

function withTimeout<T>(promise: Promise<T>, ms = REDIS_OP_TIMEOUT_MS): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('REDIS_TIMEOUT')), ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

let cachedRedis: Redis | null = null;

function cleanEnvValue(val?: string): string {
  return (val ?? '').trim().replace(/^["']|["']$/g, '');
}

function getRedisClient(): Redis | null {
  const url = cleanEnvValue(process.env.UPSTASH_REDIS_REST_URL);
  const token = cleanEnvValue(process.env.UPSTASH_REDIS_REST_TOKEN);
  if (!url || !token || !url.startsWith('https://')) return null;
  if (!cachedRedis) {
    cachedRedis = new Redis({ url, token });
  }
  return cachedRedis;
}

export async function enforceRateLimit(
  clientId: string,
  redisOverride?: Pick<Redis, 'incr' | 'expire' | 'decr' | 'ttl'>,
): Promise<RateLimitResult> {
  const redis = redisOverride ?? getRedisClient();

  if (!redis) {
    // In production, require distributed Redis rate limiting
    if (process.env.NODE_ENV === 'production' || process.env.VERCEL_ENV === 'production') {
      return {
        allowed: false,
        retryAfterSeconds: 60,
        reason: 'UNCONFIGURED',
      };
    }
    // Local development without Redis provisioned
    return {
      allowed: true,
      release: async () => {},
    };
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const minuteBucket = Math.floor(nowSec / 60);
  const hourBucket = Math.floor(nowSec / 3600);

  const minuteKey = `rl:min:${clientId}:${minuteBucket}`;
  const hourKey = `rl:hr:${clientId}:${hourBucket}`;
  const concurrentKey = `rl:conc:${clientId}`;

  // Check concurrency first with bounded timeout
  let concCount: number;
  try {
    concCount = await withTimeout(redis.incr(concurrentKey));
    if (concCount === 1) {
      await withTimeout(redis.expire(concurrentKey, 45));
    }
  } catch {
    console.error('[TITLEi RateLimit] Redis request failed or timed out during concurrency check');
    return {
      allowed: false,
      retryAfterSeconds: 15,
      reason: 'REDIS_ERROR',
    };
  }
  if (concCount > MAX_CONCURRENT) {
    await withTimeout(redis.decr(concurrentKey)).catch(() => {});
    return {
      allowed: false,
      retryAfterSeconds: 5,
      reason: 'CONCURRENCY_LIMIT',
    };
  }

  const release = async () => {
    try {
      const remaining = await withTimeout(redis.decr(concurrentKey), 2000);
      if (remaining <= 0) {
        await withTimeout(redis.expire(concurrentKey, 1), 2000);
      }
    } catch {
      // Best-effort concurrency release; 45s TTL guards against leaks
    }
  };

  try {
    const minCount = await withTimeout(redis.incr(minuteKey));
    if (minCount === 1) {
      await withTimeout(redis.expire(minuteKey, 65));
    }
    if (minCount > MINUTE_LIMIT) {
      await release();
      const ttl = await withTimeout(redis.ttl(minuteKey)).catch(() => -1);
      return {
        allowed: false,
        retryAfterSeconds: ttl > 0 ? ttl : 60 - (nowSec % 60),
        reason: 'MINUTE_LIMIT',
      };
    }

    const hrCount = await withTimeout(redis.incr(hourKey));
    if (hrCount === 1) {
      await withTimeout(redis.expire(hourKey, 3610));
    }
    if (hrCount > HOUR_LIMIT) {
      await release();
      const ttl = await withTimeout(redis.ttl(hourKey)).catch(() => -1);
      return {
        allowed: false,
        retryAfterSeconds: ttl > 0 ? ttl : 3600 - (nowSec % 3600),
        reason: 'HOUR_LIMIT',
      };
    }

    return { allowed: true, release };
  } catch {
    await release();
    console.error('[TITLEi RateLimit] Redis request failed or timed out during quota check');
    return {
      allowed: false,
      retryAfterSeconds: 15,
      reason: 'REDIS_ERROR',
    };
  }
}
