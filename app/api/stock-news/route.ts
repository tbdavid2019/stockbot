import { NextRequest, NextResponse } from 'next/server'
import { searchWeb2MD } from '@/lib/2md'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'

export const maxDuration = 20
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const ip = getClientIp(req)
  const rate = checkRateLimit(`stock_news:${ip}`, {
    maxRequests: 30,
    intervalMs: 60_000
  })
  if (!rate.success) {
    return NextResponse.json({ error: '請求過於頻繁，請稍後再試。' }, { status: 429 })
  }

  const { searchParams } = new URL(req.url)
  const query = (searchParams.get('q') || '').trim().slice(0, 120)
  const rawLimit = Number.parseInt(searchParams.get('limit') || '5', 10)
  const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(rawLimit, 1), 10) : 5

  if (!query) {
    return NextResponse.json({ results: [] })
  }

  try {
    const results = await searchWeb2MD(query, limit)
    return NextResponse.json(
      { results },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=300'
        }
      }
    )
  } catch (err) {
    console.warn('[API /api/stock-news] Failed:', err)
    return NextResponse.json({ results: [], error: '新聞檢索暫時無法連線' }, { status: 502 })
  }
}
