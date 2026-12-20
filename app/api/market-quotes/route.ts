import { NextRequest, NextResponse } from 'next/server'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'

export const maxDuration = 30
export const dynamic = 'force-dynamic'

export interface MarketQuoteItem {
  symbol: string
  name: string
  market: 'TW' | 'US'
  yahoo: string
  price?: string
  change?: number
  changePercent?: number
  stale?: boolean
}

// Symbol roster only — NO hardcoded fake prices
const QUOTE_SYMBOLS: Omit<MarketQuoteItem, 'price' | 'change' | 'changePercent' | 'stale'>[] = [
  { symbol: '2330', name: '台積電', market: 'TW', yahoo: '2330.TW' },
  { symbol: 'NVDA', name: 'NVIDIA', market: 'US', yahoo: 'NVDA' },
  { symbol: '2317', name: '鴻海', market: 'TW', yahoo: '2317.TW' },
  { symbol: 'AAPL', name: 'Apple', market: 'US', yahoo: 'AAPL' },
  { symbol: '2454', name: '聯發科', market: 'TW', yahoo: '2454.TW' },
  { symbol: 'MSFT', name: 'Microsoft', market: 'US', yahoo: 'MSFT' },
  { symbol: '2382', name: '廣達', market: 'TW', yahoo: '2382.TW' },
  { symbol: 'TSLA', name: 'Tesla', market: 'US', yahoo: 'TSLA' },
  { symbol: '2881', name: '富邦金', market: 'TW', yahoo: '2881.TW' },
  { symbol: 'GOOGL', name: 'Alphabet', market: 'US', yahoo: 'GOOGL' },
  { symbol: '2603', name: '長榮', market: 'TW', yahoo: '2603.TW' },
  { symbol: 'META', name: 'Meta', market: 'US', yahoo: 'META' }
]

let cache: { timestamp: number; quotes: MarketQuoteItem[] } = {
  timestamp: 0,
  quotes: QUOTE_SYMBOLS.map(s => ({ ...s, stale: true }))
}

const CACHE_TTL_MS = 60 * 1000

export async function GET(req: NextRequest) {
  const ip = getClientIp(req)
  const rate = checkRateLimit(`market_quotes:${ip}`, { maxRequests: 60, intervalMs: 60_000 })
  if (!rate.success) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
  }

  const now = Date.now()
  if (cache.timestamp > 0 && now - cache.timestamp < CACHE_TTL_MS) {
    return NextResponse.json(
      { quotes: cache.quotes, cached: true, updatedAt: new Date(cache.timestamp).toISOString() },
      { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=60, stale-while-revalidate=120' } }
    )
  }

  try {
    const results = await Promise.allSettled(
      QUOTE_SYMBOLS.map(async item => {
        const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(item.yahoo)}?range=1d&interval=1d`
        const res = await fetch(url, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'
          },
          signal: AbortSignal.timeout(3500),
          next: { revalidate: 60 }
        })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const data = await res.json()
        const meta = data?.chart?.result?.[0]?.meta
        const rawPrice = meta?.regularMarketPrice
        const prev = meta?.chartPreviousClose ?? meta?.previousClose
        if (typeof rawPrice !== 'number' || !Number.isFinite(rawPrice)) {
          throw new Error('Missing numeric price')
        }

        const change = typeof prev === 'number' && Number.isFinite(prev) ? +(rawPrice - prev).toFixed(2) : undefined
        const changePercent =
          typeof prev === 'number' && prev !== 0 && change !== undefined
            ? +((change / prev) * 100).toFixed(2)
            : undefined

        return {
          ...item,
          price: String(rawPrice),
          change,
          changePercent,
          stale: false
        } satisfies MarketQuoteItem
      })
    )

    let anyFresh = false
    const updatedQuotes: MarketQuoteItem[] = results.map((result, index) => {
      if (result.status === 'fulfilled') {
        anyFresh = true
        return result.value
      }
      const prevCached = cache.quotes[index]
      if (prevCached?.price) {
        return { ...prevCached, stale: true }
      }
      return { ...QUOTE_SYMBOLS[index], stale: true }
    })

    if (anyFresh) {
      cache = { timestamp: now, quotes: updatedQuotes }
    }

    return NextResponse.json(
      {
        quotes: updatedQuotes,
        cached: !anyFresh,
        degraded: !anyFresh,
        updatedAt: cache.timestamp > 0 ? new Date(cache.timestamp).toISOString() : null
      },
      {
        headers: {
          'Cache-Control': anyFresh
            ? 'public, max-age=60, s-maxage=60, stale-while-revalidate=120'
            : 'public, max-age=15, s-maxage=15'
        }
      }
    )
  } catch (error) {
    console.warn('[market-quotes] Failed to fetch live quotes:', error)
    return NextResponse.json(
      {
        quotes: cache.quotes.map(q => ({ ...q, stale: true })),
        cached: true,
        error: true,
        updatedAt: cache.timestamp > 0 ? new Date(cache.timestamp).toISOString() : null
      },
      { headers: { 'Cache-Control': 'public, max-age=15, s-maxage=15' } }
    )
  }
}
