'use client'

import * as React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Plus,
  Search,
  PanelLeftClose,
  PanelLeftOpen,
  Radio,
  Bookmark,
  Settings,
  Trash2,
  Pencil,
  Check,
  X,
  MessageSquare,
  Copy
} from 'lucide-react'
import { StockbotLogo } from '@/components/stockbot-logo'
import { ApiKeyDialog } from '@/components/api-key-dialog'
import { useUserApiKey } from '@/lib/hooks/use-user-api-key'
import { useLocalStorage } from '@/lib/hooks/use-local-storage'
import {
  type ChatSession,
  getChatSessions,
  deleteChatSession,
  clearAllChatSessions,
  updateChatTitle,
  CHAT_HISTORY_EVENT,
  CHAT_SELECT_EVENT,
  CHAT_NEW_EVENT,
  CHAT_SAVE_EVENT,
  CHAT_ACTIVE_STATE_EVENT,
  SIDEBAR_STATE_EVENT
} from '@/lib/chat-history'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

function formatCompactTime(timestamp: number): string {
  if (!timestamp) return ''
  const diffMs = Date.now() - timestamp
  const mins = Math.floor(diffMs / 60000)
  if (mins < 1) return 'now'
  if (mins < 60) return `${mins}m`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h`
  const days = Math.floor(hrs / 24)
  if (days < 30) return `${days}d`
  return new Date(timestamp).toLocaleDateString([], {
    month: 'numeric',
    day: 'numeric'
  })
}

export function AppSidebar() {
  const pathname = usePathname()
  const [lang] = useLocalStorage<'zh' | 'en'>('stockbot_lang', 'zh')
  const { openDialog, hasCustomKey } = useUserApiKey()

  // Desktop: open by default (Antigravity style); Mobile: closed by default
  const [desktopOpen, setDesktopOpen] = React.useState(true)
  const [mobileOpen, setMobileOpen] = React.useState(false)
  const [searchOpen, setSearchOpen] = React.useState(false)
  const [searchQuery, setSearchQuery] = React.useState('')
  const [sessions, setSessions] = React.useState<ChatSession[]>([])
  const [activeSessionId, setActiveSessionId] = React.useState<string | null>(null)
  const [hasActiveChat, setHasActiveChat] = React.useState(false)
  const [editingId, setEditingId] = React.useState<string | null>(null)
  const [editTitle, setEditTitle] = React.useState('')
  const searchInputRef = React.useRef<HTMLInputElement>(null)

  // Hydrate persisted desktop sidebar preference
  React.useEffect(() => {
    try {
      const saved = localStorage.getItem('stockbot_sidebar_open')
      if (saved === 'false') {
        setDesktopOpen(false)
      }
    } catch {}
  }, [])

  // Sync CSS variable so fixed ChatPanel aligns cleanly with the right pane
  React.useEffect(() => {
    if (typeof document === 'undefined') return
    document.documentElement.style.setProperty(
      '--sidebar-offset',
      desktopOpen ? '256px' : '0px'
    )
    window.dispatchEvent(
      new CustomEvent(SIDEBAR_STATE_EVENT, { detail: { open: desktopOpen } })
    )
  }, [desktopOpen])

  // Load & subscribe to chat sessions and active chat state
  React.useEffect(() => {
    const loadSessions = () => setSessions(getChatSessions())
    loadSessions()

    const onActiveChange = (e: Event) => {
      const detail = (e as CustomEvent<{ hasMessages?: boolean }>).detail
      setHasActiveChat(Boolean(detail?.hasMessages))
    }

    window.addEventListener(CHAT_HISTORY_EVENT, loadSessions)
    window.addEventListener('storage', loadSessions)
    window.addEventListener(CHAT_ACTIVE_STATE_EVENT, onActiveChange)
    return () => {
      window.removeEventListener(CHAT_HISTORY_EVENT, loadSessions)
      window.removeEventListener('storage', loadSessions)
      window.removeEventListener(CHAT_ACTIVE_STATE_EVENT, onActiveChange)
    }
  }, [])

  const toggleDesktopSidebar = () => {
    setDesktopOpen(prev => {
      const next = !prev
      try {
        localStorage.setItem('stockbot_sidebar_open', String(next))
      } catch {}
      return next
    })
  }

  const handleToggleSearch = () => {
    setSearchOpen(prev => {
      const next = !prev
      if (next) {
        setTimeout(() => searchInputRef.current?.focus(), 40)
      } else {
        setSearchQuery('')
      }
      return next
    })
  }

  const handleNewChat = () => {
    setActiveSessionId(null)
    setMobileOpen(false)
    if (pathname === '/') {
      window.dispatchEvent(new CustomEvent(CHAT_NEW_EVENT))
    } else {
      window.location.assign('/')
    }
  }

  const handleSaveChat = () => {
    window.dispatchEvent(new CustomEvent(CHAT_SAVE_EVENT))
  }

  const handleSelectSession = (id: string) => {
    setActiveSessionId(id)
    setMobileOpen(false)
    if (pathname === '/') {
      window.dispatchEvent(new CustomEvent(CHAT_SELECT_EVENT, { detail: { id } }))
    } else {
      window.location.assign('/')
    }
  }

  const handleDeleteSession = (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    deleteChatSession(id)
    if (activeSessionId === id) setActiveSessionId(null)
    toast.success(lang === 'zh' ? '已刪除該筆對話' : 'Conversation deleted')
  }

  const handleStartEdit = (session: ChatSession, e: React.MouseEvent) => {
    e.stopPropagation()
    setEditingId(session.id)
    setEditTitle(session.title)
  }

  const handleSaveEdit = (id: string, e?: React.MouseEvent | React.FormEvent) => {
    if (e) e.stopPropagation()
    if (editTitle.trim()) {
      updateChatTitle(id, editTitle.trim())
      toast.success(lang === 'zh' ? '已更新對話名稱' : 'Renamed')
    }
    setEditingId(null)
  }

  const handleCopySession = (session: ChatSession, e: React.MouseEvent) => {
    e.stopPropagation()
    const lines: string[] = [`# ${session.title}\n`]
    for (const msg of session.messages || []) {
      if (msg.role === 'user' && typeof msg.content === 'string') {
        lines.push(`**User:** ${msg.content}\n`)
      } else if (msg.role === 'assistant' && typeof msg.content === 'string') {
        lines.push(`**888 StockBot:** ${msg.content}\n`)
      }
    }
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(lines.join('\n'))
      toast.success(lang === 'zh' ? '已複製對話內容' : 'Copied conversation')
    }
  }

  const handleClearAll = () => {
    clearAllChatSessions()
    setActiveSessionId(null)
    toast.success(lang === 'zh' ? '已清空所有已保存對話' : 'Cleared saved history')
  }

  const filteredSessions = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return sessions
    return sessions.filter(s => {
      if (s.title.toLowerCase().includes(q)) return true
      return (s.messages || []).some(
        m => typeof m.content === 'string' && m.content.toLowerCase().includes(q)
      )
    })
  }, [sessions, searchQuery])

  const sidebarContent = (isMobile = false) => (
    <div className="flex h-full w-64 flex-col bg-card/95 text-foreground select-none">
      {/* Top Row: Brand Logo + Collapse + Magnifying Glass Search (Antigravity Style) */}
      <div className="flex h-12 shrink-0 items-center justify-between gap-1 px-3 border-b border-border/60">
        <button
          type="button"
          onClick={handleNewChat}
          className="flex min-w-0 items-center gap-2 text-left transition-opacity hover:opacity-85"
          title={lang === 'zh' ? '回到首頁 / 開啟新對話' : 'Home / New Chat'}
        >
          <StockbotLogo className="size-6 shrink-0 rounded-md" />
          <span className="truncate font-display text-sm font-extrabold tracking-tight text-foreground">
            888 StockBot
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={handleToggleSearch}
            aria-pressed={searchOpen}
            aria-label={lang === 'zh' ? '搜尋對話紀錄' : 'Search conversations'}
            title={lang === 'zh' ? '搜尋對話紀錄' : 'Search conversations'}
            className={cn(
              'inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground',
              searchOpen && 'bg-muted text-foreground'
            )}
          >
            <Search className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => (isMobile ? setMobileOpen(false) : toggleDesktopSidebar())}
            aria-label={lang === 'zh' ? '收合左側欄' : 'Collapse sidebar'}
            title={lang === 'zh' ? '收合左側欄' : 'Collapse sidebar'}
            className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <PanelLeftClose className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Primary Action & Quick Nav */}
      <div className="shrink-0 space-y-1 p-2.5">
        <button
          type="button"
          onClick={handleNewChat}
          className="flex w-full items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm font-semibold text-foreground shadow-2xs transition-colors hover:bg-muted"
        >
          <Plus className="size-4 shrink-0 text-[#A9471D] dark:text-[#FFB010]" aria-hidden="true" />
          <span>{lang === 'zh' ? '新對話' : 'New Conversation'}</span>
        </button>

        <Link
          href="/earnings-call"
          onClick={() => setMobileOpen(false)}
          className={cn(
            'flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-sm font-medium transition-colors',
            pathname === '/earnings-call'
              ? 'bg-accent text-accent-foreground font-semibold'
              : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground'
          )}
        >
          <span className="inline-flex items-center gap-2">
            <Radio className="size-4 shrink-0 text-[#A9471D] dark:text-[#FFB010]" aria-hidden="true" />
            <span>{lang === 'zh' ? '法說會總覽' : 'Earnings Calls'}</span>
          </span>
          <span className="rounded bg-secondary px-1.5 py-0.5 text-[11px] font-mono font-bold text-secondary-foreground">
            MOPS
          </span>
        </Link>

        {hasActiveChat && pathname === '/' && (
          <button
            type="button"
            onClick={handleSaveChat}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground"
          >
            <Bookmark className="size-4 shrink-0 text-[#A9471D] dark:text-[#FFB010]" aria-hidden="true" />
            <span>{lang === 'zh' ? '保存目前對話' : 'Save Current Chat'}</span>
          </button>
        )}

        {/* Magnifying Glass Search Input */}
        {searchOpen && (
          <div className="relative pt-1">
            <Search
              className="pointer-events-none absolute left-2.5 top-3.5 size-3.5 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder={lang === 'zh' ? '搜尋已保存對話...' : 'Search saved chats...'}
              aria-label={lang === 'zh' ? '搜尋已保存對話' : 'Search saved chats'}
              className="h-8 w-full rounded-lg border border-border bg-background pl-8 pr-7 text-xs text-foreground placeholder:text-muted-foreground focus:border-foreground/50 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-3 text-muted-foreground hover:text-foreground"
                aria-label="Clear search"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Saved Sessions Header */}
      <div className="flex shrink-0 items-center justify-between px-3.5 pt-2 pb-1 text-xs font-semibold text-muted-foreground">
        <span>
          {lang === 'zh' ? '已保存對話' : 'Saved Chats'}
          {sessions.length > 0 ? ` (${sessions.length})` : ''}
        </span>
        {sessions.length > 0 && (
          <button
            type="button"
            onClick={handleClearAll}
            className="text-[11px] font-medium text-muted-foreground hover:text-destructive transition-colors"
            title={lang === 'zh' ? '清除全部已保存對話' : 'Clear all saved chats'}
          >
            {lang === 'zh' ? '清空' : 'Clear'}
          </button>
        )}
      </div>

      {/* Scrollable Sessions List */}
      <div className="flex-1 overflow-y-auto px-2 pb-3 space-y-0.5">
        {filteredSessions.length === 0 ? (
          <div className="px-2.5 py-4 text-xs leading-relaxed text-muted-foreground/80">
            {searchQuery
              ? lang === 'zh'
                ? '找不到相符的對話紀錄。'
                : 'No matching conversations.'
              : lang === 'zh'
                ? '尚無已保存對話。所有對話預設為乾淨暫存，需要留存時點上方「保存目前對話」即可。'
                : 'No saved chats yet. Sessions stay clean by default; click Save when needed.'}
          </div>
        ) : (
          filteredSessions.map(session => {
            const isSelected = activeSessionId === session.id
            const isEditing = editingId === session.id
            return (
              <div
                key={session.id}
                onClick={() => !isEditing && handleSelectSession(session.id)}
                className={cn(
                  'group flex cursor-pointer items-center justify-between gap-1.5 rounded-lg px-2.5 py-2 text-xs transition-colors',
                  isSelected
                    ? 'bg-accent font-semibold text-accent-foreground'
                    : 'text-foreground/85 hover:bg-muted/70'
                )}
              >
                {isEditing ? (
                  <form
                    onSubmit={e => {
                      e.preventDefault()
                      handleSaveEdit(session.id, e)
                    }}
                    className="flex flex-1 items-center gap-1"
                    onClick={e => e.stopPropagation()}
                  >
                    <input
                      type="text"
                      value={editTitle}
                      onChange={e => setEditTitle(e.target.value)}
                      autoFocus
                      className="h-6 flex-1 min-w-0 rounded border border-border bg-background px-1.5 text-xs text-foreground focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="p-0.5 text-emerald-600 hover:text-emerald-700"
                      aria-label="Save name"
                    >
                      <Check className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation()
                        setEditingId(null)
                      }}
                      className="p-0.5 text-muted-foreground hover:text-foreground"
                      aria-label="Cancel rename"
                    >
                      <X className="size-3.5" />
                    </button>
                  </form>
                ) : (
                  <>
                    <div className="flex min-w-0 flex-1 items-center gap-1.5">
                      <MessageSquare className="size-3.5 shrink-0 opacity-50" aria-hidden="true" />
                      <span className="truncate">{session.title}</span>
                    </div>
                    <span className="shrink-0 text-[11px] text-muted-foreground group-hover:hidden">
                      {formatCompactTime(session.updatedAt || session.createdAt)}
                    </span>
                    <div className="hidden shrink-0 items-center gap-0.5 group-hover:flex">
                      <button
                        type="button"
                        onClick={e => handleStartEdit(session, e)}
                        className="rounded p-1 text-muted-foreground hover:bg-background hover:text-foreground"
                        title={lang === 'zh' ? '重新命名' : 'Rename'}
                        aria-label="Rename"
                      >
                        <Pencil className="size-3" />
                      </button>
                      <button
                        type="button"
                        onClick={e => handleCopySession(session, e)}
                        className="rounded p-1 text-muted-foreground hover:bg-background hover:text-foreground"
                        title={lang === 'zh' ? '複製對話' : 'Copy'}
                        aria-label="Copy"
                      >
                        <Copy className="size-3" />
                      </button>
                      <button
                        type="button"
                        onClick={e => handleDeleteSession(session.id, e)}
                        className="rounded p-1 text-muted-foreground hover:bg-background hover:text-destructive"
                        title={lang === 'zh' ? '刪除' : 'Delete'}
                        aria-label="Delete"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            )
          })
        )}
      </div>

      {/* Bottom Settings & Brand Links (Antigravity style) */}
      <div className="shrink-0 border-t border-border/60 p-2.5 space-y-2">
        <button
          type="button"
          onClick={() => openDialog()}
          className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground"
        >
          <span className="inline-flex items-center gap-2">
            <Settings className="size-4 shrink-0" aria-hidden="true" />
            <span>{lang === 'zh' ? '金鑰與模型設定 (BYOK)' : 'API Key Settings'}</span>
          </span>
          {hasCustomKey && (
            <span className="size-2 rounded-full bg-emerald-500" title="BYOK Active" />
          )}
        </button>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 px-2.5 text-[11px] text-muted-foreground">
          <a
            href="https://david888.com"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-foreground underline-offset-2 hover:underline transition-colors"
          >
            david888.com
          </a>
          <span className="opacity-40">·</span>
          <a
            href="https://t.me/oli_billion_bot"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-[#A9471D] dark:text-[#FFB010] hover:text-foreground underline-offset-2 hover:underline transition-colors"
          >
            oli-™股靈精怪
          </a>
        </div>
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop Persistent Split-Pane Sidebar (open by default, right canvas stays 100% interactive) */}
      <aside
        aria-label={lang === 'zh' ? '左側導覽與對話欄' : 'Navigation Sidebar'}
        className={cn(
          'hidden lg:block sticky top-0 h-[100dvh] shrink-0 overflow-hidden border-r border-border/70 transition-[width] duration-200 ease-in-out z-30',
          desktopOpen ? 'w-64' : 'w-0 border-r-0'
        )}
      >
        {desktopOpen && sidebarContent(false)}
      </aside>

      {/* Floating Reopen Button when collapsed on desktop OR always on mobile (<lg) */}
      <div
        className={cn(
          'fixed top-2.5 left-2.5 z-50 flex items-center gap-1',
          desktopOpen ? 'lg:hidden' : 'flex'
        )}
      >
        <button
          type="button"
          onClick={() => {
            if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
              toggleDesktopSidebar()
            } else {
              setMobileOpen(true)
            }
          }}
          aria-label={lang === 'zh' ? '展開左側對話欄' : 'Expand sidebar'}
          title={lang === 'zh' ? '展開左側對話欄' : 'Expand sidebar'}
          className="inline-flex size-9 items-center justify-center rounded-xl border border-border/80 bg-background/90 text-foreground shadow-sm backdrop-blur-md transition-colors hover:bg-muted"
        >
          <PanelLeftOpen className="size-4" aria-hidden="true" />
        </button>
      </div>

      {/* Mobile Slide-Over Sidebar (<lg) */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full w-64 max-w-[82vw] border-r border-border shadow-xl">
            {sidebarContent(true)}
          </div>
        </div>
      )}

      {/* Global BYOK API Key Dialog Mount */}
      <ApiKeyDialog />
    </>
  )
}
