'use client'

import React, { useEffect, useState } from 'react'
import { formatStockSymbol } from '@/lib/utils'
import { BarChart3, TrendingUp, AlertCircle } from 'lucide-react'

interface FinancialMetrics {
  pe?: number | string
  pb?: number | string
  ps?: number | string
  roe?: string
  netMargin?: string
  opMargin?: string
  currentRatio?: string
  deRatio?: string
  revenueGrowth?: string
  earningsGrowth?: string
  dcfValue?: string
  dcfGap?: string
  price?: number | string
  healthSignal?: 'bullish' | 'bearish' | 'neutral'
  profitSignal?: 'bullish' | 'bearish' | 'neutral'
  growthSignal?: 'bullish' | 'bearish' | 'neutral'
  valuationSignal?: 'bullish' | 'bearish' | 'neutral'
}

interface NativeFinancialsCardProps {
  symbol: string
}

function normalizeTickerForBackend(sym: string): string {
  if (!sym) return ''
  let cleaned = sym.trim().toUpperCase()
  cleaned = cleaned.replace(/^(TWSE:|TPEX:|TPE:|ROCO:)/i, '')
  cleaned = cleaned.replace(/^(NASDAQ:|NYSE:|AMEX:|BATS:|ARCA:|INDEX:)/i, '')

  if (/^(HKEX|HKG|HK|HKE):/i.test(cleaned)) {
    const code =
      cleaned.replace(/^(HKEX|HKG|HK|HKE):/i, '').replace(/^0+/, '') || '700'
    return `${code.padStart(4, '0')}.HK`
  }
  const hkMatch = cleaned.match(/^0*(\d{1,5})\.HK$/i)
  if (hkMatch) {
    return `${hkMatch[1].padStart(4, '0')}.HK`
  }
  if (/^\d{4}$/.test(cleaned)) {
    return `${cleaned}.TW`
  }
  return cleaned
}

export function NativeFinancialsCard({ symbol }: NativeFinancialsCardProps) {
  const [loading, setLoading] = useState(true)
  const [metrics, setMetrics] = useState<FinancialMetrics | null>(null)
  const [error, setError] = useState<string | null>(null)

  const formattedSymbol = formatStockSymbol(symbol)
  const backendTicker = normalizeTickerForBackend(symbol)

  useEffect(() => {
    let isMounted = true

    async function loadFinancials() {
      setLoading(true)
      setError(null)
      try {
        const res = await fetch('/api/stock-analysis', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tickers: backendTicker,
            selectedAnalysts: ['fundamentals_analyst', 'valuation_analyst'],
            enableRoundTable: false,
            async: false
          })
        })

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`)
        }

        const data = await res.json()
        if (!isMounted) return

        const fundamentals =
          data.analyst_signals?.fundamentals_agent?.[backendTicker] ||
          data.analyst_signals?.fundamentals_agent?.[
            backendTicker.toLowerCase()
          ] ||
          (data.analyst_signals?.fundamentals_agent
            ? Object.values(data.analyst_signals.fundamentals_agent)[0]
            : null)

        const valuation =
          data.analyst_signals?.valuation_agent?.[backendTicker] ||
          data.analyst_signals?.valuation_agent?.[
            backendTicker.toLowerCase()
          ] ||
          (data.analyst_signals?.valuation_agent
            ? Object.values(data.analyst_signals.valuation_agent)[0]
            : null)

        const risk =
          data.analyst_signals?.risk_management_agent?.[backendTicker] ||
          data.analyst_signals?.risk_management_agent?.[
            backendTicker.toLowerCase()
          ] ||
          (data.analyst_signals?.risk_management_agent
            ? Object.values(data.analyst_signals.risk_management_agent)[0]
            : null)

        const extracted: FinancialMetrics = {}

        if (risk?.current_price) {
          extracted.price = risk.current_price
        }

        if (fundamentals?.reasoning) {
          const r = fundamentals.reasoning
          if (r.price_ratios_signal) {
            extracted.valuationSignal = r.price_ratios_signal.signal
            const details = r.price_ratios_signal.details || ''
            const peMatch = details.match(/P\/E:\s*([0-9.]+)/i)
            const pbMatch = details.match(/P\/B:\s*([0-9.]+)/i)
            const psMatch = details.match(/P\/S:\s*([0-9.]+)/i)
            if (peMatch) extracted.pe = peMatch[1]
            if (pbMatch) extracted.pb = pbMatch[1]
            if (psMatch) extracted.ps = psMatch[1]
          }
          if (r.profitability_signal) {
            extracted.profitSignal = r.profitability_signal.signal
            const details = r.profitability_signal.details || ''
            const roeMatch = details.match(/ROE:\s*([0-9.-]+%)/i)
            const netMatch = details.match(/Net Margin:\s*([0-9.-]+%)/i)
            const opMatch = details.match(/Op Margin:\s*([0-9.-]+%)/i)
            if (roeMatch) extracted.roe = roeMatch[1]
            if (netMatch) extracted.netMargin = netMatch[1]
            if (opMatch) extracted.opMargin = opMatch[1]
          }
          if (r.financial_health_signal) {
            extracted.healthSignal = r.financial_health_signal.signal
            const details = r.financial_health_signal.details || ''
            const crMatch = details.match(/Current Ratio:\s*([0-9.-]+)/i)
            const deMatch = details.match(/D\/E:\s*([0-9.-]+)/i)
            if (crMatch) extracted.currentRatio = crMatch[1]
            if (deMatch) extracted.deRatio = deMatch[1]
          }
          if (r.growth_signal) {
            extracted.growthSignal = r.growth_signal.signal
            const details = r.growth_signal.details || ''
            const revMatch = details.match(/Revenue Growth:\s*([0-9.-]+%)/i)
            const earnMatch = details.match(/Earnings Growth:\s*([0-9.-]+%)/i)
            if (revMatch) extracted.revenueGrowth = revMatch[1]
            if (earnMatch) extracted.earningsGrowth = earnMatch[1]
          }
        }

        if (valuation?.reasoning?.dcf_analysis) {
          const dcf = valuation.reasoning.dcf_analysis
          if (dcf.details) {
            const valMatch = dcf.details.match(
              /Intrinsic Value:\s*([$0-9,.]+)/i
            )
            const gapMatch = dcf.details.match(/Gap:\s*([0-9.-]+%)/i)
            if (valMatch) extracted.dcfValue = valMatch[1]
            if (gapMatch) extracted.dcfGap = gapMatch[1]
          }
        }

        setMetrics(extracted)
        setLoading(false)
      } catch (err: any) {
        if (!isMounted) return
        setError(err?.message || '無法載入財務數據')
        setLoading(false)
      }
    }

    loadFinancials()
    return () => {
      isMounted = false
    }
  }, [backendTicker])

  const getSignalBadge = (sig?: string) => {
    if (sig === 'bullish') {
      return (
        <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300">
          🟢 優於同業
        </span>
      )
    }
    if (sig === 'bearish') {
      return (
        <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300">
          🔴 具挑戰
        </span>
      )
    }
    return (
      <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
        ⚪ 資料不足
      </span>
    )
  }

  return (
    <div className="w-full min-w-0 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-gradient-to-b from-white to-slate-50/50 dark:from-zinc-950 dark:to-zinc-900/50 p-3.5 sm:p-6 shadow-sm">
      {/* 標題欄 */}
      <div className="flex flex-wrap items-center justify-between border-b border-slate-100 dark:border-slate-800/80 pb-3 mb-3.5 gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex size-8 sm:size-9 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 font-bold text-base shrink-0">
            <BarChart3 className="size-4 sm:size-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base sm:text-2xl tracking-tight break-words">
                {formattedSymbol || symbol} 核心財務報表與指標分析
              </h3>
              <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 font-semibold shrink-0">
                最新財報
              </span>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
              涵蓋估值倍數、獲利能力 (ROE/淨利率)、財務體質與成長趨勢
            </p>
          </div>
        </div>

        {metrics?.price && (
          <div className="text-right hidden sm:block">
            <span className="text-xs text-muted-foreground block">
              參考市價
            </span>
            <span className="font-mono font-bold text-foreground text-lg tabular-nums">
              {/\.(TW|TWO)$/i.test(formattedSymbol || '') || /^\d{4}$/.test(symbol.trim()) ? 'NT$' : '$'}
              {Number(metrics.price).toFixed(2)}
            </span>
          </div>
        )}
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-10 space-y-2.5">
          <div className="size-6 animate-spin rounded-full border-2 border-blue-500 border-t-transparent"></div>
          <span className="text-xs sm:text-sm text-muted-foreground">
            正在檢索財報與財務指標...
          </span>
        </div>
      ) : error ? (
        <div className="flex items-center gap-2 p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs sm:text-sm text-amber-800 dark:text-amber-300">
          <AlertCircle className="size-4 shrink-0" />
          <span>暫時無法獲取結構化財報指標，下方已為您整合即時市場情報。</span>
        </div>
      ) : (
        <div className="space-y-4">
          {/* 4 大維度指標矩陣 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* 1. 估值指標 */}
            <div className="rounded-xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-zinc-900/60 p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <TrendingUp className="size-4 text-emerald-500 shrink-0" />
                  <span>估值倍數 (Valuation)</span>
                </span>
                {getSignalBadge(metrics?.valuationSignal)}
              </div>
              <div className="space-y-2 text-xs sm:text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">本益比 (P/E):</span>
                  <span className="font-mono font-semibold">
                    {metrics?.pe ?? '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    股價淨值比 (P/B):
                  </span>
                  <span className="font-mono font-semibold">
                    {metrics?.pb ?? '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    股價營收比 (P/S):
                  </span>
                  <span className="font-mono font-semibold">
                    {metrics?.ps ?? '—'}
                  </span>
                </div>
              </div>
            </div>

            {/* 2. 獲利能力 */}
            <div className="rounded-xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-zinc-900/60 p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
                  💰 獲利能力 (Profitability)
                </span>
                {getSignalBadge(metrics?.profitSignal)}
              </div>
              <div className="space-y-2 text-xs sm:text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    股東權益報酬率 (ROE):
                  </span>
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    {metrics?.roe ?? '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    稅後淨利率 (Net Margin):
                  </span>
                  <span className="font-mono font-semibold">
                    {metrics?.netMargin ?? '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    營業利益率 (Op Margin):
                  </span>
                  <span className="font-mono font-semibold">
                    {metrics?.opMargin ?? '—'}
                  </span>
                </div>
              </div>
            </div>

            {/* 3. 財務體質 */}
            <div className="rounded-xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-zinc-900/60 p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
                  🛡️ 財務體質 (Health)
                </span>
                {getSignalBadge(metrics?.healthSignal)}
              </div>
              <div className="space-y-2 text-xs sm:text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    流動比率 (Current Ratio):
                  </span>
                  <span className="font-mono font-semibold">
                    {metrics?.currentRatio ?? '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    負債權益比 (D/E):
                  </span>
                  <span className="font-mono font-semibold">
                    {metrics?.deRatio ?? '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">資本結構安全度:</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    {metrics?.healthSignal === 'bullish'
                      ? '相對穩健'
                      : metrics?.healthSignal === 'bearish'
                        ? '需留意風險'
                        : '待確認'}
                  </span>
                </div>
              </div>
            </div>

            {/* 4. 成長動能 */}
            <div className="rounded-xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-zinc-900/60 p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
                  🚀 成長動能 (Growth)
                </span>
                {getSignalBadge(metrics?.growthSignal)}
              </div>
              <div className="space-y-2 text-xs sm:text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    營收年增率 (YoY):
                  </span>
                  <span className="font-mono font-semibold">
                    {metrics?.revenueGrowth ?? '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    獲利年增率 (YoY):
                  </span>
                  <span className="font-mono font-semibold">
                    {metrics?.earningsGrowth ?? '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">產業成長週期:</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    {metrics?.growthSignal === 'bullish'
                      ? '成長偏強'
                      : metrics?.growthSignal === 'bearish'
                        ? '成長承壓'
                        : '待確認'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* DCF 估值模型摘要 */}
          {metrics?.dcfValue && (
            <div className="rounded-xl border border-blue-200/60 dark:border-blue-900/40 bg-blue-50/50 dark:bg-blue-950/20 p-3.5 text-xs sm:text-sm flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-blue-900 dark:text-blue-200">
                  🏛️ DCF 現金流折現內在價值估計：
                </span>
                <span className="font-mono font-bold text-blue-700 dark:text-blue-300 text-sm sm:text-base">
                  {metrics.dcfValue}
                </span>
              </div>
              {metrics.dcfGap && (
                <div className="flex items-center gap-1">
                  <span className="text-muted-foreground">市價折溢價差：</span>
                  <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                    {metrics.dcfGap}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default NativeFinancialsCard
