'use client'

import { cn } from '@/lib/utils'
import { ChatList } from '@/components/chat-list'
import { ChatPanel } from '@/components/chat-panel'
import { EmptyScreen } from '@/components/empty-screen'
import { useEffect, useState, useRef } from 'react'
import { useUIState, useAIState } from '@ai-sdk/rsc'
import { Message, Session } from '@/lib/types'
import { usePathname, useRouter } from 'next/navigation'
import { useScrollAnchor } from '@/lib/hooks/use-scroll-anchor'
import { toast } from 'sonner'
import { TickerTape } from '@/components/tradingview/ticker-tape'
import { MissingApiKeyBanner } from '@/components/missing-api-key-banner'
import {
  getChatSession,
  saveChatSession,
  deriveChatTitle,
  createUIStateFromStoredMessages,
  CHAT_SELECT_EVENT,
  CHAT_NEW_EVENT,
  CHAT_SAVE_EVENT,
  CHAT_ACTIVE_STATE_EVENT
} from '@/lib/chat-history'
import { nanoid } from 'nanoid'

export interface ChatProps extends React.ComponentProps<'div'> {
  initialMessages?: Message[]
  id?: string
  session?: Session
  missingKeys: string[]
}

export function Chat({ id, className, session, missingKeys }: ChatProps) {
  const router = useRouter()
  const path = usePathname()
  const [input, setInput] = useState('')
  const [messages, setMessages] = useUIState()
  const [aiState, setAIState] = useAIState()
  const [wideMode, setWideMode] = useState(true)
  const currentChatIdRef = useRef<string>(id || nanoid())
  const aiStateRef = useRef(aiState)
  const messagesCountRef = useRef(0)

  aiStateRef.current = aiState
  messagesCountRef.current = messages.length

  useEffect(() => {
    const syncLayoutMode = () => {
      setWideMode(localStorage.getItem('stockbot_layout_mode') !== '"narrow"')
    }

    syncLayoutMode()
    window.addEventListener('stockbot-layout-change', syncLayoutMode)
    window.addEventListener('local-storage-change', syncLayoutMode)

    return () => {
      window.removeEventListener('stockbot-layout-change', syncLayoutMode)
      window.removeEventListener('local-storage-change', syncLayoutMode)
    }
  }, [])

  // 1. Clean ephemeral session on mount (never auto-hydrate stale sessions unless explicitly loaded)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      if (window.location.pathname.startsWith('/chat/')) {
        window.history.replaceState({}, '', '/')
      }

      const params = new URLSearchParams(window.location.search)
      const q = params.get('q')
      if (q && q.trim()) {
        setInput(q.trim())
        window.history.replaceState({}, '', window.location.pathname)
      }
    }
  }, [])

  // 2. Notify header whether there is an active conversation that can be explicitly saved
  useEffect(() => {
    if (typeof window === 'undefined') return
    window.dispatchEvent(
      new CustomEvent(CHAT_ACTIVE_STATE_EVENT, {
        detail: { hasMessages: messages.length > 0 }
      })
    )
  }, [messages.length])

  const { messagesRef, scrollRef, visibilityRef, isAtBottom, scrollToBottom } =
    useScrollAnchor()

  // 3. Listen to select-chat, explicit save-chat, and instant new-chat reset events
  useEffect(() => {
    const handleSelectChat = (e: any) => {
      const selectedId = e.detail?.id
      if (!selectedId) return
      currentChatIdRef.current = selectedId
      const target = getChatSession(selectedId)
      if (target) {
        setAIState({
          chatId: target.id,
          messages: target.messages || []
        })
        setMessages(createUIStateFromStoredMessages(target.messages || []))
      }
    }

    const handleSaveChat = () => {
      const currentMessages = aiStateRef.current?.messages || []
      if (currentMessages.length === 0 && messagesCountRef.current === 0) {
        toast.info('目前沒有可保存的對話內容')
        return
      }
      const activeId = aiStateRef.current?.chatId || currentChatIdRef.current
      const existing = getChatSession(activeId)
      const title = existing?.title || deriveChatTitle(currentMessages)
      saveChatSession({
        id: activeId,
        title,
        createdAt: existing?.createdAt || Date.now(),
        updatedAt: Date.now(),
        messages: currentMessages
      })
      toast.success('已保存目前對話至歷史紀錄')
    }

    const handleNewChat = () => {
      const newId = nanoid()
      currentChatIdRef.current = newId
      setInput('')
      setMessages([])
      setAIState({
        chatId: newId,
        messages: []
      })
      if (typeof window !== 'undefined') {
        if (window.location.pathname !== '/' || window.location.search) {
          window.history.replaceState({}, '', '/')
        }
        window.scrollTo({ top: 0 })
      }
      if (scrollRef.current) {
        scrollRef.current.scrollTop = 0
      }
    }

    window.addEventListener(CHAT_SELECT_EVENT, handleSelectChat)
    window.addEventListener(CHAT_SAVE_EVENT, handleSaveChat)
    window.addEventListener(CHAT_NEW_EVENT, handleNewChat)

    return () => {
      window.removeEventListener(CHAT_SELECT_EVENT, handleSelectChat)
      window.removeEventListener(CHAT_SAVE_EVENT, handleSaveChat)
      window.removeEventListener(CHAT_NEW_EVENT, handleNewChat)
    }
  }, [setAIState, setMessages, scrollRef])

  // 4. Missing API keys toast
  useEffect(() => {
    missingKeys.map(key => {
      toast.error(`Missing ${key} environment variable!`)
    })
  }, [missingKeys])

  return (
    <div
      className="group min-w-0 w-full overflow-auto overflow-x-hidden pl-0 peer-[[data-state=open]]:lg:pl-[250px] peer-[[data-state=open]]:xl:pl-[300px]"
      ref={scrollRef}
    >
      <TickerTape />
      {messages.length > 0 && <MissingApiKeyBanner missingKeys={missingKeys} />}

      <div
        className={cn(
          messages.length ? 'pb-[200px] pt-4 md:pt-6' : 'pb-[160px] pt-0',
          className
        )}
        ref={messagesRef}
      >
        {messages.length ? (
          <ChatList
            messages={messages}
            isShared={false}
            session={session}
            wide={wideMode}
          />
        ) : (
          <EmptyScreen wide={wideMode} />
        )}
        <div className="w-full h-px" ref={visibilityRef} />
      </div>
      <ChatPanel
        id={aiState?.chatId || currentChatIdRef.current}
        input={input}
        setInput={setInput}
        isAtBottom={isAtBottom}
        scrollToBottom={scrollToBottom}
        wide={wideMode}
      />
    </div>
  )
}
