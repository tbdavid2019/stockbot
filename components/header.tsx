'use client'

import * as React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Plus, Radio, Maximize2, Minimize2, TrendingUp, Bookmark } from 'lucide-react'
import { StockbotLogo } from '@/components/stockbot-logo'
import { IconSeparator } from '@/components/ui/icons'
import { ChatHistorySheet } from '@/components/chat-history-sheet'
import { ThemeToggle } from '@/components/theme-toggle'
import {
  CHAT_NEW_EVENT,
  CHAT_SAVE_EVENT,
  CHAT_ACTIVE_STATE_EVENT
} from '@/lib/chat-history'
import { useLocalStorage } from '@/lib/hooks/use-local-storage'
import { usePriceColor } from '@/lib/hooks/use-price-color'
import { ApiKeyDialog } from '@/components/api-key-dialog'

export function Header() {
  const pathname = usePathname()
  const [lang, setLang] = useLocalStorage<'zh' | 'en'>('stockbot_lang', 'zh')
  const [layoutMode, setLayoutMode] = useLocalStorage<'narrow' | 'wide'>(
    'stockbot_layout_mode',
    'wide'
  )
  const { mode: priceColorMode, toggleMode: togglePriceColor } = usePriceColor()
  const [hasActiveChat, setHasActiveChat] = React.useState(false)

  React.useEffect(() => {
    const onActiveChange = (e: Event) => {
      const detail = (e as CustomEvent<{ hasMessages?: boolean }>).detail
      setHasActiveChat(Boolean(detail?.hasMessages))
    }
    window.addEventListener(CHAT_ACTIVE_STATE_EVENT, onActiveChange)
    return () => window.removeEventListener(CHAT_ACTIVE_STATE_EVENT, onActiveChange)
  }, [])

  const handleNewChat = (e: React.MouseEvent) => {
    e.preventDefault()
    if (pathname === '/') {
      window.dispatchEvent(new CustomEvent(CHAT_NEW_EVENT))
    } else {
      window.location.assign('/')
    }
  }

  const handleSaveChat = () => {
    window.dispatchEvent(new CustomEvent(CHAT_SAVE_EVENT))
  }

  const isRedUp = priceColorMode === 'red-up'

  return (
    <>
      <header className="sticky top-0 z-50 flex h-12 min-w-0 items-center justify-between gap-1.5 border-b border-border/80 bg-background/90 px-2.5 backdrop-blur-xl sm:h-14 sm:px-5 sm:gap-2 pt-[env(safe-area-inset-top,0px)]">
        <div className="flex min-w-0 items-center space-x-1 sm:space-x-2">
          {/* Logo */}
          <Link
            href="/"
            onClick={handleNewChat}
            className="flex min-h-9 items-center gap-1.5 text-sm font-bold text-foreground transition-opacity hover:opacity-85 sm:gap-2 sm:text-base shrink-0"
          >
            <StockbotLogo className="size-8 shrink-0 rounded-md sm:size-9" />
            <span className="hidden sm:inline font-display tracking-tight font-extrabold">
              888 StockBot
            </span>
            <span className="sm:hidden font-display tracking-tight font-extrabold text-xs">
              888
            </span>
          </Link>

          <IconSeparator className="hidden size-5 text-muted-foreground/30 sm:block" />

          {/* Start New Chat Button */}
          <button
            type="button"
            onClick={handleNewChat}
            className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-foreground/15 bg-primary px-2.5 py-1 text-xs font-bold text-primary-foreground hover:bg-primary/90 transition-colors shadow-2xs shrink-0 sm:px-3 sm:text-sm"
            aria-label={lang === 'zh' ? '開啟新對話' : 'Start New Chat'}
            title={lang === 'zh' ? '開啟新對話（清除目前對話）' : 'Start New Chat'}
          >
            <Plus className="size-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{lang === 'zh' ? '新對話' : 'New Chat'}</span>
            <span className="sm:hidden">{lang === 'zh' ? '新' : 'New'}</span>
          </button>

          {hasActiveChat && pathname === '/' && (
            <button
              type="button"
              onClick={handleSaveChat}
              className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-semibold text-foreground hover:bg-muted transition-colors shadow-2xs shrink-0 sm:px-3 sm:text-sm"
              aria-label={lang === 'zh' ? '保存目前對話' : 'Save Current Chat'}
              title={lang === 'zh' ? '保存目前對話至歷史紀錄' : 'Save current chat to history'}
            >
              <Bookmark className="size-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{lang === 'zh' ? '保存' : 'Save'}</span>
            </button>
          )}

          <IconSeparator className="hidden size-5 text-muted-foreground/30 sm:block" />

          {/* Chat History Drawer Trigger */}
          <ChatHistorySheet />

          <IconSeparator className="hidden size-5 text-muted-foreground/30 sm:block" />

          {/* Dedicated Earnings Calls Navigation Link */}
          <Link
            href="/earnings-call"
            className="flex min-h-9 items-center gap-1 rounded-lg border border-border bg-accent/80 px-2 py-1 text-xs font-semibold text-accent-foreground hover:bg-accent transition-all shadow-2xs shrink-0 sm:px-2.5 sm:text-sm"
            title={
              lang === 'zh'
                ? '法人說明會總覽 (Earnings Calls) · MOPS / TWSE / 美股即時日程與簡報'
                : 'Earnings Calls & Webcasts · MOPS / TWSE / US Corporate Earnings'
            }
          >
            <Radio className="size-3.5 text-primary-foreground dark:text-primary shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline font-semibold">
              {lang === 'zh' ? '法說會總覽' : 'Earnings Calls'}
            </span>
            <span className="sm:hidden font-semibold">
              {lang === 'zh' ? '法說' : 'Calls'}
            </span>
            <span className="hidden md:inline-flex items-center rounded bg-secondary px-1.5 py-0.5 text-xs font-mono text-secondary-foreground font-bold">
              MOPS
            </span>
          </Link>
        </div>

        <div className="flex min-w-0 shrink-0 items-center gap-1 sm:gap-1.5">
          {/* Disclaimer (visible on lg+, compact mobile link sits in footer) */}
          <div className="hidden text-xs leading-snug text-[#A9471D] dark:text-[#FFB010] lg:block font-medium mr-1">
            {lang === 'en'
              ? 'For reference only · '
              : '僅供參考 · '}
            <a
              href="https://t.me/oli_billion_bot"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-foreground font-semibold"
            >
              oli-™股靈精怪
            </a>
          </div>

          {/* User-controlled Gain/Loss Color Convention Toggle */}
          <button
            type="button"
            onClick={togglePriceColor}
            aria-pressed={isRedUp}
            aria-label={
              lang === 'zh'
                ? `漲跌顏色切換，目前為${isRedUp ? '紅漲綠跌' : '綠漲紅跌'}，點擊切換`
                : `Toggle gain color, currently ${isRedUp ? 'Red Up / Green Down' : 'Green Up / Red Down'}`
            }
            title={
              lang === 'zh'
                ? `目前：${isRedUp ? '紅漲綠跌（台股慣例）' : '綠漲紅跌（美股慣例）'} · 點擊切換`
                : `Current: ${isRedUp ? 'Red Up (TW)' : 'Green Up (US)'} · Click to toggle`
            }
            className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-md border border-border/80 bg-background px-2 text-xs font-semibold text-foreground transition-colors hover:bg-muted shadow-2xs"
          >
            <TrendingUp
              className={`size-3.5 shrink-0 ${
                isRedUp
                  ? 'text-[#A9471D] dark:text-[#F08A6C]'
                  : 'text-emerald-700 dark:text-emerald-400'
              }`}
              aria-hidden="true"
            />
            <span className="hidden sm:inline">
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
          <div className="inline-flex shrink-0 rounded-md border bg-muted/60 p-0.5 text-xs shadow-2xs">
            <button
              type="button"
              className={`min-h-7 rounded px-2 py-0.5 font-medium transition-all ${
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
              className={`min-h-7 rounded px-2 py-0.5 font-medium transition-all ${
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

          {/* Layout Mode Switcher */}
          <button
            type="button"
            className="hidden md:flex min-h-9 shrink-0 items-center gap-1.5 rounded-md border border-border/80 bg-background px-2 text-xs sm:text-sm font-medium text-foreground transition-colors hover:bg-muted shadow-2xs"
            aria-pressed={layoutMode === 'wide'}
            aria-label={
              lang === 'zh'
                ? layoutMode === 'wide'
                  ? '目前寬版，點擊切換窄版'
                  : '目前窄版，點擊切換寬版'
                : layoutMode === 'wide'
                  ? 'Wide view active, click for narrow'
                  : 'Narrow view active, click for wide'
            }
            onClick={() => {
              const nextMode = layoutMode === 'wide' ? 'narrow' : 'wide'
              setLayoutMode(nextMode)
              window.dispatchEvent(new Event('stockbot-layout-change'))
            }}
          >
            {layoutMode === 'wide' ? (
              <Minimize2 className="size-3.5 text-muted-foreground" aria-hidden="true" />
            ) : (
              <Maximize2 className="size-3.5 text-muted-foreground" aria-hidden="true" />
            )}
            <span className="hidden lg:inline">
              {lang === 'zh'
                ? layoutMode === 'wide'
                  ? '寬版'
                  : '窄版'
                : layoutMode === 'wide'
                  ? 'Wide'
                  : 'Narrow'}
            </span>
          </button>

          <ThemeToggle />
        </div>
      </header>
      <ApiKeyDialog />
    </>
  )
}
