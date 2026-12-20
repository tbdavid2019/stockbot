'use client'

import React from 'react'
import { Globe, ExternalLink, ChevronDown, AlertTriangle } from 'lucide-react'
import type { TwoMDResultItem } from '@/lib/2md'
import { getSafeHref } from '@/lib/cache-utils'

export function WebSearchResults({
  query,
  results
}: {
  query: string
  results: TwoMDResultItem[]
}) {
  if (!results || results.length === 0) {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-border bg-card p-5 text-sm sm:text-base text-muted-foreground shadow-xs">
        <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
        <span>2MD 搜尋模組未能找到關於「{query}」的最新即時資訊。</span>
      </div>
    )
  }

  return (
    <details className="group rounded-2xl border border-border bg-card shadow-xs">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 sm:p-5 text-base font-bold text-foreground [&::-webkit-details-marker]:hidden">
        <span className="flex min-w-0 items-center gap-2.5">
          <Globe className="size-5 shrink-0 text-secondary dark:text-primary" aria-hidden="true" />
          <span className="truncate">即時連網研究來源</span>
          <span className="shrink-0 rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-foreground border border-border">
            {results.length} 筆
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1 text-xs sm:text-sm font-normal text-muted-foreground">
          <span className="group-open:hidden">展開來源</span>
          <span className="hidden group-open:inline">收合來源</span>
          <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden="true" />
        </span>
      </summary>

      <div className="space-y-3 border-t border-border px-4 pb-4 pt-3 sm:px-5 sm:pb-5">
        <p className="line-clamp-2 text-xs sm:text-sm text-muted-foreground font-mono">
          搜尋關鍵字：{query}
        </p>
        <div className="space-y-3">
          {results.map((item, idx) => {
            const safeHref = getSafeHref(item.url)
            return (
              <div
                key={`${item.url}-${idx}`}
                className="group/result rounded-xl border border-border/70 bg-background/60 p-3.5 sm:p-4 transition-colors hover:border-foreground/35 hover:bg-background"
              >
                {safeHref ? (
                  <a
                    href={safeHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-start justify-between gap-2 text-sm sm:text-base font-semibold text-secondary hover:underline dark:text-primary"
                  >
                    <span>
                      {idx + 1}. {item.title}
                    </span>
                    <ExternalLink
                      className="mt-1 size-4 shrink-0 opacity-70 transition-opacity group-hover/result:opacity-100"
                      aria-hidden="true"
                    />
                  </a>
                ) : (
                  <div className="text-sm sm:text-base font-semibold text-foreground">
                    {idx + 1}. {item.title}
                  </div>
                )}
                {item.description && (
                  <p className="mt-1.5 line-clamp-3 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    {item.description}
                  </p>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </details>
  )
}
