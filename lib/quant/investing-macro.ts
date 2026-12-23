import { readUrl2MD } from '../2md'

export interface EconomicCalendarEvent {
  time: string // e.g. "3h 35m", "10h 5m", "19:30"
  country: string // e.g. "US", "DE", "UK", "EU", "JP"
  event: string // e.g. "German Factory Orders (MoM)"
  url?: string
  actual?: string
  forecast?: string
  previous?: string
  status: 'upcoming' | 'released'
  impact?: 'high' | 'medium' | 'low'
}

export interface MacroQuoteItem {
  name: string
  last: string
  change?: string
  changePercent?: string
  monthOrTime?: string
  url?: string
}

export interface GlobalMacroDashboardResult {
  asOfDate: string
  source: string
  economicEvents: EconomicCalendarEvent[]
  indicesFutures: MacroQuoteItem[]
  bondYields: MacroQuoteItem[]
  commodities: MacroQuoteItem[]
  majorIndices: MacroQuoteItem[]
  dollarIndex?: MacroQuoteItem
  crypto: MacroQuoteItem[]
  sentimentSummary: {
    bias: 'Risk-On' | 'Risk-Off' | 'Neutral'
    summaryText: string
  }
}

/**
 * Parse markdown table row for generic quote
 */
function parseQuoteRow(line: string): MacroQuoteItem | null {
  const parts = line.split('|').map(s => s.trim()).filter(Boolean)
  if (parts.length < 3) return null

  // Extract name: #### [Dow Jones](url) or [Dow Jones](url)
  const nameMatch = parts[0].match(/\[([^\]]+)\](?:\(([^)]+)\))?/)
  if (!nameMatch) return null

  const name = nameMatch[1].trim()
  const url = nameMatch[2] || undefined

  if (parts.length >= 4 && parts[1].match(/^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|\d{2})/i)) {
    // Format: | Name | Month | Last | Chg. % |
    return {
      name,
      url,
      monthOrTime: parts[1],
      last: parts[2],
      changePercent: parts[3]
    }
  }

  // Format: | Name | Last | Chg. | Chg. % |
  return {
    name,
    url,
    last: parts[1] || '—',
    change: parts[2] || undefined,
    changePercent: parts[3] || undefined
  }
}

/**
 * Parse Economic Calendar rows from Investing.com markdown
 * Supports both /economic-calendar/ table format and legacy homepage widget format.
 */
function parseEconomicEvents(text: string): EconomicCalendarEvent[] {
  const events: EconomicCalendarEvent[] = []
  const seenKeys = new Set<string>()
  const lines = text.split('\n')

  let currentStatus: 'upcoming' | 'released' = 'upcoming'
  let currentDateLabel = '今日'
  let insideCalendarSection = false

  const highImpactRegex =
    /CPI|PCE|GDP|Payrolls|NFP|Nonfarm|Fed|Powell|ECB|FOMC|Interest Rate|Rate Decision|Unemployment|Jobless Claims|Retail Sales|PMI|Durable Goods|Building Permits|ISM|PPI|Trade Balance|Inflation|Central Bank/i

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim()

    // Track date separator rows like "| Wednesday, December 23, 2026 |"
    const dateRowMatch = line.match(
      /^\|\s*(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),\s*([A-Za-z]+\s+\d{1,2}),\s*\d{4}\s*\|?$/i
    )
    if (dateRowMatch) {
      currentDateLabel = dateRowMatch[1]
      insideCalendarSection = true
      continue
    }

    if (/\|\s*Time\s*\|\s*Cur\.\s*\|\s*Event\s*\|/i.test(line)) {
      insideCalendarSection = true
      continue
    }

    if (line.includes('Upcoming Key Economic Events')) {
      insideCalendarSection = true
      currentStatus = 'upcoming'
      continue
    }

    if (line.includes('Recently Released Key Economic Events')) {
      insideCalendarSection = true
      currentStatus = 'released'
      continue
    }

    if (insideCalendarSection && (line.startsWith('## ') || line.startsWith('### [World Indices]'))) {
      insideCalendarSection = false
      continue
    }

    const isCalendarRow =
      line.startsWith('|') &&
      (line.includes('investing.com/economic-calendar/') || (insideCalendarSection && line.includes('[')))

    if (isCalendarRow) {
      const nonEmptyCols = line.split('|').map(c => c.trim()).filter(Boolean)
      if (nonEmptyCols.length < 2) continue

      const eventCol = nonEmptyCols.find(c => /\[[^\]]+\]\([^)]+\)/.test(c))
      if (!eventCol) continue

      const linkMatch = eventCol.match(/\[([^\]]+)\](?:\(([^)]+)\))?/)
      if (!linkMatch) continue

      const rawTitle = linkMatch[1].trim()
      const url = linkMatch[2]
      if (!rawTitle || rawTitle.length < 2) continue

      const countryCol =
        nonEmptyCols.find(c => /^[A-Z]{2,3}$/.test(c)) ||
        nonEmptyCols[0].match(/\b([A-Z]{2})\b/)?.[1] ||
        'GLOBAL'

      const timeMatch = nonEmptyCols.find(c => /^\d{1,2}:\d{2}$|^\d+h\s*\d*m?$/i.test(c))
      const timeCol = timeMatch || currentDateLabel

      const actMatch = eventCol.match(/Act:\s*([^\s|]+)/i)
      const consMatch = eventCol.match(/Cons:\s*([^\s|]+)/i)
      const prevMatch = eventCol.match(/Prev\.?:\s*([^\s|]+)/i)

      const cleanVal = (v?: string) => {
        if (!v) return undefined
        const t = v.trim()
        return t === '-' || t === '—' || t === '' ? undefined : t
      }

      const actual = cleanVal(actMatch?.[1])
      const forecast = cleanVal(consMatch?.[1])
      const previous = cleanVal(prevMatch?.[1])

      const status: 'upcoming' | 'released' = actual ? 'released' : currentStatus
      const impact: 'high' | 'medium' | 'low' = highImpactRegex.test(rawTitle) ? 'high' : 'medium'

      const dedupeKey = `${countryCol}:${rawTitle}`
      if (seenKeys.has(dedupeKey)) continue
      seenKeys.add(dedupeKey)

      events.push({
        time: timeCol,
        country: countryCol,
        event: rawTitle,
        url,
        actual,
        forecast,
        previous,
        status,
        impact
      })
    }
  }

  events.sort((a, b) => {
    const score = (e: EconomicCalendarEvent) =>
      (e.country === 'US' ? 4 : 0) + (e.impact === 'high' ? 2 : 0) + (e.status === 'upcoming' ? 1 : 0)
    return score(b) - score(a)
  })

  return events.slice(0, 30)
}

// Anti-thundering-herd Singleflight + 5-minute TTL cache (with stale fallback) for Investing.com macro dashboard
const MACRO_CACHE_TTL_MS = 5 * 60 * 1000
let macroCacheEntry: { data: GlobalMacroDashboardResult; fetchedAt: number } | null = null
let macroInFlight: Promise<GlobalMacroDashboardResult> | null = null

/**
 * Fetch and parse real-time global macro data & economic calendar from Investing.com via 2MD.
 * Uses Singleflight coalescing + 5m TTL cache so concurrent requests never stampede 2MD.
 */
export async function fetchGlobalMacroDashboard(): Promise<GlobalMacroDashboardResult> {
  const now = Date.now()
  if (macroCacheEntry && now - macroCacheEntry.fetchedAt < MACRO_CACHE_TTL_MS) {
    return macroCacheEntry.data
  }
  if (macroInFlight) {
    return macroInFlight
  }

  macroInFlight = _fetchGlobalMacroDashboardFresh().finally(() => {
    macroInFlight = null
  })
  return macroInFlight
}

async function _fetchGlobalMacroDashboardFresh(): Promise<GlobalMacroDashboardResult> {
  const asOfDate = new Date().toLocaleDateString('zh-TW', {
    timeZone: 'Asia/Taipei',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })

  try {
    const [homeRes, calRes] = await Promise.allSettled([
      readUrl2MD('www.investing.com/', 12000),
      readUrl2MD('www.investing.com/economic-calendar/', 12000)
    ])
    const rawMarkdown = homeRes.status === 'fulfilled' ? homeRes.value : ''
    const calMarkdown = calRes.status === 'fulfilled' ? calRes.value : ''

    if ((rawMarkdown && rawMarkdown.length > 500) || (calMarkdown && calMarkdown.length > 500)) {
      const calendarEvents = calMarkdown ? parseEconomicEvents(calMarkdown) : []
      const economicEvents =
        calendarEvents.length > 0 ? calendarEvents : parseEconomicEvents(rawMarkdown)

      // Section parsing helper
      const extractSectionQuotes = (headingRegex: RegExp, maxItems = 6): MacroQuoteItem[] => {
        const items: MacroQuoteItem[] = []
        const lines = rawMarkdown.split('\n')
        let inSection = false

        for (const line of lines) {
          if (headingRegex.test(line)) {
            inSection = true
            continue
          }
          if (inSection) {
            if (line.startsWith('### ') || line.startsWith('## ')) {
              break
            }
            if (line.startsWith('|') && !line.includes('---') && !line.includes('Name |')) {
              const parsed = parseQuoteRow(line)
              if (parsed) {
                items.push(parsed)
                if (items.length >= maxItems) break
              }
            }
          }
        }
        return items
      }

      const indicesFutures = extractSectionQuotes(/Indices Futures/i, 5)
      const commodities = extractSectionQuotes(/Commodities/i, 6)
      const bondYields = extractSectionQuotes(/Bond Yields/i, 6)
      const majorIndices = extractSectionQuotes(/World Indices/i, 6)

      // Parse Dollar Index and Crypto
      let dollarIndex: MacroQuoteItem | undefined
      const dxyMatch = rawMarkdown.match(/\[Dollar Index\]\([^)]+\)[^|]*\|\s*([0-9.]+)\s*\|\s*([+-]?[0-9.]+)\s*\|\s*([+-]?[0-9.]+%)/i)
      if (dxyMatch) {
        dollarIndex = {
          name: 'Dollar Index (DXY)',
          last: dxyMatch[1],
          change: dxyMatch[2],
          changePercent: dxyMatch[3]
        }
      }

      const crypto: MacroQuoteItem[] = []
      const btcMatch = rawMarkdown.match(/\[Bitcoin\]\([^)]+\)[^|]*\|\s*([0-9,.]+)\s*\|\s*([+-]?[0-9,.]+)\s*\|\s*([+-]?[0-9.]+%)/i)
      if (btcMatch) {
        crypto.push({
          name: 'Bitcoin (BTC)',
          last: btcMatch[1],
          change: btcMatch[2],
          changePercent: btcMatch[3]
        })
      }
      const ethMatch = rawMarkdown.match(/\[Ethereum\]\([^)]+\)[^|]*\|\s*([0-9,.]+)\s*\|\s*([+-]?[0-9,.]+)\s*\|\s*([+-]?[0-9.]+%)/i)
      if (ethMatch) {
        crypto.push({
          name: 'Ethereum (ETH)',
          last: ethMatch[1],
          change: ethMatch[2],
          changePercent: ethMatch[3]
        })
      }

      // Compute sentiment summary
      const spFuture = indicesFutures.find(f => f.name.includes('S&P 500'))
      const vixFuture = indicesFutures.find(f => f.name.includes('VIX'))
      const isSpUp = spFuture?.changePercent?.startsWith('+')
      const isVixDown = vixFuture?.changePercent?.startsWith('-')

      let bias: 'Risk-On' | 'Risk-Off' | 'Neutral' = 'Neutral'
      let summaryText = '市場處於觀望震盪階段，靜待重大總經數據出爐。'

      if (isSpUp && isVixDown) {
        bias = 'Risk-On'
        summaryText = `美股期指偏多（S&P 500 期貨 ${spFuture?.changePercent || '+0%'}），VIX 回落，市場風險偏好轉強。`
      } else if (!isSpUp && !isVixDown && spFuture) {
        bias = 'Risk-Off'
        summaryText = `美股期指走弱（S&P 500 期貨 ${spFuture?.changePercent || '-0%'}），VIX 避險買盤推升，資金轉向防禦。`
      }

      const liveResult: GlobalMacroDashboardResult = {
        asOfDate,
        source: 'Investing.com (via 2MD Fast Reader)',
        economicEvents: economicEvents.length > 0 ? economicEvents : getFallbackEconomicEvents(),
        indicesFutures: indicesFutures.length > 0 ? indicesFutures : getFallbackIndicesFutures(),
        bondYields: bondYields.length > 0 ? bondYields : getFallbackBondYields(),
        commodities: commodities.length > 0 ? commodities : getFallbackCommodities(),
        majorIndices: majorIndices.length > 0 ? majorIndices : [],
        dollarIndex: dollarIndex || { name: 'Dollar Index (DXY)', last: '—' },
        crypto: crypto.length > 0 ? crypto : [],
        sentimentSummary: { bias, summaryText }
      }
      if (economicEvents.length > 0 || indicesFutures.length > 0 || bondYields.length > 0) {
        macroCacheEntry = { data: liveResult, fetchedAt: Date.now() }
      }
      return liveResult
    }
  } catch (err) {
    console.warn('[fetchGlobalMacroDashboard] 2MD extraction failed, using resilient fallback:', err)
  }

  // Stale-While-Revalidate rescue: if we have a recent cached snapshot, return it instead of empty cards
  if (macroCacheEntry) {
    return macroCacheEntry.data
  }

  // Resilient fallback baseline if 2MD is unreachable
  return {
    asOfDate,
    source: 'Investing.com (備援數據庫)',
    economicEvents: getFallbackEconomicEvents(),
    indicesFutures: getFallbackIndicesFutures(),
    bondYields: getFallbackBondYields(),
    commodities: getFallbackCommodities(),
    majorIndices: [],
    dollarIndex: undefined,
    crypto: [],
    sentimentSummary: {
      bias: 'Neutral',
      summaryText: '數據連線備援中，市場目前緊盯主要央行利率決策與美國非農就業報告。'
    }
  }
}

// Zero-hallucination policy: never emit hardcoded stale market quotes/yields/events as live data.
function getFallbackEconomicEvents(): EconomicCalendarEvent[] {
  return []
}

function getFallbackIndicesFutures(): MacroQuoteItem[] {
  return []
}

function getFallbackBondYields(): MacroQuoteItem[] {
  return []
}

function getFallbackCommodities(): MacroQuoteItem[] {
  return []
}
