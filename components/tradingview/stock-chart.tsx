'use client'

import React, { useEffect, useRef, memo } from 'react'
import { useTheme } from 'next-themes'
import { formatStockSymbol } from '@/lib/utils'

type ComparisonSymbolObject = {
  symbol: string
  position: 'SameScale'
}

export function StockChart({
  symbol,
  comparisonSymbols = []
}: {
  symbol: string
  comparisonSymbols?: ComparisonSymbolObject[]
}) {
  const container = useRef<HTMLDivElement>(null)
  const { resolvedTheme } = useTheme()
  const isDark = resolvedTheme === 'dark'

  useEffect(() => {
    const el = container.current
    if (!el) return

    const formattedSymbol = formatStockSymbol(symbol)
    const validComparisons = Array.isArray(comparisonSymbols)
      ? comparisonSymbols
      : []
    const formattedComparisonSymbols = validComparisons.map(s => ({
      ...s,
      symbol: formatStockSymbol(s.symbol)
    }))

    // Clear prior TradingView iframe/script cleanly on theme or symbol change
    const widgetHost = el.querySelector('.tradingview-widget-container__widget')
    if (widgetHost) {
      widgetHost.innerHTML = ''
    }

    const script = document.createElement('script')
    script.src =
      'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js'
    script.type = 'text/javascript'
    script.async = true
    script.innerHTML = JSON.stringify({
      autosize: true,
      symbol: formattedSymbol,
      interval: 'D',
      timezone: 'Asia/Taipei',
      theme: isDark ? 'dark' : 'light',
      style: validComparisons.length === 0 ? '1' : '2',
      hide_volume: validComparisons.length === 0 ? false : true,
      locale: 'zh_TW',
      backgroundColor: isDark ? 'rgba(18, 29, 43, 1)' : 'rgba(255, 253, 247, 1)',
      gridColor: isDark ? 'rgba(42, 61, 82, 0.5)' : 'rgba(235, 224, 198, 0.7)',
      withdateranges: true,
      hide_side_toolbar: validComparisons.length > 0 ? true : false,
      allow_symbol_change: true,
      compareSymbols: formattedComparisonSymbols,
      calendar: false,
      hide_top_toolbar: true,
      support_host: 'https://www.tradingview.com'
    })

    el.appendChild(script)

    return () => {
      if (script.parentNode) {
        script.parentNode.removeChild(script)
      }
      if (widgetHost) {
        widgetHost.innerHTML = ''
      }
    }
  }, [symbol, comparisonSymbols, isDark])

  return (
    <div className="h-[360px] sm:h-[440px] md:h-[500px] w-full min-w-0 rounded-2xl overflow-hidden border border-border/80 bg-card shadow-xs">
      <div
        className="tradingview-widget-container"
        ref={container}
        style={{ height: '100%', width: '100%' }}
      >
        <div
          className="tradingview-widget-container__widget"
          style={{ height: 'calc(100% - 32px)', width: '100%' }}
        />
        <div className="tradingview-widget-copyright">
          <a
            href="https://www.tradingview.com/"
            rel="noopener nofollow"
            target="_blank"
          >
            <span>Track all markets on TradingView</span>
          </a>
        </div>
      </div>
    </div>
  )
}

export default memo(StockChart)
