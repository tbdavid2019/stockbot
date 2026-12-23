'use client'

import React from 'react'
import { KeyRound, TrendingUp, Maximize2, Minimize2, Activity } from 'lucide-react'

import { cn } from '@/lib/utils'
import { ExternalLink } from '@/components/external-link'
import { useUserApiKey } from '@/lib/hooks/use-user-api-key'
import { useLocalStorage } from '@/lib/hooks/use-local-storage'
import { usePriceColor } from '@/lib/hooks/use-price-color'
import { ThemeToggle } from '@/components/theme-toggle'
import { TICKER_TOGGLE_EVENT } from '@/lib/chat-history'

export function FooterText({ className, ...props }: React.ComponentProps<'div'>) {
  const [lang, setLang] = useLocalStorage<'zh' | 'en'>('stockbot_lang', 'zh')
  const [layoutMode, setLayoutMode] = useLocalStorage<'narrow' | 'wide'>(
    'stockbot_layout_mode',
    'wide'
  )
  const [showTicker, setShowTicker] = useLocalStorage<boolean>(
    'stockbot_show_ticker',
    true
  )
  const { mode: priceColorMode, toggleMode: togglePriceColor } = usePriceColor()
  const { openDialog, hasCustomKey, config } = useUserApiKey()

  const isRedUp = priceColorMode === 'red-up'

  const handleToggleTicker = () => {
    const next = !showTicker
    setShowTicker(next)
    try {
      localStorage.setItem('stockbot_show_ticker', String(next))
    } catch {}
    window.dispatchEvent(
      new CustomEvent(TICKER_TOGGLE_EVENT, { detail: { show: next } })
    )
  }

  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5 px-2 text-center text-xs leading-normal text-muted-foreground',
        className
      )}
      {...props}
    >
      {/* Credits & Disclaimer */}
      <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
        <span className="inline-flex items-center gap-1">
          <span>{lang === 'zh' ? '技術提供' : 'Powered by'}</span>
          <ExternalLink href="https://david888.com">david888.com</ExternalLink>
        </span>
        <span className="text-muted-foreground/40">·</span>
        <span className="text-[#A9471D] dark:text-[#FFB010] font-medium">
          {lang === 'en' ? 'For reference only · ' : '僅供參考 · '}
          <a
            href="https://t.me/oli_billion_bot"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-foreground font-semibold"
          >
            oli-™股靈精怪
          </a>
        </span>
      </div>

      <span className="text-muted-foreground/40 hidden sm:inline">|</span>

      {/* Secondary Utility Controls relocated from Header */}
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {/* Show/Hide Market Ticker Bars */}
        <button
          type="button"
          onClick={handleToggleTicker}
          aria-pressed={showTicker}
          className="inline-flex h-7 items-center gap-1 rounded-full border border-border/80 bg-background/90 px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted shadow-2xs"
          title={
            showTicker
              ? lang === 'zh'
                ? '隱藏上方兩排行情跑馬燈'
                : 'Hide market ticker bars'
              : lang === 'zh'
                ? '顯示即時行情跑馬燈'
                : 'Show market ticker bars'
          }
        >
          <Activity className="size-3 shrink-0 text-[#A9471D] dark:text-[#FFB010]" aria-hidden="true" />
          <span>
            {showTicker
              ? lang === 'zh'
                ? '隱藏跑馬燈'
                : 'Hide Ticker'
              : lang === 'zh'
                ? '顯示跑馬燈'
                : 'Show Ticker'}
          </span>
        </button>
        {/* BYOK API Key */}
        <button
          type="button"
          onClick={() => openDialog()}
          className={cn(
            'inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition-all cursor-pointer shadow-2xs',
            hasCustomKey
              ? 'border border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20'
              : 'border border-border/80 bg-background/90 text-muted-foreground hover:bg-muted hover:text-foreground hover:border-[#17324D] dark:hover:border-[#FFB010]'
          )}
          title={
            lang === 'zh'
              ? '自備 API Key 暢享無限制分析 · 伺服器零留存保證 (BYOK)'
              : 'Bring Your Own Key (BYOK) · Zero server retention'
          }
        >
          <KeyRound className="size-3.5 text-[#A9471D] dark:text-[#FFB010]" />
          {hasCustomKey ? (
            <span className="flex items-center gap-1 font-semibold">
              <span className="relative flex size-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500"></span>
              </span>
              <span>
                {lang === 'zh' ? '自備金鑰' : 'BYOK'} ({config?.provider?.toUpperCase()})
              </span>
            </span>
          ) : (
            <span>{lang === 'zh' ? '自備金鑰 (BYOK)' : 'BYOK'}</span>
          )}
        </button>

        {/* Price Color Convention Toggle */}
        <button
          type="button"
          onClick={togglePriceColor}
          aria-pressed={isRedUp}
          aria-label={
            lang === 'zh'
              ? `漲跌顏色切換，目前為${isRedUp ? '紅漲綠跌' : '綠漲紅跌'}`
              : `Toggle gain color, currently ${isRedUp ? 'Red Up' : 'Green Up'}`
          }
          title={
            lang === 'zh'
              ? `目前：${isRedUp ? '紅漲綠跌（台股慣例）' : '綠漲紅跌（美股慣例）'} · 點擊切換`
              : `Current: ${isRedUp ? 'Red Up (TW)' : 'Green Up (US)'} · Click to toggle`
          }
          className="inline-flex h-7 items-center gap-1 rounded-full border border-border/80 bg-background/90 px-2 text-xs font-semibold text-foreground transition-colors hover:bg-muted shadow-2xs"
        >
          <TrendingUp
            className={`size-3 shrink-0 ${
              isRedUp
                ? 'text-[#A9471D] dark:text-[#F08A6C]'
                : 'text-emerald-700 dark:text-emerald-400'
            }`}
            aria-hidden="true"
          />
          <span>
            {isRedUp
              ? lang === 'zh'
                ? '紅漲'
                : 'Red+'
              : lang === 'zh'
                ? '綠漲'
                : 'Grn+'}
          </span>
        </button>

        {/* Language Switch */}
        <div className="inline-flex h-7 items-center rounded-full border border-border/80 bg-muted/60 p-0.5 text-xs shadow-2xs">
          <button
            type="button"
            className={`h-6 rounded-full px-2 font-medium transition-all ${
              lang === 'zh'
                ? 'bg-background font-semibold text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
            onClick={() => setLang('zh')}
            aria-pressed={lang === 'zh'}
            aria-label="切換為繁體中文"
          >
            繁中
          </button>
          <button
            type="button"
            className={`h-6 rounded-full px-2 font-medium transition-all ${
              lang === 'en'
                ? 'bg-background font-semibold text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
            onClick={() => setLang('en')}
            aria-pressed={lang === 'en'}
            aria-label="Switch to English"
          >
            EN
          </button>
        </div>

        {/* Layout Width Switcher */}
        <button
          type="button"
          className="hidden md:inline-flex h-7 items-center gap-1 rounded-full border border-border/80 bg-background/90 px-2 text-xs font-medium text-foreground transition-colors hover:bg-muted shadow-2xs"
          aria-pressed={layoutMode === 'wide'}
          onClick={() => {
            const next = layoutMode === 'wide' ? 'narrow' : 'wide'
            setLayoutMode(next)
            window.dispatchEvent(new CustomEvent('stockbot-layout-change'))
          }}
          title={
            lang === 'zh'
              ? layoutMode === 'wide'
                ? '切換為窄版聚焦閱讀'
                : '切換為寬版分析視窗'
              : layoutMode === 'wide'
                ? 'Switch to narrow reading mode'
                : 'Switch to wide workspace mode'
          }
        >
          {layoutMode === 'wide' ? (
            <Minimize2 className="size-3" aria-hidden="true" />
          ) : (
            <Maximize2 className="size-3" aria-hidden="true" />
          )}
          <span>
            {layoutMode === 'wide'
              ? lang === 'zh'
                ? '寬版'
                : 'Wide'
              : lang === 'zh'
                ? '窄版'
                : 'Narrow'}
          </span>
        </button>

        {/* Theme Toggle */}
        <ThemeToggle />
      </div>
    </div>
  )
}
