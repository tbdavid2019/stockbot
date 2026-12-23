'use client'

import React from 'react'
import { useActions, useUIState } from '@ai-sdk/rsc'
import { UserMessage, SpinnerMessage } from './message'
import { nanoid } from 'nanoid'
import type { AI } from '@/lib/chat/actions'
import { useLocalStorage } from '@/lib/hooks/use-local-storage'
import { useUserApiKey } from '@/lib/hooks/use-user-api-key'
import { normalizeFollowupText } from '@/lib/followup-suggestions'

interface FollowupPromptsProps {
  prompts: string[]
}

export function FollowupPrompts({ prompts }: FollowupPromptsProps) {
  const { submitUserMessage } = useActions()
  const [_, setMessages] = useUIState<typeof AI>()
  const { serializedConfig } = useUserApiKey()
  const [lang] = useLocalStorage<'zh' | 'en'>('stockbot_lang', 'zh')

  if (!prompts || prompts.length === 0) return null

  const handlePromptClick = async (promptText: string) => {
    const cleanText = normalizeFollowupText(promptText)
    if (!cleanText) return

    const optimisticId = nanoid()
    const pendingId = `pending-${nanoid()}`

    // Optimistically add user message + instant thinking spinner
    setMessages(currentMessages => [
      ...currentMessages,
      {
        id: optimisticId,
        display: <UserMessage>{cleanText}</UserMessage>
      },
      {
        id: pendingId,
        display: <SpinnerMessage />
      }
    ])

    try {
      const responseMessage = await submitUserMessage(cleanText, serializedConfig)
      setMessages(currentMessages =>
        currentMessages.map(m => (m.id === pendingId ? responseMessage : m))
      )
    } catch (err) {
      console.error('Failed to submit followup message:', err)
      setMessages(currentMessages =>
        currentMessages.filter(m => m.id !== optimisticId && m.id !== pendingId)
      )
    }
  }

  return (
    <div className="mt-4 flex flex-wrap items-baseline gap-x-3.5 gap-y-2 border-t border-border/30 pt-3 text-sm text-muted-foreground">
      <div className="inline-flex shrink-0 items-center gap-1.5 font-semibold text-foreground/75">
        <span aria-hidden="true" className="text-xs">
          ↳
        </span>
        <span>{lang === 'en' ? 'Next' : '接著問'}</span>
      </div>
      <div className="flex min-w-0 flex-1 flex-wrap gap-x-3.5 gap-y-1.5">
        {prompts.map(p => {
          const displayText = normalizeFollowupText(p)
          const key = displayText.toLocaleLowerCase().replace(/\s+/g, ' ')
          return (
            <button
              key={key}
              type="button"
              onClick={() => handlePromptClick(displayText)}
              aria-label={`${lang === 'en' ? 'Ask: ' : '追問：'}${displayText}`}
              className="group inline-flex max-w-full items-center gap-1.5 rounded-md p-1 text-left text-sm leading-6 text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-foreground hover:decoration-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:opacity-70"
            >
              <span>{displayText}</span>
              <span aria-hidden="true" className="text-xs opacity-60">
                →
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
