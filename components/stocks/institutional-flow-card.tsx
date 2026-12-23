'use client'

import type { InstitutionalFlowResult } from '@/lib/quant/institutional'
import { usePriceColor } from '@/lib/hooks/use-price-color'
import { Sparkles, Building2, Landmark, Briefcase } from 'lucide-react'
import { AnimatedNumber } from '@/components/ui/animated-number'

interface Props {
  symbol: string
  data: InstitutionalFlowResult
}

const formatLots = (val?: number) => {
  if (val === undefined || Number.isNaN(val)) return '—'
  const sign = val > 0 ? '+' : ''
  return `${sign}${val.toLocaleString()} 張`
}

export function InstitutionalFlowCard({ data }: Props) {
  const { getChangeTextClass, getChangeBadgeClass, getDirectionGlyph } = usePriceColor()

  const volumeClass = (val?: number) => {
    if (!val || val === 0) return 'text-muted-foreground'
    return `${getChangeTextClass(val)} font-semibold tabular-nums`
  }

  const streakBadge = (type: 'buy' | 'sell' | 'neutral') =>
    type === 'buy'
      ? getChangeBadgeClass(1)
      : type === 'sell'
        ? getChangeBadgeClass(-1)
        : 'bg-muted text-muted-foreground border-border'

  const badgeColor =
    data.signals.sentiment === 'bullish'
      ? getChangeBadgeClass(1)
      : data.signals.sentiment === 'bearish'
        ? getChangeBadgeClass(-1)
        : 'bg-accent text-accent-foreground border-border'

  const hasHistory = data.history.length > 0

  return (
    <section className="w-full rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
      <header className="mb-5 flex flex-wrap items-start justify-between gap-3 border-b border-border/70 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground border border-border">
              {data.market === 'TPEX' ? 'TPEX 櫃買官方資料' : 'TWSE 證交所官方資料'}
            </span>
            <span className="text-xs sm:text-sm text-muted-foreground">
              基準交易日：{data.latestDate}
            </span>
          </div>
          <h3 className="mt-1.5 text-xl sm:text-2xl font-bold tracking-tight text-foreground">
            {data.companyName} ({data.symbol}) 三大法人籌碼
          </h3>
        </div>
        <div className="text-right">
          <span className={`inline-block rounded-lg border px-3 py-1 text-xs sm:text-sm font-bold ${badgeColor}`}>
            {data.signals.tag}
          </span>
          {hasHistory && (
            <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground">
              今日合計：
              <span className={`text-sm sm:text-base ml-1 font-mono ${volumeClass(data.today.totalNet)}`}>
                {getDirectionGlyph(data.today.totalNet)}{' '}
                <AnimatedNumber value={data.today.totalNet} suffix=" 張" format={{ signDisplay: 'exceptZero', maximumFractionDigits: 0 }} />
              </span>
            </p>
          )}
        </div>
      </header>

      {hasHistory ? (
        <div className="grid gap-3.5 sm:grid-cols-3">
          {/* Foreign */}
          <div className="rounded-xl border border-border/70 bg-background/60 p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-muted-foreground">
                <Building2 className="size-3.5" aria-hidden="true" />
                <span>外資及陸資</span>
              </p>
              {data.streaks.foreign.days > 0 && (
                <span className={`rounded border px-2 py-0.5 text-xs font-bold ${streakBadge(data.streaks.foreign.type)}`}>
                  連{data.streaks.foreign.type === 'buy' ? '買' : '賣'} {data.streaks.foreign.days} 日
                </span>
              )}
            </div>
            <p className={`my-2 font-mono text-2xl sm:text-3xl font-extrabold tracking-tight ${volumeClass(data.today.foreignNet)}`}>
              {getDirectionGlyph(data.today.foreignNet)}{' '}
              <AnimatedNumber value={data.today.foreignNet} suffix=" 張" format={{ signDisplay: 'exceptZero', maximumFractionDigits: 0 }} />
            </p>
            <div className="mt-2.5 flex justify-between text-xs sm:text-sm text-muted-foreground">
              <span>5 日累計:</span>
              <span className={`font-mono ${volumeClass(data.fiveDayCumulative.foreignNet)}`}>
                {formatLots(data.fiveDayCumulative.foreignNet)}
              </span>
            </div>
            {data.ownership?.foreignPercent !== undefined && (
              <div className="mt-1.5 flex justify-between text-xs sm:text-sm text-muted-foreground">
                <span>外資持股比率:</span>
                <span className="font-semibold text-foreground tabular-nums">
                  {data.ownership.foreignPercent.toFixed(2)}%
                </span>
              </div>
            )}
          </div>

          {/* Investment Trust */}
          <div className="rounded-xl border border-border/70 bg-background/60 p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-muted-foreground">
                <Landmark className="size-3.5" aria-hidden="true" />
                <span>國內投信</span>
              </p>
              {data.streaks.trust.days > 0 && (
                <span className={`rounded border px-2 py-0.5 text-xs font-bold ${streakBadge(data.streaks.trust.type)}`}>
                  連{data.streaks.trust.type === 'buy' ? '買' : '賣'} {data.streaks.trust.days} 日
                </span>
              )}
            </div>
            <p className={`my-2 font-mono text-2xl sm:text-3xl font-extrabold tracking-tight ${volumeClass(data.today.trustNet)}`}>
              {getDirectionGlyph(data.today.trustNet)}{' '}
              <AnimatedNumber value={data.today.trustNet} suffix=" 張" format={{ signDisplay: 'exceptZero', maximumFractionDigits: 0 }} />
            </p>
            <div className="mt-2.5 flex justify-between text-xs sm:text-sm text-muted-foreground">
              <span>5 日累計:</span>
              <span className={`font-mono ${volumeClass(data.fiveDayCumulative.trustNet)}`}>
                {formatLots(data.fiveDayCumulative.trustNet)}
              </span>
            </div>
            <div className="mt-1.5 flex justify-between text-xs sm:text-sm text-muted-foreground">
              <span>作帳/認養偏向:</span>
              <span className="font-semibold text-foreground">
                {data.fiveDayCumulative.trustNet > 0
                  ? '偏多鎖碼'
                  : data.fiveDayCumulative.trustNet < 0
                    ? '調節結帳'
                    : '持平'}
              </span>
            </div>
          </div>

          {/* Dealers */}
          <div className="rounded-xl border border-border/70 bg-background/60 p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-muted-foreground">
                <Briefcase className="size-3.5" aria-hidden="true" />
                <span>自營商</span>
              </p>
              <span className="text-xs text-muted-foreground">自行 + 避險</span>
            </div>
            <p className={`my-2 font-mono text-2xl sm:text-3xl font-extrabold tracking-tight ${volumeClass(data.today.dealerNet)}`}>
              {getDirectionGlyph(data.today.dealerNet)}{' '}
              <AnimatedNumber value={data.today.dealerNet} suffix=" 張" format={{ signDisplay: 'exceptZero', maximumFractionDigits: 0 }} />
            </p>
            <div className="mt-2.5 flex justify-between text-xs sm:text-sm text-muted-foreground">
              <span>5 日累計:</span>
              <span className={`font-mono ${volumeClass(data.fiveDayCumulative.dealerNet)}`}>
                {formatLots(data.fiveDayCumulative.dealerNet)}
              </span>
            </div>
            {data.history[0]?.dealerProprietary !== undefined && (
              <div className="mt-1.5 flex justify-between text-xs sm:text-sm text-muted-foreground">
                <span>自行買賣 / 避險:</span>
                <span className="font-mono text-foreground tabular-nums">
                  {data.history[0].dealerProprietary} / {data.history[0].dealerHedge} 張
                </span>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-muted/40 p-5 text-center text-sm text-muted-foreground">
          {data.signals.description}
        </div>
      )}

      {/* Signal Briefing */}
      {hasHistory && (
        <div className="mt-4 rounded-xl border border-border bg-accent/35 p-3.5 sm:p-4 text-xs sm:text-sm leading-relaxed text-foreground">
          <span className="font-bold inline-flex items-center gap-1.5 mr-1">
            <Sparkles className="size-4 text-primary inline shrink-0" aria-hidden="true" />
            <span>籌碼解讀：</span>
          </span>
          {data.signals.description}
        </div>
      )}

      {/* Historical Breakdown Table */}
      {data.history.length > 1 && (
        <div className="mt-5 overflow-x-auto">
          <p className="mb-2.5 text-xs sm:text-sm font-bold text-foreground">
            近 {Math.min(5, data.history.length)} 個交易日三大法人買賣超明細 (張)
          </p>
          <table className="w-full min-w-[500px] border-collapse text-right text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="pb-2 text-left font-semibold">交易日期</th>
                <th className="pb-2 font-semibold">外資買賣超</th>
                <th className="pb-2 font-semibold">投信買賣超</th>
                <th className="pb-2 font-semibold">自營商買賣超</th>
                <th className="pb-2 font-semibold">三大法人合計</th>
              </tr>
            </thead>
            <tbody>
              {data.history.slice(0, 5).map((row, idx) => (
                <tr
                  key={row.date}
                  className={`border-b border-border/50 font-mono ${
                    idx === 0 ? 'bg-muted/40 font-semibold' : ''
                  }`}
                >
                  <td className="py-2.5 sm:py-3 text-left font-sans text-muted-foreground">
                    {row.date} {idx === 0 ? '(最新)' : ''}
                  </td>
                  <td className={`py-2.5 sm:py-3 ${volumeClass(row.foreignNet)}`}>
                    {formatLots(row.foreignNet)}
                  </td>
                  <td className={`py-2.5 sm:py-3 ${volumeClass(row.trustNet)}`}>
                    {formatLots(row.trustNet)}
                  </td>
                  <td className={`py-2.5 sm:py-3 ${volumeClass(row.dealerNet)}`}>
                    {formatLots(row.dealerNet)}
                  </td>
                  <td className={`py-2.5 sm:py-3 font-bold ${volumeClass(row.totalNet)}`}>
                    {formatLots(row.totalNet)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
