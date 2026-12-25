'use client'

import * as React from 'react'
import { useLocalStorage } from '@/lib/hooks/use-local-storage'
import { useActions, useUIState } from '@ai-sdk/rsc'
import type { AI } from '@/lib/chat/actions'
import { nanoid } from 'nanoid'
import { UserMessage, SpinnerMessage } from './stocks/message'
import { useUserApiKey } from '@/lib/hooks/use-user-api-key'
import Link from 'next/link'

import {
  Radio,
  Calendar,
  BarChart3,
  RotateCw
} from 'lucide-react'

interface ExampleMessage {
  heading: string
  subheading: string
  message: string
}

const promptLabelsZh = [
  '近期台股/美股法人說明會與簡報',
  '今晚重大總經與即時日曆',
  '盤前美股期指與跨資產風向',
  '非農就業與央行政策時程',
  '今天想先看哪個市場？',
  '挑一張卡，直接問！',
  '盤前先掃一輪？',
  '從行情到財報，隨手挑一題',
  '今日市場靈感，換你出題'
]

const promptLabelsEn = [
  'Corporate Earnings Calls & Webcasts',
  'Global Economic Calendar Tonight',
  'US Pre-Market Futures & Macro Radar',
  'NFP & Central Bank Decisions',
  'What should we check first?',
  'Pick a card and ask away!',
  'Ready for a market scan?',
  'From price action to financials',
  'Market inspiration for today'
]

const promptModesZh = [
  '法說日程',
  '總經日曆',
  '盤前風向',
  '隨機靈感',
  '市場雷達',
  '深度拆解',
  '快問快答'
]
const promptModesEn = [
  'Earnings Calls',
  'Macro Calendar',
  'Pre-market Scan',
  'Random picks',
  'Market radar',
  'Deep dive',
  'Quick scan'
]

const DEFAULT_FEATURED_ZH: ExampleMessage[] = [
  {
    heading: '近期台股/美股法人說明會 (Earnings Calls)',
    subheading: '即時掌握台積電、聯發科、輝達法說日程、影音直播與簡報下載',
    message: '近期台股與美股有哪些法人說明會？'
  },
  {
    heading: '今晚有什麼重大總經數據？',
    subheading: '即時掌握非農 (NFP)、CPI、PMI、零售銷售與央行決議時程',
    message: '今晚有什麼重大總經數據？'
  },
  {
    heading: '美股盤前期貨與經濟日曆',
    subheading: '美股三大期指盤前行情、恐慌指數 VIX 與跨資產風向',
    message: '美股盤前期貨與經濟日曆'
  }
]

const DEFAULT_FEATURED_EN: ExampleMessage[] = [
  {
    heading: 'Corporate Earnings Calls & Webcasts',
    subheading: 'Live earnings conference calendar, guidance highlights & slide deck downloads',
    message: 'Show me upcoming corporate earnings calls and investor conferences'
  },
  {
    heading: 'Key Economic Events Tonight',
    subheading: 'Live global economic calendar, CPI, NFP & central bank policy',
    message: 'What are the key global economic events and data releases tonight?'
  },
  {
    heading: 'US Pre-Market Futures & Macro Calendar',
    subheading: 'Live S&P, Nasdaq futures and Risk-On / Risk-Off sentiment',
    message: 'Show me US pre-market futures and economic calendar'
  }
]

const DEFAULT_PROMPTS_ZH: ExampleMessage[] = [
  ...DEFAULT_FEATURED_ZH,
  {
    heading: '台灣50 季線支撐回調排行',
    subheading: 'Stockdata 量化篩選回測季線具支撐潛力標的',
    message: '幫我查 Stockdata 台灣50 的季線支撐回調（ma-pullback）排行'
  },
  {
    heading: 'AI 三模型同步看漲排行',
    subheading: 'TimesFM / Timestral / MOIRAI-2 / Chronos-2 / Kronos 多模型共識',
    message: '幫我查 Stockdata 的 tri-bullish 三模型同步看漲排行'
  },
  {
    heading: 'TimesFM 3.0 時序模型看漲排行',
    subheading: 'Google TimesFM 基礎模型最新看漲潛力股',
    message: '幫我查 Stockdata 的 timesfm-bullish 看漲排行'
  },
  {
    heading: 'Timestral 時序模型看漲排行',
    subheading: 'Timestral 基礎模型最新看漲潛力股',
    message: '幫我查 Stockdata 的 timestral-bullish 看漲排行'
  },
  {
    heading: 'MOIRAI-2 時序模型看漲排行',
    subheading: 'Salesforce MOIRAI-2 基礎模型最新看漲潛力股',
    message: '幫我查 Stockdata 的 moirai-bullish 看漲排行'
  },
  {
    heading: 'Chronos-2 時序模型看漲排行',
    subheading: 'Amazon Chronos-2 基礎模型最新看漲潛力股',
    message: '幫我查 Stockdata 的 chronos2-bullish 看漲排行'
  },
  {
    heading: 'Kronos 時序模型看漲排行',
    subheading: 'Kronos K 線基礎模型最新看漲潛力股',
    message: '幫我查 Stockdata 的 kronos-bullish 看漲排行'
  },
  {
    heading: 'Regime 共識排行與建議曝險',
    subheading: '依當前市場 Regime 動態加權之多模型共識與建議持股水位',
    message: '幫我查 Stockdata 的 regime-consensus 共識排行'
  },
  {
    heading: '16 位投資大師圓桌會議：台積電 (2330)',
    subheading: '巴菲特、蒙格、木頭姐等 16 位大師結合量化與 K 線形態辯論',
    message: '請用 16 位投資大師和圓桌會議分析 2330 台積電'
  },
  {
    heading: '台積電 (2330) 最新新聞與法說重點',
    subheading: '即時彙整重大財經消息、法說會簡報與指引',
    message: '幫我搜尋 2330 台積電最新財經新聞與法說會重點'
  },
  {
    heading: '原油、黃金期貨與美元台幣、美債 ETF',
    subheading: '一次看 CL=F、GC=F、TWD=X 與 00679B 跨資產動態',
    message: '幫我看 CL=F 原油期貨、GC=F 黃金期貨、TWD=X 美元台幣，還有 00679B 的走勢與資訊'
  },
  {
    heading: '市場宏觀風險 Regime 與建議曝險',
    subheading: '查看 VIX、總經狀態與系統建議持股水位',
    message: '幫我查 Stockdata 目前的市場宏觀風險 regime 與建議曝險'
  },
  {
    heading: '台積電 (2330) 法人說明會日程與簡報',
    subheading: '查看法說會官方簡報 (PDF)、影音直播與經營層指引',
    message: '查詢台積電 (2330) 最近的法人說明會與簡報'
  },
  {
    heading: '台積電 (2330) 即時股價',
    subheading: '查詢現價行情與即時跳動點位',
    message: '台積電 2330 目前股價是多少？'
  },
  {
    heading: '台積電 (2330) 最新財務數據',
    subheading: '查看營收、毛利、本益比與估值狀況',
    message: '請整理台積電 (2330) 最新財務數據與估值'
  },
  {
    heading: '鴻海 (2317) 走勢診斷',
    subheading: '用波段、均線與成交量拆解走勢',
    message: '請分析鴻海 (2317) 目前的趨勢、量價與支撐壓力'
  },
  {
    heading: '聯發科 (2454) 供應鏈地圖',
    subheading: '找出上下游與同產業連動標的',
    message: '請整理聯發科 (2454) 的供應鏈與相關概念股'
  },
  {
    heading: '今日台股大盤市場概況',
    subheading: '查看加權指數、成交量與強弱勢類股',
    message: '今天台股表現如何？市場概況總覽'
  },
  {
    heading: 'NVDA 股票走勢圖',
    subheading: '顯示即時走勢與技術線圖',
    message: '幫我顯示 NVDA 的股票走勢圖表'
  },
  {
    heading: 'Apple (AAPL) 大師觀點',
    subheading: '多位投資大師圓桌分析',
    message: '請用多位投資大師分析股票代號 AAPL（Apple）的投資價值'
  },
  {
    heading: '今日美股市場板塊熱力圖',
    subheading: '查看 S&P 500 各產業漲跌與板塊輪動',
    message: '幫我顯示美股市場熱力圖'
  }
]

const DEFAULT_PROMPTS_EN: ExampleMessage[] = [
  ...DEFAULT_FEATURED_EN,
  {
    heading: 'Taiwan 50 MA-Pullback Quant Ranking',
    subheading: 'Stockdata quarterly moving-average support pullback picks',
    message: 'Show me Stockdata Taiwan 50 ma-pullback ranking'
  },
  {
    heading: 'Tri-Bullish Multi-Model Consensus',
    subheading: 'Consensus bullish picks across 5 time-series foundation models',
    message: 'Show me Stockdata tri-bullish consensus ranking'
  },
  {
    heading: 'TimesFM 3.0 Bullish Ranking',
    subheading: 'Top bullish candidates from Google TimesFM',
    message: 'Show me Stockdata timesfm-bullish ranking'
  },
  {
    heading: 'Timestral Bullish Ranking',
    subheading: 'Top bullish candidates from Timestral foundation model',
    message: 'Show me Stockdata timestral-bullish ranking'
  },
  {
    heading: 'MOIRAI-2 Bullish Ranking',
    subheading: 'Top bullish candidates from Salesforce MOIRAI-2',
    message: 'Show me Stockdata moirai-bullish ranking'
  },
  {
    heading: 'Chronos-2 Bullish Ranking',
    subheading: 'Top bullish candidates from Amazon Chronos-2',
    message: 'Show me Stockdata chronos2-bullish ranking'
  },
  {
    heading: 'Kronos Bullish Ranking',
    subheading: 'Top bullish candidates from Kronos candlestick foundation model',
    message: 'Show me Stockdata kronos-bullish ranking'
  },
  {
    heading: 'Regime-Consensus Quant Ranking',
    subheading: 'Regime-weighted multi-model consensus leaderboard',
    message: 'Show me Stockdata regime-consensus ranking'
  },
  {
    heading: '16 Legend Investors Roundtable: TSMC (2330)',
    subheading: 'Buffett, Munger, Cathie Wood & quant models debate TSMC',
    message: 'Run the 16 legend investors roundtable analysis for TSMC (2330)'
  },
  {
    heading: 'Crude Oil, Gold Futures, USD/TWD & Bond ETF',
    subheading: 'Cross-asset check for CL=F, GC=F, TWD=X and 00679B',
    message: 'Check trends and market info for CL=F crude oil, GC=F gold, TWD=X FX, and 00679B'
  },
  {
    heading: 'Macro Risk Regime & Suggested Exposure',
    subheading: 'VIX regime, market state and systematic exposure guidance',
    message: 'Show me Stockdata current macro risk regime and suggested exposure'
  },
  {
    heading: 'TSMC (2330) current price',
    subheading: 'Live quote and market context',
    message: 'What is the current price of TSMC (2330)?'
  },
  {
    heading: 'TSMC (2330) latest financials',
    subheading: 'Revenue, earnings and valuation',
    message: 'Summarize the latest financials and valuation for TSMC (2330)'
  },
  {
    heading: 'Hon Hai (2317) technical check',
    subheading: 'Trend, volume, support and resistance',
    message: 'Analyze the trend, volume, support and resistance for Hon Hai (2317)'
  },
  {
    heading: 'Taiwan & Global market overview',
    subheading: 'TAIEX index trends, turnover and key sector drivers',
    message: 'How is the Taiwan stock market performing today? Market overview'
  },
  {
    heading: 'NVDA stock chart',
    subheading: 'Interactive price action and trends',
    message: 'Show me a stock chart for NVDA'
  },
  {
    heading: 'Apple (AAPL) investor view',
    subheading: 'Multi-analyst investment perspective',
    message: 'Give me a multi-analyst investment view of ticker AAPL (Apple)'
  },
  {
    heading: 'US sector performance heatmap',
    subheading: 'S&P 500 industry heatmap and sector rotation',
    message: 'Show me the US stock market heatmap'
  }
]

function shufflePrompts(
  prompts: ExampleMessage[],
  previousPrompts: ExampleMessage[] = [],
  featured: ExampleMessage[] = []
) {
  // Always guarantee the Earnings Call card is pinned at slot 0
  const earningsCallPrompt =
    featured.find(f => /法說|earnings\s*call/i.test(`${f.heading} ${f.message}`)) ||
    prompts.find(p => /法說|earnings\s*call/i.test(`${p.heading} ${p.message}`))

  // Select 1 distinct macro prompt (excluding earnings calls)
  const macroPool = featured.filter(
    f => !/法說|earnings\s*call/i.test(`${f.heading} ${f.message}`)
  )
  const shuffledMacro = [...macroPool].sort(() => 0.5 - Math.random())
  const macroPrompt = shuffledMacro[0]

  const featuredBatch: ExampleMessage[] = []
  if (earningsCallPrompt) {
    featuredBatch.push(earningsCallPrompt)
  }
  if (macroPrompt && !featuredBatch.some(f => f.message === macroPrompt.message)) {
    featuredBatch.push(macroPrompt)
  }

  const pool = prompts.filter(
    p => !featuredBatch.some(f => f.message === p.message)
  )

  const makeBatch = () => {
    const shuffled = [...pool]
    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1))
      const currentPrompt = shuffled[index]
      shuffled[index] = shuffled[swapIndex]
      shuffled[swapIndex] = currentPrompt
    }
    const needed = Math.max(0, 6 - featuredBatch.length)
    return [...featuredBatch, ...shuffled.slice(0, needed)]
  }

  let nextBatch = makeBatch()
  let attempts = 0
  while (
    pool.length > 6 &&
    previousPrompts.length > 0 &&
    nextBatch.every(prompt =>
      previousPrompts.some(previous => previous.message === prompt.message)
    ) &&
    attempts < 8
  ) {
    nextBatch = makeBatch()
    attempts += 1
  }
  return nextBatch
}

export function EmptyScreen({ wide = false }: { wide?: boolean }) {
  const [lang] = useLocalStorage<'zh' | 'en'>('stockbot_lang', 'zh')
  const { submitUserMessage } = useActions()
  const [_, setMessages] = useUIState<typeof AI>()
  const { serializedConfig } = useUserApiKey()

  const [cachedPromptsZh, setCachedPromptsZh] =
    React.useState<ExampleMessage[]>(DEFAULT_PROMPTS_ZH)
  const [cachedPromptsEn, setCachedPromptsEn] =
    React.useState<ExampleMessage[]>(DEFAULT_PROMPTS_EN)
  const [featuredZh, setFeaturedZh] =
    React.useState<ExampleMessage[]>(DEFAULT_FEATURED_ZH)
  const [featuredEn, setFeaturedEn] =
    React.useState<ExampleMessage[]>(DEFAULT_FEATURED_EN)

  // Stable deterministic initial batch based on lang; NEVER flicker or swap automatically on mount
  const [visibleExamples, setVisibleExamples] = React.useState<ExampleMessage[]>(() =>
    lang === 'zh' ? DEFAULT_PROMPTS_ZH.slice(0, 6) : DEFAULT_PROMPTS_EN.slice(0, 6)
  )
  const [promptLabelIndex, setPromptLabelIndex] = React.useState(0)
  const prevLangRef = React.useRef(lang)

  // Background fetch only updates the cached pool for the NEXT shuffle; does NOT replace current visible cards!
  React.useEffect(() => {
    let isMounted = true
    async function loadDynamicPrompts() {
      try {
        const res = await fetch('/api/dynamic-prompts')
        if (res.ok) {
          const data = await res.json()
          if (isMounted) {
            if (data.promptsZh && data.promptsZh.length > 0) {
              setCachedPromptsZh(data.promptsZh)
            }
            if (data.promptsEn && data.promptsEn.length > 0) {
              setCachedPromptsEn(data.promptsEn)
            }
            if (data.featuredPromptsZh && data.featuredPromptsZh.length > 0) {
              setFeaturedZh(data.featuredPromptsZh)
            }
            if (data.featuredPromptsEn && data.featuredPromptsEn.length > 0) {
              setFeaturedEn(data.featuredPromptsEn)
            }
          }
        }
      } catch (err) {
        console.error('Failed to load dynamic prompts:', err)
      }
    }
    loadDynamicPrompts()
    return () => {
      isMounted = false
    }
  }, [])

  // Only switch visible prompts when the user explicitly switches language
  React.useEffect(() => {
    if (prevLangRef.current !== lang) {
      prevLangRef.current = lang
      const pool = lang === 'zh' ? cachedPromptsZh : cachedPromptsEn
      setVisibleExamples(pool.slice(0, 6))
    }
  }, [lang, cachedPromptsZh, cachedPromptsEn])

  const currentExamples = lang === 'zh' ? cachedPromptsZh : cachedPromptsEn
  const currentFeatured = lang === 'zh' ? featuredZh : featuredEn
  const promptLabels = lang === 'zh' ? promptLabelsZh : promptLabelsEn
  const promptModes = lang === 'zh' ? promptModesZh : promptModesEn
  const displayExamples =
    visibleExamples.length > 0
      ? visibleExamples
      : lang === 'zh'
        ? DEFAULT_PROMPTS_ZH.slice(0, 6)
        : DEFAULT_PROMPTS_EN.slice(0, 6)

  const handleShuffle = React.useCallback(() => {
    setVisibleExamples(
      shufflePrompts(currentExamples, visibleExamples, currentFeatured)
    )
    setPromptLabelIndex(prev => (prev + 1) % promptLabels.length)
  }, [currentExamples, visibleExamples, currentFeatured, promptLabels.length])

  const handlePromptClick = async (prompt: string) => {
    const optimisticId = nanoid()
    const pendingId = `pending-${nanoid()}`
    try {
      setMessages(currentMessages => [
        ...currentMessages,
        {
          id: optimisticId,
          display: <UserMessage>{prompt}</UserMessage>
        },
        {
          id: pendingId,
          display: <SpinnerMessage />
        }
      ])

      const responseMessage = await submitUserMessage(prompt, serializedConfig)
      setMessages(currentMessages =>
        currentMessages.map(m => (m.id === pendingId ? responseMessage : m))
      )
    } catch (err) {
      console.error('Failed to submit message:', err)
      setMessages(currentMessages =>
        currentMessages.filter(m => m.id !== optimisticId && m.id !== pendingId)
      )
    }
  }

  return (
    <div
      className={`mx-auto w-full px-3 sm:px-4 py-4 sm:py-6 space-y-6 ${wide ? 'max-w-6xl' : 'max-w-4xl'}`}
    >
      <div className="space-y-1">
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
          {lang === 'zh' ? '888 StockBot' : '888 StockBot'}
        </h1>
      </div>

      {/* 3 Compact Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <Link
          href="/earnings-call"
          className="group flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-card px-3.5 py-3 text-left transition-colors hover:bg-muted/60"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Radio className="size-4 shrink-0 text-muted-foreground group-hover:text-foreground" />
            <span className="text-sm font-medium text-foreground truncate">
              {lang === 'zh' ? '法人說明會' : 'Earnings Calls'}
            </span>
          </div>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-4 shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
          >
            <path d="m9 18 6-6-6-6" />
          </svg>
        </Link>

        <button
          type="button"
          onClick={() =>
            handlePromptClick(
              lang === 'zh'
                ? '今晚有什麼重大總經數據？'
                : 'What are the key global economic events and data releases tonight?'
            )
          }
          className="group flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-card px-3.5 py-3 text-left transition-colors hover:bg-muted/60 cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Calendar className="size-4 shrink-0 text-muted-foreground group-hover:text-foreground" />
            <span className="text-sm font-medium text-foreground truncate">
              {lang === 'zh' ? '全球總經日曆' : 'Macro Calendar'}
            </span>
          </div>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-4 shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
          >
            <path d="m9 18 6-6-6-6" />
          </svg>
        </button>

        <button
          type="button"
          onClick={() =>
            handlePromptClick(
              lang === 'zh'
                ? '請整理台積電 (2330) 最新財務數據與估值'
                : 'Summarize the latest financials and valuation for TSMC (2330)'
            )
          }
          className="group flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-card px-3.5 py-3 text-left transition-colors hover:bg-muted/60 cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <BarChart3 className="size-4 shrink-0 text-muted-foreground group-hover:text-foreground" />
            <span className="text-sm font-medium text-foreground truncate">
              {lang === 'zh' ? '財務數據與估值' : 'Financials & Valuation'}
            </span>
          </div>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-4 shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
          >
            <path d="m9 18 6-6-6-6" />
          </svg>
        </button>
      </div>

      {/* Suggestions Section */}
      <div className="pt-1 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs sm:text-sm font-medium text-muted-foreground">
            {lang === 'zh' ? '常用提問' : 'Suggested prompts'}
          </span>

          <button
            type="button"
            className="shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-border/80 bg-background px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
            onClick={handleShuffle}
            aria-label={lang === 'zh' ? '換一批' : 'Refresh prompts'}
          >
            <RotateCw className="size-3 text-muted-foreground" />
            <span>{lang === 'zh' ? '換一批' : 'Shuffle'}</span>
          </button>
        </div>

        {/* 6 Suggestion Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
          {displayExamples.map((example, index) => (
            <div
              key={`${lang}-${example.heading}-${index}`}
              role="button"
              tabIndex={0}
              className="group flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-card p-3 sm:p-3.5 transition-colors hover:border-foreground/30 hover:bg-muted/40 cursor-pointer text-left"
              onClick={() => handlePromptClick(example.message)}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  void handlePromptClick(example.message)
                }
              }}
            >
              <div className="min-w-0 space-y-1">
                <h2 className="text-xs sm:text-sm font-medium text-foreground truncate">
                  {example.heading}
                </h2>
                <p className="text-xs text-muted-foreground line-clamp-1">
                  {example.subheading}
                </p>
              </div>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-4 shrink-0 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
              >
                <path d="m9 18 6-6-6-6" />
              </svg>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
