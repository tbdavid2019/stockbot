import { NextRequest, NextResponse } from 'next/server'
import { fetchEarningsCalls } from '@/lib/quant/earnings-call'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'

export const maxDuration = 30
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    const ip = getClientIp(req)
    const rate = checkRateLimit(`earnings_calls:${ip}`, {
      maxRequests: 30,
      intervalMs: 60_000
    })
    if (!rate.success) {
      return NextResponse.json(
        { success: false, error: '查詢過於頻繁，請稍後再試。' },
        { status: 429 }
      )
    }

    const { searchParams } = new URL(req.url)
    const symbol = searchParams.get('symbol') || searchParams.get('q') || undefined
    const marketParam = (searchParams.get('market') || 'ALL').toUpperCase()
    const validMarkets = ['TW', 'US', 'JP', 'KR', 'OTHER', 'ALL'] as const
    const market = validMarkets.includes(marketParam as (typeof validMarkets)[number])
      ? (marketParam as (typeof validMarkets)[number])
      : 'ALL'

    const rawLimit = Number.parseInt(searchParams.get('limit') || '500', 10)
    const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(rawLimit, 1), 1000) : 500
    const isRefresh = searchParams.get('refresh') === '1' || searchParams.get('nocache') === '1'

    const data = await fetchEarningsCalls({
      symbol,
      market,
      limit,
      bypassCache: isRefresh
    })

    return NextResponse.json(
      {
        success: true,
        data
      },
      {
        headers: {
          'Cache-Control': isRefresh
            ? 'no-cache, no-store, must-revalidate'
            : 'public, s-maxage=300, stale-while-revalidate=600'
        }
      }
    )
  } catch (err: unknown) {
    console.error('[API /api/earnings-calls] Error:', err)
    return NextResponse.json(
      {
        success: false,
        error: err instanceof Error ? err.message : 'Failed to fetch earnings calls data'
      },
      { status: 500 }
    )
  }
}
