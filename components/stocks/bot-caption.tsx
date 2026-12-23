'use client'

import React from 'react'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import { MemoizedReactMarkdown } from '@/components/markdown'
import { CodeBlock } from '@/components/ui/codeblock'
import { FollowupPrompts } from './followup-prompts'
import { CopyButton } from '@/components/copy-button'
import { parseCaptionWithFollowups } from '@/lib/followup-suggestions'

interface BotCaptionProps {
  content: string
}

export function BotCaption({ content }: BotCaptionProps) {
  if (!content) return null

  const { mainText, suggestions } = parseCaptionWithFollowups(content)

  return (
    <div className="mt-4 space-y-3 border-t border-border/40 pt-3.5 text-[15px] sm:text-base leading-7 text-foreground">
      {mainText && (
        <div className="relative group/caption">
          <MemoizedReactMarkdown
            className="prose prose-base max-w-none break-words dark:prose-invert prose-p:text-[15px] sm:prose-p:text-base prose-p:leading-7 prose-li:text-[15px] sm:prose-li:text-base prose-li:leading-7 prose-pre:p-0 prose-headings:font-bold prose-headings:text-foreground prose-h2:text-lg prose-h2:mt-4 prose-h2:mb-2 prose-h3:text-base prose-h3:mt-3.5 prose-h3:mb-1.5 prose-ul:my-2.5 prose-li:my-1 text-[15px] sm:text-base w-full"
            remarkPlugins={[remarkGfm, remarkMath]}
            components={{
              p({ children }) {
                return (
                  <p className="mb-3 last:mb-0 leading-7">{children}</p>
                )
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
            {mainText}
          </MemoizedReactMarkdown>
          <div className="mt-2.5 flex items-center justify-end">
            <CopyButton
              value={mainText}
              showLabel
              label="複製文字"
              copiedLabel="已複製"
            />
          </div>
        </div>
      )}
      {suggestions.length > 0 && <FollowupPrompts prompts={suggestions} />}
    </div>
  )
}
