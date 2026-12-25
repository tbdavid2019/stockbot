'use client'

import * as React from 'react'
import type { EarningsCallDashboardResult } from '@/lib/quant/earnings-call'
import { computeConferenceStatus } from '@/lib/quant/earnings-call'
import { EarningsCallCard } from '@/components/stocks/earnings-call-card'
import { useLocalStorage } from '@/lib/hooks/use-local-storage'
import Link from 'next/link'
import { ArrowLeft, Radio, Calendar, CheckCircle2 } from 'lucide-react'

const DEFAULT_DASHBOARD: EarningsCallDashboardResult = {
  asOfDate: '即時',
  marketFilter: 'ALL',
  totalCount: 0,
  liveAndToday: [],
  upcoming: [],
  replays: [],
  all: [],
  source: 'BigGo Finance / MOPS / TWSE / TPEX / Yahoo Finance / Corporate IR'
}

export function EarningsCallOverview({ initialData }: { initialData?: EarningsCallDashboardResult }) {
  const [lang] = useLocalStorage<'zh' | 'en'>('stockbot_lang', 'zh')
  const [dashboardData, setDashboardData] = React.useState<EarningsCallDashboardResult>(
    initialData || DEFAULT_DASHBOARD
  )

  React.useEffect(() => {
    if (initialData && (initialData.all?.length || 0) > (dashboardData.all?.length || 0)) {
      setDashboardData(initialData)
    }
  }, [initialData, dashboardData.all?.length])

  const safeData = dashboardData
  const [userTimezone, setUserTimezone] = React.useState<string>('Asia/Taipei')
  const [nowTime, setNowTime] = React.useState<number>(Date.now())

  React.useEffect(() => {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
      if (tz) setUserTimezone(tz)
    } catch {
      // fallback
    }

    const timer = setInterval(() => {
      setNowTime(Date.now())
    }, 30_000)
    return () => clearInterval(timer)
  }, [])

  const { totalCount, liveCount, upcomingCount, replayCount } = React.useMemo(() => {
    const pool = safeData.all || []
    const nowDate = new Date(nowTime)
    let live = 0
    let upcoming = 0
    let replay = 0
    for (const item of pool) {
      const st = computeConferenceStatus(
        item.conferenceDate,
        item.timezone,
        item.conferenceTime,
        nowDate,
        userTimezone
      )
      if (st === 'live' || st === 'today') live++
      else if (st === 'upcoming') upcoming++
      else if (st === 'replay') replay++
    }
    return {
      totalCount: pool.length,
      liveCount: live,
      upcomingCount: upcoming,
      replayCount: replay
    }
  }, [safeData.all, nowTime, userTimezone])

  return (
    <div className="min-h-screen bg-muted/20 pb-20 pt-4 sm:pt-6">
      <div className="mx-auto max-w-7xl px-3 sm:px-6">
        {/* Navigation & Breadcrumb */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-sm font-semibold text-foreground shadow-2xs hover:bg-muted transition-colors"
          >
            <ArrowLeft className="size-4 text-muted-foreground" />
            <span>{lang === 'zh' ? '返回智慧聊天室' : 'Back to Chat'}</span>
          </Link>

          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Link href="/" className="hover:underline">888 StockBot</Link>
            <span>/</span>
            <span className="font-semibold text-foreground">
              {lang === 'zh' ? '法人說明會總覽' : 'Earnings Calls Dashboard'}
            </span>
          </div>
        </div>

        <div className="mb-5 rounded-2xl border border-border/80 bg-card p-5 sm:p-6 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                {lang === 'zh' ? '全球法人說明會' : 'Global Corporate Earnings Calls'}
              </h1>
              <p className="mt-1 text-xs sm:text-sm font-mono text-muted-foreground">
                {lang === 'zh' ? `基準日：${safeData.asOfDate}` : `As of: ${safeData.asOfDate}`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground shrink-0">
              <span>{lang === 'zh' ? `今日 ${liveCount}` : `Today ${liveCount}`}</span>
              <span>·</span>
              <span>{lang === 'zh' ? `即將 ${upcomingCount}` : `Upcoming ${upcomingCount}`}</span>
              <span>·</span>
              <span>{lang === 'zh' ? `回放 ${replayCount}` : `Replays ${replayCount}`}</span>
              <span>·</span>
              <span className="font-semibold text-foreground">{lang === 'zh' ? `共 ${totalCount} 場` : `Total ${totalCount}`}</span>
            </div>
          </div>
        </div>

        {/* Main Earnings Call Card Component (Rendered Standalone) */}
        <EarningsCallCard data={safeData} onDataLoaded={setDashboardData} standalone />
      </div>
    </div>
  )
}
