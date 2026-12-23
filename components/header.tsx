'use client'

import * as React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Plus,
  Radio,
  Bookmark,
  PanelLeft,
  Activity,
  ChevronUp,
  ChevronDown
} from 'lucide-react'
import { StockbotLogo } from '@/components/stockbot-logo'
import { ChatHistorySheet } from '@/components/chat-history-sheet'
import {
  CHAT_NEW_EVENT,
  CHAT_SAVE_EVENT,
  CHAT_ACTIVE_STATE_EVENT
} from '@/lib/chat-history'
import { useLocalStorage } from '@/lib/hooks/use-local-storage'
import { ApiKeyDialog } from '@/components/api-key-dialog'

export const TICKER_TOGGLE_EVENT = 'stockbot-ticker-toggle'

export function Header() {
  const pathname = usePathname()
  const [lang] = useLocalStorage<'zh' | 'en'>('stockbot_lang', 'zh')
  const [showTicker, setShowTicker] = useLocalStorage<boolean>(
    'stockbot_show_ticker',
    true
  )
  const [hasActiveChat, setHasActiveChat] = React.useState(false)

  React.useEffect(() => {
    const onActiveChange = (e: Event) => {
      const detail = (e as CustomEvent<{ hasMessages?: boolean }>).detail
      setHasActiveChat(Boolean(detail?.hasMessages))
    }
    const onTickerSync = () => {
      try {
        const raw = localStorage.getItem('stockbot_show_ticker')
        if (raw !== null) {
          setShowTicker(raw !== 'false')
        }
      } catch {}
    }
    window.addEventListener(CHAT_ACTIVE_STATE_EVENT, onActiveChange)
    window.addEventListener(TICKER_TOGGLE_EVENT, onTickerSync)
    return () => {
      window.removeEventListener(CHAT_ACTIVE_STATE_EVENT, onActiveChange)
      window.removeEventListener(TICKER_TOGGLE_EVENT, onTickerSync)
    }
  }, [setShowTicker])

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
    <>
      <header className="sticky top-0 z-50 flex h-11 min-w-0 items-center justify-between gap-1.5 border-b border-border/70 bg-background/90 px-2.5 backdrop-blur-xl sm:h-12 sm:px-4 sm:gap-2 pt-[env(safe-area-inset-top,0px)]">
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          {/* ChatGPT/Gemini style Left Sidebar Toggle */}
          <ChatHistorySheet
            trigger={
              <button
                type="button"
                className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-transparent text-muted-foreground transition-colors hover:border-border/70 hover:bg-muted hover:text-foreground"
                aria-label={lang === 'zh' ? '開啟左側對話欄' : 'Open Chat Sidebar'}
                title={lang === 'zh' ? '左側對話紀錄欄' : 'Chat History Sidebar'}
              >
                <PanelLeft className="size-4" aria-hidden="true" />
              </button>
            }
          />

          {/* Logo */}
          <Link
            href="/"
            onClick={handleNewChat}
            className="flex min-h-8 items-center gap-1.5 text-sm font-bold text-foreground transition-opacity hover:opacity-85 sm:gap-2 shrink-0"
          >
            <StockbotLogo className="size-7 shrink-0 rounded-md" />
            <span className="hidden sm:inline font-display tracking-tight font-extrabold">
              888 StockBot
            </span>
          </Link>

          {/* Start New Chat Button */}
          <button
            type="button"
            onClick={handleNewChat}
            className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-foreground/15 bg-primary px-2.5 py-1 text-xs font-bold text-primary-foreground hover:bg-primary/90 transition-colors shadow-2xs shrink-0 sm:text-sm"
            aria-label={lang === 'zh' ? '開啟新對話' : 'Start New Chat'}
            title={lang === 'zh' ? '開啟新對話（清除目前對話）' : 'Start New Chat'}
          >
            <Plus className="size-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{lang === 'zh' ? '新對話' : 'New Chat'}</span>
            <span className="sm:hidden">{lang === 'zh' ? '新' : 'New'}</span>
          </button>

          {/* Dedicated Earnings Calls Navigation Link */}
          <Link
            href="/earnings-call"
            className="flex min-h-8 items-center gap-1 rounded-lg border border-border/80 bg-accent/70 px-2 py-1 text-xs font-semibold text-accent-foreground hover:bg-accent transition-all shadow-2xs shrink-0 sm:px-2.5"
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
            <span className="hidden md:inline-flex items-center rounded bg-secondary px-1.5 py-0.5 text-[11px] font-mono text-secondary-foreground font-bold">
              MOPS
            </span>
          </Link>
        </div>

        <div className="flex min-w-0 shrink-0 items-center gap-1.5">
          {hasActiveChat && pathname === '/' && (
            <button
              type="button"
              onClick={handleSaveChat}
              className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-semibold text-foreground hover:bg-muted transition-colors shadow-2xs shrink-0"
              aria-label={lang === 'zh' ? '保存目前對話' : 'Save Current Chat'}
              title={lang === 'zh' ? '保存目前對話至左側紀錄欄' : 'Save current chat to sidebar'}
            >
              <Bookmark className="size-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{lang === 'zh' ? '保存對話' : 'Save'}</span>
            </button>
          )}

          {/* Collapsible Ticker Bar Toggle */}
          {pathname === '/' && (
            <button
              type="button"
              onClick={handleToggleTicker}
              aria-pressed={showTicker}
              aria-label={
                showTicker
                  ? lang === 'zh'
                    ? '隱藏行情跑馬燈'
                    : 'Hide Market Ticker'
                  : lang === 'zh'
                    ? '顯示行情跑馬燈'
                    : 'Show Market Ticker'
              }
              title={
                showTicker
                  ? lang === 'zh'
                    ? '點擊隱藏上方兩排行情跑馬燈（釋放閱讀空間）'
                    : 'Hide ticker bars to free vertical space'
                  : lang === 'zh'
                    ? '點擊叫出即時行情跑馬燈'
                    : 'Show live market ticker bars'
              }
              className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-border/80 bg-background px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground shadow-2xs shrink-0"
            >
              <Activity className="size-3.5 shrink-0 text-[#A9471D] dark:text-[#FFB010]" aria-hidden="true" />
              <span className="hidden sm:inline">
                {showTicker
                  ? lang === 'zh'
                    ? '隱藏跑馬燈'
                    : 'Hide Ticker'
                  : lang === 'zh'
                    ? '顯示跑馬燈'
                    : 'Show Ticker'}
              </span>
              {showTicker ? (
                <ChevronUp className="size-3.5 opacity-70" aria-hidden="true" />
              ) : (
                <ChevronDown className="size-3.5 opacity-70" aria-hidden="true" />
              )}
            </button>
          )}
        </div>
      </header>
      {/* Global BYOK API Key Dialog Mount */}
      <ApiKeyDialog />
    </>
  )
}
