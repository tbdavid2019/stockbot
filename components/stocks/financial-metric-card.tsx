import type { TwoMDResultItem } from '@/lib/2md'

interface FinancialMetricCardProps {
  symbol: string
  question: string
  sources?: TwoMDResultItem[]
  loading?: boolean
}

export function FinancialMetricCard({
  symbol,
  question,
  sources = [],
  loading = false
}: FinancialMetricCardProps) {
  return (
    <section className="w-full rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-zinc-950 sm:p-6">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="break-words text-lg font-bold text-slate-900 dark:text-slate-100 sm:text-2xl tracking-tight">
            {symbol} · {question}
          </h3>
        </div>
      </header>

      {loading ? (
        <div className="mt-4 h-12 rounded-xl bg-muted/40 flex items-center px-3.5 text-xs sm:text-sm text-muted-foreground">
          載入中...
        </div>
      ) : sources.length > 0 ? (
        <div className="mt-4 border-t border-slate-100 pt-3.5 dark:border-slate-800 space-y-1.5">
          {sources.slice(0, 3).map((source, index) => (
            <a
              key={`${source.url}-${index}`}
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs sm:text-sm text-foreground/90 transition-colors hover:bg-muted/60"
            >
              <span className="truncate">{index + 1}. {source.title}</span>
              <span className="shrink-0 text-muted-foreground group-hover:translate-x-0.5 transition-transform" aria-hidden="true">›</span>
            </a>
          ))}
        </div>
      ) : null}
    </section>
  )
}
