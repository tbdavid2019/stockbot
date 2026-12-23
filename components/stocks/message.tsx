'use client'

import * as React from 'react'
import { StockbotLogo } from '@/components/stockbot-logo'
import { IconUser } from '@/components/ui/icons'
import { cn } from '@/lib/utils'
import { spinner } from './spinner'
import { CodeBlock } from '../ui/codeblock'
import { MemoizedReactMarkdown } from '../markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import { StreamableValue } from '@ai-sdk/rsc'
import { useStreamableText } from '@/lib/hooks/use-streamable-text'
import { FollowupPrompts } from './followup-prompts'
import { parseCaptionWithFollowups } from '@/lib/followup-suggestions'
import { CopyButton } from '@/components/copy-button'

// Different types of message bubbles.

export function UserMessage({ children }: { children: React.ReactNode }) {
  const textContent = typeof children === 'string' ? children : ''

  return (
    <div className="group relative flex items-start md:-ml-12 w-full min-w-0">
      <div className="flex size-[22px] sm:size-[25px] shrink-0 select-none items-center justify-center rounded-md border bg-background shadow-xs mt-0.5">
        <IconUser />
      </div>
      <div className="ml-2.5 sm:ml-4 flex-1 min-w-0 space-y-2 overflow-hidden pl-0 sm:pl-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0 break-words text-[15px] sm:text-base font-medium leading-7">{children}</div>
          {textContent && (
            <CopyButton
              value={textContent}
              className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity shrink-0"
            />
          )}
        </div>
      </div>
    </div>
  )
}

export function BotMessage({
  content,
  className
}: {
  content: string | StreamableValue<string>
  className?: string
}) {
  const text = useStreamableText(content)

  const { mainText, suggestions } = parseCaptionWithFollowups(text)

  const displayText = mainText || text

  return (
    <div className={cn('group relative flex items-start md:-ml-12 w-full min-w-0', className)}>
      <div className="flex size-[22px] sm:size-[25px] shrink-0 select-none items-center justify-center overflow-hidden rounded-md mt-0.5">
        <StockbotLogo className="size-[22px] sm:size-[25px]" />
      </div>
      <div className="ml-2.5 sm:ml-4 flex-1 min-w-0 space-y-2 overflow-hidden px-0 sm:px-1">
        <div className="relative group/botmsg min-w-0">
          <MemoizedReactMarkdown
            className="prose prose-base max-w-none break-words dark:prose-invert prose-p:text-[15px] sm:prose-p:text-base prose-p:leading-7 prose-li:text-[15px] sm:prose-li:text-base prose-li:leading-7 prose-pre:p-0 w-full text-[15px] sm:text-base leading-7"
            remarkPlugins={[remarkGfm, remarkMath]}
            components={{
              p({ children }) {
                return <p className="mb-3 last:mb-0 leading-7">{children}</p>
              },
              code({ node, inline, className, children, ...props }) {
                const childList = React.Children.toArray(children)
                if (childList.length > 0 && childList[0] === '▍') {
                  return (
                    <span className="mt-1 animate-pulse cursor-default">
                      ▍
                    </span>
                  )
                }

                const cleanChildren = childList.map(child =>
                  typeof child === 'string' ? child.replace('`▍`', '▍') : child
                )

                const match = /language-(\w+)/.exec(className || '')

                if (inline) {
                  return (
                    <code className={className} {...props}>
                      {cleanChildren}
                    </code>
                  )
                }

                const codeValue = String(children).replace(/\n$/, '')
                const langKey = (match && match[1]) || 'text'
                return (
                  <CodeBlock
                    key={`${langKey}-${codeValue.length}-${codeValue.slice(0, 16)}`}
                    language={(match && match[1]) || ''}
                    value={codeValue}
                    {...props}
                  />
                )
              }
            }}
          >
            {displayText}
          </MemoizedReactMarkdown>
          {displayText && (
            <div className="mt-2.5 flex items-center justify-end">
              <CopyButton
                value={displayText}
                showLabel
                label="複製文字"
                copiedLabel="已複製"
              />
            </div>
          )}
        </div>
        {suggestions.length > 0 && <FollowupPrompts prompts={suggestions} />}
      </div>
    </div>
  )
}

export function BotCard({
  children,
  showAvatar = true
}: {
  children: React.ReactNode
  showAvatar?: boolean
}) {
  return (
    <div className="group relative flex items-start md:-ml-12 w-full min-w-0">
      <div
        className={cn(
          'size-[22px] sm:size-[25px] shrink-0 select-none items-center justify-center overflow-hidden rounded-md mt-0.5',
          showAvatar ? 'flex' : 'hidden sm:flex sm:invisible'
        )}
      >
        <StockbotLogo className="size-[22px] sm:size-[25px]" />
      </div>
      <div
        className={cn(
          'flex-1 min-w-0 w-full overflow-hidden',
          showAvatar ? 'ml-2.5 sm:ml-4 pl-0 sm:pl-2' : 'ml-0 sm:ml-4 pl-0 sm:pl-2'
        )}
      >
        {children}
      </div>
    </div>
  )
}

export function SystemMessage({ children }: { children: React.ReactNode }) {
  return (
    <div
      className={
        'mt-2 flex items-center justify-center gap-2 text-xs text-gray-500 w-full'
      }
    >
      <div className={'max-w-[600px] flex-initial p-2 text-center'}>{children}</div>
    </div>
  )
}

export function SpinnerMessage() {
  return (
    <div
      className="group relative flex items-start md:-ml-12 w-full min-w-0"
      role="status"
      aria-live="polite"
    >
      <div className="flex size-[22px] sm:size-[25px] shrink-0 select-none items-center justify-center overflow-hidden rounded-md mt-0.5">
        <StockbotLogo className="size-[22px] sm:size-[25px] animate-pulse" />
      </div>
      <div className="ml-2.5 sm:ml-4 flex-1 min-w-0 space-y-2.5 px-0 sm:px-1">
        <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
          {spinner}
          <span>正在即時檢索數據與 AI 分析中...</span>
        </div>
        <div className="max-w-xl space-y-2 rounded-xl border border-border/60 bg-card/70 p-3.5 shadow-2xs">
          <div className="h-3 w-2/5 animate-pulse rounded bg-muted" />
          <div className="h-3 w-4/5 animate-pulse rounded bg-muted/80" />
          <div className="h-3 w-3/5 animate-pulse rounded bg-muted/60" />
        </div>
      </div>
    </div>
  )
}
