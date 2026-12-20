'use client'

import React, { useEffect, useState } from 'react'
import { Newspaper, ExternalLink, Loader2 } from 'lucide-react'
import { formatStockSymbol } from '@/lib/utils'
import { getSafeHref } from '@/lib/cache-utils'

interface NewsItem {
  title: string
  url: string
  description: string
  publisher?: string
}

interface NativeNewsCardProps {
  symbol: string
  initialNews?: NewsItem[]
}

export function NativeStockNewsCard({ symbol, initialNews }: NativeNewsCardProps) {
  const [news, setNews] = useState<NewsItem[]>(initialNews || [])
  const [loading, setLoading] = useState(!initialNews || initialNews.length === 0)

  const formattedSymbol = formatStockSymbol(symbol)

  useEffect(() => {
    let isMounted = true
    if (initialNews && initialNews.length > 0) {
      setNews(initialNews)
      setLoading(false)
      return
    }

    async function loadNews() {
      setLoading(true)
      try {
        const query = `${symbol} 最新新聞 財報 重大動態`
        const res = await fetch(`/api/stock-news?q=${encodeURIComponent(query)}&limit=5`)
        if (res.ok) {
          const data = await res.json()
          const rawItems = Array.isArray(data?.results) ? data.results : []
          if (isMounted && rawItems.length > 0) {
            setNews(
              rawItems.map((r: any) => ({
                title: String(r.title || ''),
                url: String(r.url || ''),
                description: String(r.description || ''),
                publisher: r.publisher || '即時財經新聞'
              }))
            )
          }
        }
      } catch (err) {
        console.warn('[NativeStockNewsCard] Fetch error:', err)
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    void loadNews()
    return () => {
      isMounted = false
    }
  }, [symbol, initialNews])

  return (
    <div className="w-full rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-xs">
      <div className="flex items-center justify-between border-b border-border/70 pb-3 mb-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 items-center justify-center rounded-lg bg-accent text-accent-foreground">
            <Newspaper className="size-4" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-bold text-foreground text-sm sm:text-base">
                {formattedSymbol || symbol} 即時財經新聞與重大動態
              </h3>
              <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-accent text-accent-foreground border border-border">
                即時更新
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              透過 2MD 全網情報代理即時聚合主流財經媒體快訊
            </p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-8 space-y-2.5" role="status">
          <Loader2 className="size-5 animate-spin text-muted-foreground" aria-hidden="true" />
          <span className="text-xs sm:text-sm text-muted-foreground">正在檢索最新突發新聞與法說會指引...</span>
        </div>
      ) : news.length === 0 ? (
        <div className="p-4 rounded-xl bg-muted/40 border border-border text-xs sm:text-sm text-muted-foreground text-center">
          目前暫無近 24 小時重大快訊，請搭配上方基本面與市場情報綜合判讀。
        </div>
      ) : (
        <div className="space-y-2.5">
          {news.map((item, idx) => {
            const safeHref = getSafeHref(item.url)
            const content = (
              <>
                <div className="flex items-start justify-between gap-2 mb-1">
                  <h4 className="font-semibold text-sm text-foreground group-hover:text-secondary dark:group-hover:text-primary line-clamp-1">
                    {item.title}
                  </h4>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {item.publisher && (
                      <span className="text-xs font-mono px-2 py-0.5 rounded bg-muted text-muted-foreground">
                        {item.publisher}
                      </span>
                    )}
                    {safeHref && (
                      <ExternalLink className="size-3.5 text-muted-foreground opacity-70 group-hover:opacity-100" aria-hidden="true" />
                    )}
                  </div>
                </div>
                {item.description && (
                  <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2 leading-relaxed">
                    {item.description}
                  </p>
                )}
              </>
            )

            return safeHref ? (
              <a
                key={`${safeHref}-${idx}`}
                href={safeHref}
                target="_blank"
                rel="noopener noreferrer"
                className="group block rounded-xl border border-border/80 bg-background/60 p-3 transition hover:border-foreground/35 hover:bg-background"
              >
                {content}
              </a>
            ) : (
              <div
                key={`news-${idx}`}
                className="group block rounded-xl border border-border/80 bg-background/60 p-3"
              >
                {content}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default NativeStockNewsCard
