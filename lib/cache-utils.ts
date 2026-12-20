/**
 * Shared bounded TTL LRU cache, singleflight deduplication, and timezone helpers.
 * Keeps serverless memory strictly bounded across warm isolates.
 */

export interface BoundedTtlCacheOptions {
  maxEntries?: number
  defaultTtlMs?: number
}

export class BoundedTtlCache<V> {
  private readonly maxEntries: number
  private readonly defaultTtlMs: number
  private readonly store = new Map<string, { value: V; expiresAt: number }>()

  constructor(options: BoundedTtlCacheOptions = {}) {
    this.maxEntries = options.maxEntries ?? 300
    this.defaultTtlMs = options.defaultTtlMs ?? 60_000
  }

  get(key: string): V | undefined {
    const entry = this.store.get(key)
    if (!entry) return undefined
    if (entry.expiresAt <= Date.now()) {
      this.store.delete(key)
      return undefined
    }
    // Refresh recency (true LRU)
    this.store.delete(key)
    this.store.set(key, entry)
    return entry.value
  }

  set(key: string, value: V, ttlMs: number = this.defaultTtlMs): void {
    const now = Date.now()
    if (this.store.has(key)) {
      this.store.delete(key)
    } else if (this.store.size >= this.maxEntries) {
      // Sweep expired entries first before evicting LRU
      for (const [k, entry] of this.store.entries()) {
        if (entry.expiresAt <= now) {
          this.store.delete(k)
        }
      }
      while (this.store.size >= this.maxEntries) {
        const oldestKey = this.store.keys().next().value
        if (oldestKey === undefined) break
        this.store.delete(oldestKey)
      }
    }
    this.store.set(key, { value, expiresAt: now + ttlMs })
  }

  delete(key: string): void {
    this.store.delete(key)
  }

  clear(): void {
    this.store.clear()
  }

  get size(): number {
    return this.store.size
  }
}

export function createSingleflight<T>() {
  const inflight = new Map<string, Promise<T>>()
  return async (key: string, fn: () => Promise<T>): Promise<T> => {
    const existing = inflight.get(key)
    if (existing) return existing
    const promise = fn().finally(() => {
      inflight.delete(key)
    })
    inflight.set(key, promise)
    return promise
  }
}

/**
 * Formats a Date as YYYY-MM-DD in the given IANA timezone (default: Asia/Taipei).
 */
export function getDateStringInTimeZone(
  timeZone: string = 'Asia/Taipei',
  date: Date = new Date()
): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(date)
}

export function getTaipeiDateString(date: Date = new Date()): string {
  return getDateStringInTimeZone('Asia/Taipei', date)
}

/**
 * Computes exact UTC offset string (e.g. "UTC+8", "UTC-4") for an IANA timezone at a given instant.
 */
export function getTimeZoneOffsetLabel(
  timeZone: string,
  date: Date = new Date()
): string {
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
      hour12: false
    })
    const parts = formatter.formatToParts(date)
    const map: Record<string, number> = {}
    for (const p of parts) {
      if (p.type !== 'literal') map[p.type] = Number(p.value)
    }
    const asUtc = Date.UTC(
      map.year,
      map.month - 1,
      map.day,
      map.hour === 24 ? 0 : map.hour,
      map.minute,
      map.second || 0
    )
    const offsetMinutes = Math.round((asUtc - date.getTime()) / 60_000)
    const sign = offsetMinutes >= 0 ? '+' : '-'
    const absM = Math.abs(offsetMinutes)
    const hours = Math.floor(absM / 60)
    const mins = absM % 60
    return `UTC${sign}${hours}${mins > 0 ? `:${mins.toString().padStart(2, '0')}` : ''}`
  } catch {
    return 'UTC'
  }
}

/**
 * Validates that a URL is safe for rendering inside an <a href> (http:/https: only).
 */
export function getSafeHref(url: string | undefined | null): string | undefined {
  if (!url || typeof url !== 'string') return undefined
  const trimmed = url.trim()
  if (!trimmed) return undefined
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString()
    }
    return undefined
  } catch {
    return undefined
  }
}
