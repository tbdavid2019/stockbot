/**
 * Lightweight bounded in-memory rate limiter for Next.js API Routes and Server Actions.
 * Protects public endpoints from automated scraping, credential stuffing, and unbounded memory growth.
 */

interface RateLimitRecord {
  count: number
  resetTime: number
}

const MAX_STORE_ENTRIES = 10_000
const memoryStore = new Map<string, RateLimitRecord>()

if (typeof setInterval !== 'undefined') {
  setInterval(() => {
    const now = Date.now()
    memoryStore.forEach((record, key) => {
      if (record.resetTime <= now) {
        memoryStore.delete(key)
      }
    })
  }, 5 * 60 * 1000).unref?.()
}

export interface RateLimitOptions {
  intervalMs?: number
  maxRequests?: number
}

export interface RateLimitResult {
  success: boolean
  limit: number
  remaining: number
  reset: number
}

export function checkRateLimit(
  identifier: string,
  options: RateLimitOptions = {}
): RateLimitResult {
  const { intervalMs = 60 * 1000, maxRequests = 30 } = options
  const now = Date.now()
  const cleanId = (identifier.trim() || 'unknown').slice(0, 128)

  const record = memoryStore.get(cleanId)

  if (!record || record.resetTime <= now) {
    // Evict expired entries first, then oldest entries if still at cap
    if (memoryStore.size >= MAX_STORE_ENTRIES) {
      memoryStore.forEach((r, k) => {
        if (r.resetTime <= now) memoryStore.delete(k)
      })
      while (memoryStore.size >= MAX_STORE_ENTRIES) {
        const oldest = memoryStore.keys().next().value
        if (oldest === undefined) break
        memoryStore.delete(oldest)
      }
    }
    const nextRecord: RateLimitRecord = {
      count: 1,
      resetTime: now + intervalMs
    }
    memoryStore.set(cleanId, nextRecord)
    return {
      success: true,
      limit: maxRequests,
      remaining: maxRequests - 1,
      reset: nextRecord.resetTime
    }
  }

  record.count++

  if (record.count > maxRequests) {
    return {
      success: false,
      limit: maxRequests,
      remaining: 0,
      reset: record.resetTime
    }
  }

  return {
    success: true,
    limit: maxRequests,
    remaining: maxRequests - record.count,
    reset: record.resetTime
  }
}

export function getClientIp(req: Request): string {
  // Prefer platform-set single-value headers over spoofable forwarded chains
  const vercelIp = req.headers.get('x-vercel-forwarded-for')
  if (vercelIp) {
    return vercelIp.split(',')[0].trim()
  }
  const cfConnectingIp = req.headers.get('cf-connecting-ip')
  if (cfConnectingIp) {
    return cfConnectingIp.trim()
  }
  const realIp = req.headers.get('x-real-ip')
  if (realIp) {
    return realIp.trim()
  }
  const forwardedFor = req.headers.get('x-forwarded-for')
  if (forwardedFor) {
    return forwardedFor.split(',')[0].trim()
  }
  return '127.0.0.1'
}
