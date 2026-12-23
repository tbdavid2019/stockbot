import 'server-only'

import { fetchQuantMarketSnapshot } from '@/lib/quant/market-data'
import { fetchGlobalMacroDashboard } from '@/lib/quant/investing-macro'
import { fetchPredictionRanking } from '@/lib/stockdata/adapters'

function latestFactNumber(
  facts: Array<{ key: string; frequency: string; date: string; value: number }> | undefined,
  key: string
): number | undefined {
  if (!facts?.length) return undefined
  return (
    facts
      .filter(f => f.key === key && f.frequency === 'annual')
      .sort((a, b) => a.date.localeCompare(b.date))
      .at(-1)?.value ??
    facts
      .filter(f => f.key === key && f.frequency === 'quarterly')
      .sort((a, b) => a.date.localeCompare(b.date))
      .at(-1)?.value
  )
}

function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return Promise.race([
    promise.catch(() => fallback),
    new Promise<T>(resolve => setTimeout(() => resolve(fallback), ms))
  ])
}

/**
 * Fetch lightweight cached live quote, technical moving averages (MA20/MA60),
 * and core fundamentals for chart / price / financials / AI analysis cards
 * so the caption LLM sees real market data instead of guessing blind.
 */
export async function fetchStockCardContext(
  symbol: string,
  comparisonSymbols: string[] = []
): Promise<string | undefined> {
  const targets = Array.from(
    new Set([symbol, ...comparisonSymbols].map(s => s.trim()).filter(Boolean))
  ).slice(0, 3)

  if (targets.length === 0) return undefined

  const snapshots = await Promise.all(
    targets.map(sym =>
      withTimeout(fetchQuantMarketSnapshot(sym), 3500, null)
    )
  )

  const summaries = snapshots
    .map((snap, idx) => {
      if (!snap) return null
      const closes = snap.prices
        .map(p => p.close)
        .filter((n): n is number => typeof n === 'number' && Number.isFinite(n))
      const price = snap.price ?? closes.at(-1)
      const prev = snap.previousClose ?? (closes.length >= 2 ? closes.at(-2) : undefined)
      const changePct =
        price !== undefined && prev && prev > 0
          ? Number((((price - prev) / prev) * 100).toFixed(2))
          : undefined
      const ma20 =
        closes.length >= 20
          ? Number(
              (
                closes.slice(-20).reduce((acc, v) => acc + v, 0) / 20
              ).toFixed(2)
            )
          : undefined
      const ma60 =
        closes.length >= 60
          ? Number(
              (
                closes.slice(-60).reduce((acc, v) => acc + v, 0) / 60
              ).toFixed(2)
            )
          : undefined
      const high52w = closes.length > 0 ? Math.max(...closes) : undefined
      const low52w = closes.length > 0 ? Math.min(...closes) : undefined
      const volumes = snap.prices
        .map(p => p.volume)
        .filter((n): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0)
      const lastVol = volumes.at(-1)
      const avgVol20 =
        volumes.length >= 20
          ? volumes.slice(-20).reduce((a, b) => a + b, 0) / 20
          : undefined
      const volRatio =
        lastVol && avgVol20 && avgVol20 > 0
          ? Number((lastVol / avgVol20).toFixed(2))
          : undefined

      const facts = snap.fundamentals?.facts
      const netIncome = latestFactNumber(facts, 'NetIncome')
      const pe =
        price && snap.eps && snap.eps > 0
          ? Number((price / snap.eps).toFixed(2))
          : undefined

      const entry: Record<string, unknown> = {
        symbol: targets[idx],
        yahooSymbol: snap.yahooSymbol,
        asOfDate: snap.prices.at(-1)?.date,
        price,
        previousClose: prev,
        changePct: changePct !== undefined ? `${changePct >= 0 ? '+' : ''}${changePct}%` : undefined,
        ma20,
        ma60,
        range1yLow: low52w !== undefined ? Number(low52w.toFixed(2)) : undefined,
        range1yHigh: high52w !== undefined ? Number(high52w.toFixed(2)) : undefined,
        volumeVs20dAvg: volRatio ? `${volRatio}x` : undefined,
        pe,
        beta: snap.beta !== undefined ? Number(snap.beta.toFixed(2)) : undefined,
        revenue: snap.revenue,
        revenueGrowthPct:
          snap.revenueGrowth !== undefined
            ? `${(snap.revenueGrowth * 100).toFixed(1)}%`
            : undefined,
        ebitda: snap.ebitda,
        netIncome,
        eps: snap.eps !== undefined ? Number(snap.eps.toFixed(2)) : undefined,
        freeCashFlow: snap.freeCashFlow
      }

      const cleaned = Object.fromEntries(
        Object.entries(entry).filter(([, v]) => v !== undefined && v !== null)
      )
      return Object.keys(cleaned).length > 2 ? cleaned : null
    })
    .filter(Boolean)

  if (summaries.length === 0) return undefined
  return JSON.stringify(summaries.length === 1 ? summaries[0] : { compared: summaries })
}

/**
 * Provide verified live macro/index/market context for TradingView client widgets
 * (MarketOverview, MarketHeatmap, ETFHeatmap, TrendingStocks, StockScreener)
 * so the LLM never fabricates unseen widget rows.
 */
export async function fetchWidgetMacroContext(
  kind: 'overview' | 'heatmap' | 'etf' | 'trending' | 'screener'
): Promise<string> {
  const [macro, topPicks] = await Promise.all([
    withTimeout(fetchGlobalMacroDashboard(), 3000, null),
    kind === 'trending' || kind === 'screener'
      ? withTimeout(fetchPredictionRanking('latest', { limit: 6 }), 2500, null)
      : Promise.resolve(null)
  ])

  const payload: Record<string, unknown> = {
    widgetType: kind,
    uiNote:
      '上方為 TradingView 互動元件（伺服器無法直接讀取 iframe 畫面像素）。僅根據以下實際回傳的市場與指數數據解說，嚴禁捏造未列出的榜單個股與價格。'
  }

  if (macro) {
    payload.asOfDate = macro.asOfDate
    payload.sentiment = macro.sentimentSummary
    if (macro.indicesFutures?.length) {
      payload.indicesFutures = macro.indicesFutures.slice(0, 6).map(f => ({
        name: f.name,
        last: f.last,
        change: f.changePercent || f.change
      }))
    }
    if (macro.bondYields?.length) {
      payload.bondYields = macro.bondYields.slice(0, 4).map(b => ({
        name: b.name,
        last: b.last,
        change: b.changePercent || b.change
      }))
    }
    if (macro.commodities?.length) {
      payload.commodities = macro.commodities.slice(0, 4).map(c => ({
        name: c.name,
        last: c.last,
        change: c.changePercent || c.change
      }))
    }
    if (macro.economicEvents?.length) {
      payload.topEconomicEvents = macro.economicEvents.slice(0, 3).map(e => ({
        time: e.time,
        country: e.country,
        event: e.event,
        actual: e.actual,
        forecast: e.forecast,
        previous: e.previous
      }))
    }
  }

  const pickRows = Array.isArray((topPicks as any)?.data)
    ? ((topPicks as any).data as any[]).slice(0, 5).map(item => ({
        ticker: item.ticker || item.symbol,
        name: item.name,
        price: item.current_price ?? item.price,
        potentialPct: item.potential ?? item.expected_return_pct
      }))
    : []
  if (pickRows.length > 0) {
    payload.stockdataSampleLeaders = pickRows
  }

  return JSON.stringify(payload)
}
