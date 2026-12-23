import { NextResponse } from 'next/server'
import {
  fetchGlobalMacroDashboard,
  type GlobalMacroDashboardResult
} from '@/lib/quant/investing-macro'

export const maxDuration = 60

interface StockItem {
  symbol: string
  name: string
  price?: string
  raw?: string
}

interface ExamplePrompt {
  heading: string
  subheading: string
  message: string
}

// 代理來源列表 (依序 fallback，優先直接連線主力端點)
const PROXY_URLS = [
  'https://stock.david888.com/',
  'https://2md.david888.com/https://stock.david888.com/',
  'https://2md.glsoft.ai/https://stock.david888.com/'
]

const DEFAULT_TW_STOCKS: StockItem[] = [
  { symbol: '2330', name: '台積電' },
  { symbol: '2317', name: '鴻海' },
  { symbol: '2454', name: '聯發科' },
  { symbol: '2382', name: '廣達' },
  { symbol: '2308', name: '台達電' },
  { symbol: '2603', name: '長榮' },
  { symbol: '2881', name: '富邦金' },
  { symbol: '2882', name: '國泰金' },
  { symbol: '3711', name: '日月光投控' },
  { symbol: '3008', name: '大立光' }
]

const DEFAULT_US_STOCKS: StockItem[] = [
  { symbol: 'NVDA', name: 'NVIDIA' },
  { symbol: 'AAPL', name: 'Apple' },
  { symbol: 'MSFT', name: 'Microsoft' },
  { symbol: 'TSLA', name: 'Tesla' },
  { symbol: 'GOOGL', name: 'Alphabet' },
  { symbol: 'AMZN', name: 'Amazon' },
  { symbol: 'META', name: 'Meta' },
  { symbol: 'SPCX', name: 'SpaceX' }
]

const ANSWERBOOK_MARKET_DATA = {
  us: [
    'https://answerbook.david888.com/SP500',
    'https://answerbook.david888.com/nasdaq100',
    'https://answerbook.david888.com/dowjones'
  ],
  tw: [
    'https://answerbook.david888.com/TW0050',
    'https://answerbook.david888.com/TW0051'
  ]
}

interface CachedData {
  timestamp: number
  usStocks: StockItem[]
  twStocks: StockItem[]
  featuredPromptsZh: ExamplePrompt[]
  featuredPromptsEn: ExamplePrompt[]
  promptsZh: ExamplePrompt[]
  promptsEn: ExamplePrompt[]
}

function getInitialCachedData(): CachedData {
  const { featuredPromptsZh, featuredPromptsEn, promptsZh, promptsEn } =
    buildPrompts(DEFAULT_US_STOCKS, DEFAULT_TW_STOCKS, [], null)
  return {
    timestamp: 0,
    usStocks: DEFAULT_US_STOCKS,
    twStocks: DEFAULT_TW_STOCKS,
    featuredPromptsZh,
    featuredPromptsEn,
    promptsZh,
    promptsEn
  }
}

let cachedData: CachedData = getInitialCachedData()

const CACHE_TTL_MS = 3 * 60 * 1000 // 3 minutes
const UPSTREAM_TIMEOUT_MS = 3500

function parseStocks(content: string): {
  sp500: StockItem[]
  tw50: StockItem[]
  twMid: StockItem[]
} {
  const sp500: StockItem[] = []
  const tw50: StockItem[] = []
  const twMid: StockItem[] = []

  if (!content) {
    return {
      sp500: [],
      tw50: [],
      twMid: []
    }
  }

  const lines = content.split('\n')
  let currentCategory = 'SP500'

  for (const line of lines) {
    const trimmed = line.trim()
    if (trimmed.includes('SP500')) {
      currentCategory = 'SP500'
    } else if (trimmed.includes('台灣50')) {
      currentCategory = 'TW50'
    } else if (trimmed.includes('台灣中型100')) {
      currentCategory = 'TWMID'
    }

    // HTML pattern fallback from stock.david888.com: <b>3702.TW</b></a><b> 大聯大</b> <code>115.00</code>
    const htmlTwMatch = trimmed.match(
      /(?:<b>)?(\d{4})(?:\.TW)?(?:<\/b>)?.*?<b>\s*([^<]+)<\/b>.*?<code>([\d.]+)<\/code>/i
    )
    if (htmlTwMatch) {
      const [, symbol, rawName, price] = htmlTwMatch
      const name = rawName.trim()
      const item = { symbol, name, price, raw: `${symbol} ${name}` }
      if (currentCategory === 'TW50' && !tw50.some(s => s.symbol === symbol)) {
        tw50.push(item)
      } else if (!twMid.some(s => s.symbol === symbol)) {
        twMid.push(item)
      }
      continue
    }

    const twMatch = trimmed.match(
      /^(\d{4})(?:\.TW)?\s+([\u4e00-\u9fa5A-Za-z0-9]+)\s+([\d.]+)?/
    )
    if (twMatch) {
      const [, symbol, name, price] = twMatch
      const item = { symbol, name, price, raw: `${symbol} ${name}` }
      if (currentCategory === 'TW50' && !tw50.some(s => s.symbol === symbol)) {
        tw50.push(item)
      } else if (
        currentCategory === 'TWMID' &&
        !twMid.some(s => s.symbol === symbol)
      ) {
        twMid.push(item)
      }
      continue
    }

    const usMatch = trimmed.match(
      /^([A-Z]{1,5}(?:-[A-Z]+)?)\s+([\d.]+)\s+[\d.-]+/i
    )
    if (usMatch) {
      const symbol = usMatch[1].toUpperCase()
      const price = usMatch[2]
      const blacklist = [
        'PE',
        'PB',
        'EV',
        'MA',
        'CODE',
        'DATE',
        'PRICE',
        'HIGH',
        'LOW'
      ]
      if (!blacklist.includes(symbol)) {
        const item = { symbol, name: symbol, price }
        if (
          currentCategory === 'SP500' &&
          !sp500.some(s => s.symbol === symbol)
        ) {
          sp500.push(item)
        }
      }
    }
  }

  return {
    sp500,
    tw50,
    twMid
  }
}

function parseAnswerBookMarketPayload(payload: unknown): StockItem[] {
  if (!payload || typeof payload !== 'object') return []

  const marketMap = Object.values(payload as Record<string, unknown>).find(
    value => value && typeof value === 'object' && !Array.isArray(value)
  )
  if (!marketMap) return []

  return Object.entries(marketMap as Record<string, unknown>)
    .filter(([, name]) => typeof name === 'string')
    .map(([symbol, name]) => ({
      symbol: symbol.replace('.', '-'),
      name: name as string
    }))
}

async function fetchAnswerBookMarketData() {
  const requests = [
    ...ANSWERBOOK_MARKET_DATA.us.map(url => ({ market: 'US' as const, url })),
    ...ANSWERBOOK_MARKET_DATA.tw.map(url => ({ market: 'TW' as const, url }))
  ]

  const results = await Promise.allSettled(
    requests.map(async request => {
      const response = await fetch(request.url, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(2500),
        cache: 'no-store'
      })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      return {
        market: request.market,
        url: request.url,
        stocks: parseAnswerBookMarketPayload(await response.json())
      }
    })
  )

  const usStocks: StockItem[] = []
  const tw50: StockItem[] = []
  const twMid: StockItem[] = []

  for (const result of results) {
    if (result.status !== 'fulfilled') continue
    if (result.value.market === 'US') {
      usStocks.push(...result.value.stocks)
    } else if (result.value.url.endsWith('/TW0050')) {
      tw50.push(...result.value.stocks)
    } else {
      twMid.push(...result.value.stocks)
    }
  }

  return { usStocks, tw50, twMid }
}

function mergeCurrentPrices(
  catalog: StockItem[],
  scraped: StockItem[]
): StockItem[] {
  const scrapedBySymbol = new Map(
    scraped.map(stock => [stock.symbol.replace('.', '-'), stock])
  )
  const source = catalog.length > 0 ? catalog : scraped

  return source.map(stock => ({
    ...stock,
    price: scrapedBySymbol.get(stock.symbol)?.price
  }))
}

function buildMacroPrompts(macroData: GlobalMacroDashboardResult | null): {
  macroPromptsZh: ExamplePrompt[]
  macroPromptsEn: ExamplePrompt[]
} {
  const events = macroData?.economicEvents || []
  const futures = macroData?.indicesFutures || []
  const yields = macroData?.bondYields || []
  const commodities = macroData?.commodities || []
  const sentiment = macroData?.sentimentSummary

  const upcomingEvent = events.find(e => e.status === 'upcoming')
  const spFuture = futures.find(f => f.name.includes('S&P 500'))
  const vixFuture = futures.find(f => f.name.includes('VIX'))
  const tenYear = yields.find(y => y.name.includes('10 年期') || y.name.includes('10Y'))
  const gold = commodities.find(c => c.name.includes('Gold') || c.name.includes('黃金'))
  const oil = commodities.find(c => c.name.includes('Crude Oil') || c.name.includes('原油'))

  const macroPromptsZh: ExamplePrompt[] = [
    {
      heading: '近期台股/美股法人說明會 (Earnings Calls)',
      subheading: '即時掌握台積電、聯發科、輝達法說日程、影音直播與簡報下載',
      message: '近期台股與美股有哪些法人說明會？'
    },
    {
      heading: upcomingEvent
        ? `今晚總經焦點：${upcomingEvent.event}`
        : '今晚有什麼重大總經數據？',
      subheading: upcomingEvent
        ? `距公布約 ${upcomingEvent.time} · 預估 ${upcomingEvent.forecast || '—'} · 前值 ${upcomingEvent.previous || '—'}`
        : '即時掌握非農 (NFP)、CPI、PMI、零售銷售與央行決議時程',
      message: '今晚有什麼重大總經數據？'
    },
    {
      heading: '美股盤前期貨與經濟日曆',
      subheading: spFuture
        ? `S&P期指 ${spFuture.last} (${spFuture.changePercent || ''}) · VIX ${vixFuture?.last || ''} · ${sentiment?.bias || '盤前掃描'}`
        : '美股三大期指盤前行情、恐慌指數 VIX 與跨資產風向',
      message: '美股盤前期貨與經濟日曆'
    },
    {
      heading: '非農就業公布時間與預期',
      subheading: '美國非農就業報告 (NFP)、失業率與華爾街預估分析',
      message: '非農就業公布時間與重大經濟日曆'
    },
    {
      heading: '大宗商品與 10Y 美債殖利率',
      subheading:
        tenYear?.last || gold?.last || oil?.last
          ? `10Y美債 ${tenYear?.last || '—'} · 黃金 ${gold?.last || '—'} · 原油 ${oil?.last || '—'}`
          : '即時追蹤美債殖利率、黃金與國際原油走勢',
      message: '目前大宗商品與美債殖利率走勢如何？'
    }
  ]

  const macroPromptsEn: ExamplePrompt[] = [
    {
      heading: 'Corporate Earnings Calls & Webcasts',
      subheading: 'Live earnings conference calendar, guidance highlights & slide deck downloads',
      message: 'Show me upcoming corporate earnings calls and investor conferences'
    },
    {
      heading: upcomingEvent
        ? `Tonight's Macro Focus: ${upcomingEvent.event}`
        : 'Key Economic Events Tonight',
      subheading: upcomingEvent
        ? `In ${upcomingEvent.time} · Cons: ${upcomingEvent.forecast || '—'} · Prev: ${upcomingEvent.previous || '—'}`
        : 'Live global economic calendar, CPI, NFP & central bank policy',
      message: 'What are the key global economic events and data releases tonight?'
    },
    {
      heading: 'US Pre-Market Futures & Macro Calendar',
      subheading: spFuture
        ? `S&P Futures ${spFuture.last} (${spFuture.changePercent || ''}) · VIX ${vixFuture?.last || ''}`
        : 'Live S&P, Nasdaq futures and Risk-On / Risk-Off sentiment',
      message: 'Show me US pre-market futures and economic calendar'
    },
    {
      heading: 'Nonfarm Payrolls (NFP) Schedule',
      subheading: 'Jobs report countdown, unemployment consensus & expectations',
      message: 'When is the Nonfarm Payrolls (NFP) release and what is expected?'
    },
    {
      heading: 'Commodities & 10Y Treasury Yield',
      subheading:
        tenYear?.last || gold?.last || oil?.last
          ? `10Y Yield ${tenYear?.last || '—'} · Gold ${gold?.last || '—'} · WTI ${oil?.last || '—'}`
          : 'Track US Treasury yields, gold, and crude oil moves live',
      message: 'How are global commodities and US Treasury yields moving today?'
    }
  ]

  return { macroPromptsZh, macroPromptsEn }
}

function buildPrompts(
  sp500: StockItem[],
  tw50: StockItem[],
  twMid: StockItem[],
  macroData: GlobalMacroDashboardResult | null
) {
  const uniqueStocks = (stocks: StockItem[]) =>
    stocks.filter(
      (stock, index, all) =>
        stock.symbol &&
        all.findIndex(item => item.symbol === stock.symbol) === index
    )

  const twPool = uniqueStocks([...tw50, ...twMid])
  const usPool = uniqueStocks(sp500)
  const { macroPromptsZh, macroPromptsEn } = buildMacroPrompts(macroData)

  const promptsZh: ExamplePrompt[] = [
    ...macroPromptsZh,
    ...twPool.map((stock, index) => {
      const label = `${stock.name} (${stock.symbol})`
      const price = stock.price ? `（NT$${stock.price}）` : ''
      const templates = [
        {
          heading: `${label} 即時股價`,
          subheading: `查詢現價行情${price}`,
          message: `${stock.name} ${stock.symbol} 目前股價是多少？`
        },
        {
          heading: `${label} 走勢診斷`,
          subheading: '用波段、均線與成交量拆解走勢',
          message: `請分析${label}目前的趨勢、量價與支撐壓力`
        },
        {
          heading: `${label} 最新財務數據`,
          subheading: '查看營收、獲利與估值狀況',
          message: `請整理${label}最新財務數據與估值`
        },
        {
          heading: `${label} 供應鏈地圖`,
          subheading: '找出上下游與同產業連動標的',
          message: `請整理${label}的供應鏈與相關概念股`
        },
        {
          heading: `${label} 法人說明會日程`,
          subheading: '查看法說會日程、官方簡報與影音回放',
          message: `請查詢${label}最近的法人說明會與簡報`
        }
      ]
      return templates[index % templates.length]
    }),
    ...usPool.map((stock, index) => {
      const label = `${stock.name} (${stock.symbol})`
      const price = stock.price ? `（$${stock.price}）` : ''
      const templates = [
        {
          heading: `${label} 股票走勢圖`,
          subheading: '顯示即時走勢與技術線圖',
          message: `幫我顯示 ${stock.symbol} 的股票走勢圖表`
        },
        {
          heading: `${label} 最新財務數據`,
          subheading: `查看營收、獲利與估值${price}`,
          message: `請整理${label}最新財務數據與估值`
        },
        {
          heading: `${label} 大師觀點`,
          subheading: '多位投資大師圓桌分析',
          message: `請用多位投資大師分析股票代號 ${stock.symbol}（${stock.name}）的投資價值`
        },
        {
          heading: `${label} 強弱如何？`,
          subheading: '趨勢、成交量與支撐壓力一次看',
          message: `請分析${label}目前的趨勢、量價與支撐壓力`
        },
        {
          heading: `${label} Earnings Call`,
          subheading: '查看財報電話會議、Webcast 與 Guidance',
          message: `請查詢${label}最近的法人說明會與財報電話會議`
        }
      ]
      return templates[index % templates.length]
    }),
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
      heading: '市場宏觀風險 Regime 與建議曝險',
      subheading: '查看 VIX、總經狀態與系統建議持股水位',
      message: '幫我查 Stockdata 目前的市場宏觀風險 regime 與建議曝險'
    },
    {
      heading: '原油、黃金期貨與美元台幣、美債 ETF',
      subheading: '一次看 CL=F、GC=F、TWD=X 與 00679B 跨資產動態',
      message: '幫我看 CL=F 原油期貨、GC=F 黃金期貨、TWD=X 美元台幣，還有 00679B 的走勢與資訊'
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
      heading: '今日美股市場板塊熱力圖',
      subheading: '查看 S&P 500 各產業漲跌與板塊輪動',
      message: '幫我顯示美股市場熱力圖'
    },
    {
      heading: '今日台股大盤市場概況',
      subheading: '查看加權指數、成交量與強弱勢類股',
      message: '今天台股表現如何？市場概況總覽'
    },
    {
      heading: '盤前新聞濃縮包',
      subheading: '整理可能影響台股與美股的財經重點',
      message: '請整理今天最重要的台股、美股與總經新聞'
    }
  ]

  const promptsEn: ExamplePrompt[] = [
    ...macroPromptsEn,
    ...twPool.map((stock, index) => {
      const label = `${stock.name} (${stock.symbol})`
      const templates = [
        {
          heading: `${label} current price`,
          subheading: 'Live quote and market context',
          message: `What is the current price of ${label}?`
        },
        {
          heading: `${label} technical check`,
          subheading: 'Trend, volume, support and resistance',
          message: `Analyze the trend, volume, support and resistance for ${label}`
        },
        {
          heading: `${label} latest financials`,
          subheading: 'Revenue, earnings and valuation',
          message: `Summarize the latest financials and valuation for ${label}`
        },
        {
          heading: `${label} supply-chain map`,
          subheading: 'Related companies and industry links',
          message: `Map the supply chain and related companies for ${label}`
        }
      ]
      return templates[index % templates.length]
    }),
    ...usPool.map((stock, index) => {
      const label = `${stock.name} (${stock.symbol})`
      const templates = [
        {
          heading: `${label} stock chart`,
          subheading: 'Interactive price action and trends',
          message: `Show me a stock chart for ${label}`
        },
        {
          heading: `${label} latest financials`,
          subheading: 'Revenue, margins and balance sheet',
          message: `What are the latest financials and valuation for ${label}?`
        },
        {
          heading: `${label} investor view`,
          subheading: 'Multi-analyst investment perspective',
          message: `Give me a multi-analyst investment view of ticker ${stock.symbol} (${stock.name})`
        },
        {
          heading: `${label} technical check`,
          subheading: 'Trend, volume, support and resistance',
          message: `Analyze the trend, volume, support and resistance for ${label}`
        }
      ]
      return templates[index % templates.length]
    }),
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
      heading: 'Macro Risk Regime & Suggested Exposure',
      subheading: 'VIX regime, market state and systematic exposure guidance',
      message: 'Show me Stockdata current macro risk regime and suggested exposure'
    },
    {
      heading: 'Crude Oil, Gold Futures, USD/TWD & Bond ETF',
      subheading: 'Cross-asset check for CL=F, GC=F, TWD=X and 00679B',
      message: 'Check trends and market info for CL=F crude oil, GC=F gold, TWD=X FX, and 00679B'
    },
    {
      heading: '16 Legend Investors Roundtable: TSMC (2330)',
      subheading: 'Buffett, Munger, Cathie Wood & quant models debate TSMC',
      message: 'Run the 16 legend investors roundtable analysis for TSMC (2330)'
    },
    {
      heading: 'US sector performance heatmap',
      subheading: "S&P 500 industry heatmap and sector rotation",
      message: 'Show me the US stock market heatmap'
    },
    {
      heading: 'Taiwan & Global market overview',
      subheading: 'TAIEX index trends, turnover and key sector drivers',
      message: 'How is the Taiwan stock market performing today? Market overview'
    },
    {
      heading: 'Pre-market news brief',
      subheading: 'The stories moving Taiwan and US markets',
      message:
        'Summarize the most important Taiwan, US and macro market news today'
    }
  ]

  return {
    featuredPromptsZh: macroPromptsZh,
    featuredPromptsEn: macroPromptsEn,
    promptsZh,
    promptsEn
  }
}

export async function GET() {
  const now = Date.now()

  // 若快取仍未過期且已有資料則直接回傳 (0ms)
  if (cachedData.timestamp > 0 && now - cachedData.timestamp < CACHE_TTL_MS) {
    return NextResponse.json(cachedData, {
      headers: { 'Cache-Control': 'no-store' }
    })
  }

  try {
    let rawContent = ''

    // Probe upstreams and fetch live macro dashboard in parallel with strict timeout
    const [upstreamResults, answerBookData, macroData] = await Promise.all([
      Promise.allSettled(
        PROXY_URLS.map(async url => {
          const res = await fetch(url, {
            headers: {
              'User-Agent': 'Mozilla/5.0 (compatible; StockBot/1.0)'
            },
            signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
            cache: 'no-store'
          })

          if (!res.ok) throw new Error(`HTTP ${res.status}`)
          const text = await res.text()
          if (!text || text.length <= 200)
            throw new Error('Empty upstream response')
          return text
        })
      ),
      fetchAnswerBookMarketData().catch(err => {
        console.warn('[dynamic-prompts] fetchAnswerBookMarketData error:', err)
        return { usStocks: [], tw50: [], twMid: [] }
      }),
      Promise.race([
        fetchGlobalMacroDashboard().catch(err => {
          console.warn('[dynamic-prompts] fetchGlobalMacroDashboard error:', err)
          return null
        }),
        new Promise<null>(resolve => setTimeout(() => resolve(null), 2500))
      ])
    ])

    const firstSuccessfulResult = upstreamResults.find(
      result => result.status === 'fulfilled'
    )
    if (firstSuccessfulResult?.status === 'fulfilled') {
      rawContent = firstSuccessfulResult.value
    }

    const scrapedStocks = parseStocks(rawContent)
    const sp500 =
      answerBookData.usStocks.length > 0 || scrapedStocks.sp500.length > 0
        ? mergeCurrentPrices(answerBookData.usStocks, scrapedStocks.sp500)
        : DEFAULT_US_STOCKS
    const tw50 =
      answerBookData.tw50.length > 0 || scrapedStocks.tw50.length > 0
        ? mergeCurrentPrices(answerBookData.tw50, scrapedStocks.tw50)
        : DEFAULT_TW_STOCKS.slice(0, 5)
    const twMid =
      answerBookData.twMid.length > 0 || scrapedStocks.twMid.length > 0
        ? mergeCurrentPrices(answerBookData.twMid, scrapedStocks.twMid)
        : DEFAULT_TW_STOCKS.slice(5)

    const { featuredPromptsZh, featuredPromptsEn, promptsZh, promptsEn } =
      buildPrompts(sp500, tw50, twMid, macroData)

    cachedData = {
      timestamp: now,
      usStocks: sp500,
      twStocks: [...tw50, ...twMid],
      featuredPromptsZh,
      featuredPromptsEn,
      promptsZh,
      promptsEn
    }

    return NextResponse.json(cachedData, {
      headers: { 'Cache-Control': 'no-store' }
    })
  } catch (error) {
    console.warn('[dynamic-prompts] Error fetching live dynamic prompts, returning fallback cache:', error)
    return NextResponse.json(cachedData, {
      headers: { 'Cache-Control': 'no-store' }
    })
  }
}
