'use client'

import * as React from 'react'
import { useState, useEffect } from 'react'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetClose
} from '@/components/ui/sheet'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  IconMessage,
  IconPlus,
  IconTrash,
  IconEdit,
  IconCheck,
  IconClose,
  IconCopy
} from '@/components/ui/icons'
import { TrendingUp, History, Inbox } from 'lucide-react'
import { useLocalStorage } from '@/lib/hooks/use-local-storage'
import {
  ChatSession,
  getChatSessions,
  deleteChatSession,
  clearAllChatSessions,
  updateChatTitle,
  CHAT_HISTORY_EVENT,
  CHAT_SELECT_EVENT,
  CHAT_NEW_EVENT
} from '@/lib/chat-history'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { useImeGuard } from '@/lib/ime'

function formatSessionTime(timestamp: number): string {
  if (!timestamp) return ''
  const date = new Date(timestamp)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMinutes = Math.floor(diffMs / 60000)

  if (diffMinutes < 1) return '剛剛'
  if (diffMinutes < 60) return `${diffMinutes} 分鐘前`

  // Calculate calendar day difference by comparing midnight timestamps
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const startOfTarget = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
  const calendarDayDiff = Math.round((startOfToday - startOfTarget) / 86400000)

  const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

  if (calendarDayDiff === 0) {
    return `今天 ${timeStr}`
  }
  if (calendarDayDiff === 1) {
    return `昨天 ${timeStr}`
  }
  if (calendarDayDiff === 2) {
    return `前天 ${timeStr}`
  }

  return date.toLocaleDateString([], {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

interface ChatHistorySheetProps {
  currentChatId?: string
  onSelectChat?: (id: string) => void
  onNewChat?: () => void
  trigger?: React.ReactNode
}

export function ChatHistorySheet({
  currentChatId,
  onSelectChat,
  onNewChat,
  trigger
}: ChatHistorySheetProps) {
  const [lang] = useLocalStorage<'zh' | 'en'>('stockbot_lang', 'zh')
  const [isOpen, setIsOpen] = useState(false)
  const [sessions, setSessions] = useState<ChatSession[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const renameIme = useImeGuard()

  // Load sessions from localStorage
  const loadSessions = () => {
    const loaded = getChatSessions()
    setSessions(loaded)
  }

  useEffect(() => {
    loadSessions()

    const handleUpdate = () => {
      loadSessions()
    }

    window.addEventListener(CHAT_HISTORY_EVENT, handleUpdate)
    window.addEventListener('storage', handleUpdate)

    return () => {
      window.removeEventListener(CHAT_HISTORY_EVENT, handleUpdate)
      window.removeEventListener('storage', handleUpdate)
    }
  }, [])

  // Filter sessions by search query
  const filteredSessions = sessions.filter(session => {
    if (!searchQuery.trim()) return true
    const q = searchQuery.toLowerCase()
    const matchTitle = session.title?.toLowerCase().includes(q)
    const matchMessages = session.messages?.some((m: any) => {
      const content =
        typeof m.content === 'string' ? m.content : JSON.stringify(m.content)
      return content.toLowerCase().includes(q)
    })
    return matchTitle || matchMessages
  })

  // Group filtered sessions by calendar date boundaries
  const now = new Date()
  const todayStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).getTime()
  const yesterdayStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - 1
  ).getTime()
  const last7DaysStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - 7
  ).getTime()

  const groups = {
    today: filteredSessions.filter(
      s => (s.updatedAt || s.createdAt || 0) >= todayStart
    ),
    yesterday: filteredSessions.filter(
      s =>
        (s.updatedAt || s.createdAt || 0) >= yesterdayStart &&
        (s.updatedAt || s.createdAt || 0) < todayStart
    ),
    last7Days: filteredSessions.filter(
      s =>
        (s.updatedAt || s.createdAt || 0) >= last7DaysStart &&
        (s.updatedAt || s.createdAt || 0) < yesterdayStart
    ),
    older: filteredSessions.filter(
      s => (s.updatedAt || s.createdAt || 0) < last7DaysStart
    )
  }

  const handleSelect = (id: string) => {
    if (onSelectChat) {
      onSelectChat(id)
    } else {
      window.dispatchEvent(
        new CustomEvent(CHAT_SELECT_EVENT, { detail: { id } })
      )
    }
    setIsOpen(false)
  }

  const handleStartNew = () => {
    if (onNewChat) {
      onNewChat()
    } else {
      window.dispatchEvent(new CustomEvent(CHAT_NEW_EVENT))
    }
    setIsOpen(false)
  }

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation()
    deleteChatSession(id)
    toast.success('已刪除對話紀錄')
  }

  const handleStartEdit = (e: React.MouseEvent, session: ChatSession) => {
    e.stopPropagation()
    setEditingId(session.id)
    setEditTitle(session.title)
  }

  const handleSaveEdit = (e: React.MouseEvent, id: string) => {
    e.stopPropagation()
    if (editTitle.trim()) {
      updateChatTitle(id, editTitle)
      toast.success('已更新對話名稱')
    }
    setEditingId(null)
  }

  const handleCancelEdit = (e: React.MouseEvent) => {
    e.stopPropagation()
    setEditingId(null)
  }

  const handleCopySession = (e: React.MouseEvent, session: ChatSession) => {
    e.stopPropagation()
    const lines: string[] = []
    lines.push(`# ${session.title || 'StockBot 對話紀錄'}`)
    lines.push(
      `時間: ${new Date(session.updatedAt || session.createdAt).toLocaleString('zh-TW')}\n`
    )
    if (session.messages && Array.isArray(session.messages)) {
      for (const msg of session.messages) {
        if (msg.role === 'user') {
          lines.push(
            `### 👤 使用者:\n${typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content)}\n`
          )
        } else if (
          msg.role === 'assistant' &&
          typeof msg.content === 'string' &&
          msg.content
        ) {
          lines.push(`### 🤖 888 StockBot:\n${msg.content}\n`)
        } else if (msg.role === 'tool' && Array.isArray(msg.content)) {
          for (const item of msg.content) {
            if (item?.result?.caption) {
              lines.push(`### 🤖 888 StockBot 分析:\n${item.result.caption}\n`)
            }
          }
        }
      }
    }
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(lines.join('\n'))
      toast.success('已複製整段對話至剪貼簿！')
    }
  }

  const handleClearAll = () => {
    clearAllChatSessions()
    toast.success('已清除所有對話歷史紀錄')
  }

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        {trigger || (
          <Button
            variant="ghost"
            size="sm"
            className="flex items-center gap-1.5 px-2.5 py-1 text-sm font-semibold text-slate-700 hover:text-slate-900 dark:text-slate-200 dark:hover:text-white"
            title={lang === 'zh' ? '查看對話歷史紀錄 (Chat History)' : 'View Chat History'}
          >
            <History className="size-4 text-muted-foreground" />
            <span className="hidden sm:inline">{lang === 'zh' ? '歷史紀錄' : 'History'}</span>
            {sessions.length > 0 && (
              <span className="ml-0.5 rounded-full bg-slate-200 px-2 py-0.5 text-xs font-bold text-slate-700 dark:bg-zinc-800 dark:text-zinc-300">
                {sessions.length}
              </span>
            )}
          </Button>
        )}
      </SheetTrigger>

      <SheetContent
        side="left"
        className="flex w-[88vw] max-w-sm flex-col p-0 sm:max-w-md"
      >
        {/* Header */}
        <SheetHeader className="border-b px-4 py-3 text-left">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="size-5 text-[#A9471D] dark:text-[#FFB010]" />
              <SheetTitle className="text-base font-bold">
                {lang === 'zh' ? '對話歷史紀錄' : 'Chat History'}
              </SheetTitle>
              {sessions.length > 0 && (
                <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-foreground">
                  {sessions.length} {lang === 'zh' ? '筆對話' : 'chats'}
                </span>
              )}
            </div>
          </div>
        </SheetHeader>

        {/* Actions & Search */}
        <div className="space-y-2 border-b bg-muted/20 p-3">
          <Button
            onClick={handleStartNew}
            className="w-full justify-start gap-2 bg-primary text-primary-foreground hover:bg-primary/90 shadow-xs font-semibold text-xs sm:text-sm"
          >
            <IconPlus className="size-4" aria-hidden="true" />
            <span>{lang === 'zh' ? '開啟新對話 (New Chat)' : 'Start New Chat'}</span>
          </Button>

          <div className="relative">
            <Input
              type="text"
              aria-label={lang === 'zh' ? '搜尋歷史對話或關鍵字' : 'Search chat history'}
              placeholder={lang === 'zh' ? '搜尋歷史對話或關鍵字...' : 'Search chat history...'}
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="h-9 pl-8 pr-8 text-xs sm:text-sm bg-background"
            />
            <svg
              className="absolute left-2.5 top-2.5 size-4 text-muted-foreground"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8" strokeWidth="2" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" strokeWidth="2" />
            </svg>
            {searchQuery && (
              <button
                type="button"
                aria-label={lang === 'zh' ? '清除搜尋' : 'Clear search'}
                onClick={() => setSearchQuery('')}
                className="absolute right-1.5 top-1.5 inline-flex size-6 items-center justify-center rounded text-muted-foreground hover:text-foreground"
              >
                <IconClose className="size-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Chat List */}
        <div className="flex-1 overflow-y-auto px-3 py-2 space-y-4">
          {sessions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center text-muted-foreground space-y-2">
              <Inbox className="size-8 text-muted-foreground/60" />
              <p className="text-sm font-medium">
                {lang === 'zh' ? '目前尚無歷史紀錄' : 'No chat history yet'}
              </p>
              <p className="text-xs text-muted-foreground/80 max-w-[220px] leading-relaxed">
                {lang === 'zh'
                  ? '開始向 888 StockBot 詢問股票、行情或大師投資研調，系統將自動保存於本機。'
                  : 'Ask 888 StockBot about stocks, market signals, or master investor models to build history.'}
              </p>
            </div>
          ) : filteredSessions.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              找不到與「{searchQuery}」相關的對話紀錄
            </div>
          ) : (
            <>
              {renderGroup('今天 (Today)', groups.today)}
              {renderGroup('昨天 (Yesterday)', groups.yesterday)}
              {renderGroup('過去 7 天 (Last 7 Days)', groups.last7Days)}
              {renderGroup('更早以前 (Older)', groups.older)}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="border-t bg-muted/10 p-3">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <div className="flex items-center gap-1">
              <span>🔒 本機瀏覽器儲存</span>
            </div>

            {sessions.length > 0 && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 gap-1 px-2 text-xs text-red-600 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/30"
                  >
                    <IconTrash className="size-3" />
                    <span>清除全部</span>
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent aria-describedby="clear-chat-description">
                  <AlertDialogHeader>
                    <AlertDialogTitle>
                      確定要清除所有對話紀錄嗎？
                    </AlertDialogTitle>
                    <AlertDialogDescription id="clear-chat-description">
                      此操作將永久刪除儲存在本機瀏覽器中的所有對話紀錄，無法復原。
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>取消</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleClearAll}
                      className="bg-red-600 text-white hover:bg-red-700"
                    >
                      確認清除
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )

  function renderGroup(title: string, groupSessions: ChatSession[]) {
    if (!groupSessions || groupSessions.length === 0) return null

    return (
      <div className="space-y-1">
        <div className="px-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          {title}
        </div>
        <div className="space-y-1">
          {groupSessions.map(session => {
            const isActive = session.id === currentChatId
            const isEditing = editingId === session.id

            return (
              <div
                key={session.id}
                role={isEditing ? undefined : 'button'}
                tabIndex={isEditing ? undefined : 0}
                onClick={() => !isEditing && handleSelect(session.id)}
                onKeyDown={e => {
                  if (!isEditing && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault()
                    handleSelect(session.id)
                  }
                }}
                className={cn(
                  'group relative flex flex-col rounded-lg border p-2.5 transition-all cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  isActive
                    ? 'border-[#17324D] bg-accent/60 dark:border-[#FFB010] dark:bg-accent/30 shadow-xs'
                    : 'border-transparent bg-background hover:border-border hover:bg-muted/50'
                )}
              >
                {isEditing ? (
                  <div
                    className="flex items-center gap-1"
                    onClick={e => e.stopPropagation()}
                  >
                    <Input
                      type="text"
                      aria-label={lang === 'zh' ? '編輯對話標題' : 'Edit chat title'}
                      value={editTitle}
                      onChange={e => setEditTitle(e.target.value)}
                      className="h-8 text-xs"
                      autoFocus
                      onCompositionStart={renameIme.onCompositionStart}
                      onCompositionEnd={renameIme.onCompositionEnd}
                      onKeyDown={e => {
                        if (e.key === 'Enter' && !renameIme.isImeEvent(e))
                          handleSaveEdit(e as any, session.id)
                        if (e.key === 'Escape') handleCancelEdit(e as any)
                      }}
                    />
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={lang === 'zh' ? '儲存標題' : 'Save title'}
                      className="size-7 text-emerald-700 dark:text-emerald-400"
                      onClick={e => handleSaveEdit(e, session.id)}
                    >
                      <IconCheck className="size-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={lang === 'zh' ? '取消編輯' : 'Cancel edit'}
                      className="size-7 text-muted-foreground"
                      onClick={handleCancelEdit}
                    >
                      <IconClose className="size-3.5" />
                    </Button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0 flex-1">
                        <IconMessage className="size-3.5 shrink-0 text-muted-foreground group-hover:text-foreground" />
                        <span className="font-semibold text-xs sm:text-sm truncate text-foreground">
                          {session.title || '無標題對話'}
                        </span>
                      </div>

                      {/* Always visible on touch & focus-within; subtle on desktop until hover */}
                      <div className="flex items-center gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity">
                        <button
                          type="button"
                          className="inline-flex size-7 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
                          aria-label={lang === 'zh' ? '複製整段對話' : 'Copy conversation'}
                          title="複製整段對話"
                          onClick={e => handleCopySession(e, session)}
                        >
                          <IconCopy className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          className="inline-flex size-7 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
                          aria-label={lang === 'zh' ? '修改名稱' : 'Rename chat'}
                          title="修改名稱"
                          onClick={e => handleStartEdit(e, session)}
                        >
                          <IconEdit className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          className="inline-flex size-7 items-center justify-center rounded text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          aria-label={lang === 'zh' ? '刪除對話' : 'Delete chat'}
                          title="刪除對話"
                          onClick={e => handleDelete(e, session.id)}
                        >
                          <IconTrash className="size-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
                      <span>
                        {formatSessionTime(
                          session.updatedAt || session.createdAt
                        )}
                      </span>
                      {session.messages && session.messages.length > 0 && (
                        <span>
                          {
                            session.messages.filter(
                              (m: any) => m.role === 'user'
                            ).length
                          }{' '}
                          輪對話
                        </span>
                      )}
                    </div>
                  </>
                )}
              </div>
            )
          })}
        </div>
      </div>
    )
  }
}
