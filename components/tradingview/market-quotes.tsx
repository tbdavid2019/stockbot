'use client'

import { useEffect, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { usePriceColor } from '@/lib/hooks/use-price-color'
import { AnimatedNumber } from '@/components/ui/animated-number'

export interface MarketQuote {
  symbol: string
  name: string
  market: 'TW' | 'US'
  price?: string
  change?: number
  changePercent?: number
  stale?: boolean
}

// Symbol metadata only — NO hardcoded fake prices
const INITIAL_SYMBOLS: MarketQuote[] = [
  { symbol: '2330', name: '台積電', market: 'TW' },
  { symbol: 'NVDA', name: 'NVIDIA', market: 'US' },
  { symbol: '2317', name: '鴻海', market: 'TW' },
  { symbol: 'AAPL', name: 'Apple', market: 'US' },
  { symbol: '2454', name: '聯發科', market: 'TW' },
  { symbol: 'MSFT', name: 'Microsoft', market: 'US' },
  { symbol: '2382', name: '廣達', market: 'TW' },
  { symbol: 'TSLA', name: 'Tesla', market: 'US' },
  { symbol: '2881', name: '富邦金', market: 'TW' },
  { symbol: 'GOOGL', name: 'Alphabet', market: 'US' },
  { symbol: '2603', name: '長榮', market: 'TW' },
  { symbol: 'META', name: 'Meta', market: 'US' }
]

export function MarketQuotes({
  onSelect
}: {
  onSelect?: (quote: MarketQuote) => void
}) {
  const { getChangeTextClass, getDirectionGlyph } = usePriceColor()
  const [quotes, setQuotes] = useState<MarketQuote[]>(INITIAL_SYMBOLS)
  const [isDegraded, setIsDegraded] = useState(false)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    let isMounted = true

    async function fetchQuotes() {
      try {
        const res = await fetch('/api/market-quotes')
        if (!res.ok) throw new Error(`HTTP ${res.status}`)

        const data = await res.json()
        if (!isMounted) return

        if (Array.isArray(data.quotes) && data.quotes.length > 0) {
          setQuotes(data.quotes)
        }
        setIsDegraded(Boolean(data.degraded || data.error))
      } catch (error) {
        if (isMounted) setIsDegraded(true)
        console.warn('[MarketQuotes] Failed to load live quotes from /api/market-quotes:', error)
      }
    }

    fetchQuotes()
    const refreshTimer = window.setInterval(fetchQuotes, 60 * 1000)

    return () => {
      isMounted = false
      window.clearInterval(refreshTimer)
    }
  }, [])

  if (quotes.length === 0) return null

  const handleTogglePause = () => {
    setPaused(prev => !prev)
  }

  return (
    <div className="relative flex w-full items-center overflow-hidden border-t border-border/70 bg-card/60">
      <button
        type="button"
        onClick={handleTogglePause}
        aria-pressed={paused}
        aria-label={paused ? '繼續行情跑馬燈' : '暫停行情跑馬燈'}
        title={paused ? '繼續跑馬燈' : '暫停跑馬燈'}
        className="z-10 flex size-8 shrink-0 items-center justify-center border-r border-border/70 bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        {paused ? (
          <Play className="size-3.5" aria-hidden="true" />
        ) : (
          <Pause className="size-3.5" aria-hidden="true" />
        )}
      </button>

      {isDegraded && (
        <span
          className="z-10 shrink-0 border-r border-border/70 bg-accent/70 px-2 py-1 text-xs font-medium text-accent-foreground"
          title="即時報價暫時無法連線，僅顯示標的或快取參考"
        >
          延遲
        </span>
      )}

      <div className="min-w-0 flex-1 overflow-hidden">
        <div
          style={paused ? { animationPlayState: 'paused' } : undefined}
          className={`ticker-track flex w-max shrink-0 items-center hover:[animation-play-state:paused] focus-within:[animation-play-state:paused] ${
            paused ? '[animation-play-state:paused]' : ''
          }`}
        >
          {[...quotes, ...quotes].map((quote, index) => {
            const hasChange = typeof quote.changePercent === 'number'
            const pct = quote.changePercent ?? 0

            return (
              <button
                type="button"
                key={`${quote.market}-${quote.symbol}-${index}`}
                className="flex min-h-8 shrink-0 items-center gap-1.5 border-r border-border/60 px-3 py-1.5 text-left text-xs transition-colors hover:bg-muted/60 sm:gap-2 sm:px-3.5"
                aria-hidden={index >= quotes.length}
                tabIndex={index >= quotes.length ? -1 : 0}
                onClick={e => {
                  // Release focus after click so focus-within never freezes the ticker
                  e.currentTarget.blur()
                  if (onSelect) {
                    onSelect(quote)
                  } else {
                    window.dispatchEvent(
                      new CustomEvent<MarketQuote>('stockbot-market-quote', {
                        detail: quote
                      })
                    )
                  }
                }}
                title={`${quote.name} (${quote.symbol}) 最新行情與財務情報${quote.stale ? '（資料暫時延遲）' : ''}`}
              >
                <span className="font-semibold text-foreground">{quote.name}</span>
                <span className="font-mono text-xs text-muted-foreground">
                  ({quote.symbol})
                </span>
                <span className="font-mono font-bold tabular-nums text-foreground">
                  {quote.price ? (
                    <AnimatedNumber
                      value={Number(quote.price)}
                      prefix={quote.market === 'TW' ? 'NT$' : '$'}
                      format={{
                        minimumFractionDigits: quote.market === 'TW' ? 0 : 2,
                        maximumFractionDigits: 2
                      }}
                    />
                  ) : (
                    '—'
                  )}
                </span>
                {hasChange && (
                  <span className={`font-mono text-xs font-semibold tabular-nums ${getChangeTextClass(pct)}`}>
                    {getDirectionGlyph(pct)}{' '}
                    <AnimatedNumber
                      value={pct}
                      suffix="%"
                      format={{
                        signDisplay: 'exceptZero',
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                      }}
                    />
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
