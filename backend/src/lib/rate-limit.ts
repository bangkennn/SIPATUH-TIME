import type { NextRequest } from "next/server";

interface AttemptRecord {
  count: number;
  resetAt: number;
}

const WINDOW_MS = 15 * 60 * 1000; // 15 menit
const MAX_ATTEMPTS_PER_ACCOUNT = 5;
const MAX_ATTEMPTS_PER_IP = 20;
const MAX_STORE_ENTRIES = 5000;

const globalForRateLimit = globalThis as unknown as {
  sipatuhRateLimitStore?: Map<string, AttemptRecord>;
};

const store: Map<string, AttemptRecord> =
  globalForRateLimit.sipatuhRateLimitStore ?? new Map<string, AttemptRecord>();

if (process.env.NODE_ENV !== "production") {
  globalForRateLimit.sipatuhRateLimitStore = store;
}

function pruneExpiredEntries(now: number) {
  if (store.size < MAX_STORE_ENTRIES) return;
  for (const [key, record] of store.entries()) {
    if (record.resetAt <= now) {
      store.delete(key);
    }
  }
}

export function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "local";
}

function getBucketKeys(scope: "audit" | "survey", ip: string, identifier: string) {
  const normalizedId = identifier.trim().toLowerCase();
  return {
    accountKey: `${scope}:acct:${ip}:${normalizedId}`,
    ipKey: `${scope}:ip:${ip}`,
  };
}

export function checkLoginRateLimit(
  scope: "audit" | "survey",
  ip: string,
  identifier: string
): { allowed: true } | { allowed: false; retryAfterSeconds: number } {
  const now = Date.now();
  const { accountKey, ipKey } = getBucketKeys(scope, ip, identifier);

  const checks: Array<{ key: string; limit: number }> = [
    { key: accountKey, limit: MAX_ATTEMPTS_PER_ACCOUNT },
    { key: ipKey, limit: MAX_ATTEMPTS_PER_IP },
  ];

  for (const { key, limit } of checks) {
    const record = store.get(key);
    if (!record) continue;
    if (record.resetAt <= now) {
      store.delete(key);
      continue;
    }
    if (record.count >= limit) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((record.resetAt - now) / 1000)
      );
      return { allowed: false, retryAfterSeconds };
    }
  }

  return { allowed: true };
}

export function recordFailedLoginAttempt(
  scope: "audit" | "survey",
  ip: string,
  identifier: string
): void {
  const now = Date.now();
  pruneExpiredEntries(now);
  const { accountKey, ipKey } = getBucketKeys(scope, ip, identifier);

  for (const key of [accountKey, ipKey]) {
    const existing = store.get(key);
    if (!existing || existing.resetAt <= now) {
      store.set(key, { count: 1, resetAt: now + WINDOW_MS });
    } else {
      existing.count += 1;
      store.set(key, existing);
    }
  }
}

export function clearLoginRateLimit(
  scope: "audit" | "survey",
  ip: string,
  identifier: string
): void {
  const { accountKey } = getBucketKeys(scope, ip, identifier);
  store.delete(accountKey);
}
