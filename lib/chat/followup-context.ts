import type { Message } from '@/lib/types'
import {
  normalizeFollowupSuggestions,
  normalizeFollowupText,
  parseCaptionWithFollowups,
  serializeFollowupContent
} from '@/lib/followup-suggestions'

export const SUGGESTIONS_MARKER = '---SUGGESTIONS---'

export type FollowupContext = {
  symbol: string
  company?: string
  toolName: string
  question: string
  language: 'zh-TW' | 'en'
  transcript: string
  recentQuestions: string[]
  previousSuggestions: string[]
  resultContext: string
}

const MAX_TEXT = 900
const MAX_TRANSCRIPT = 4200

function compact(value: unknown, limit = MAX_TEXT): string {
  if (value == null) return ''
  const text = typeof value === 'string' ? value : JSON.stringify(value)
  return text.replace(/\s+/g, ' ').trim().slice(0, limit)
}

function messageParts(message: Message): string[] {
  if (typeof message.content === 'string') return [compact(message.content)]
  if (!Array.isArray(message.content)) return []

  return message.content.flatMap((part: any) => {
    if (!part) return []
    if (part.type === 'tool-call') {
      return [`tool-call ${part.toolName}: ${compact(part.args, 500)}`]
    }
    if (part.type === 'tool-result') {
      const result = part.result || {}
      return [`tool-result ${part.toolName}: ${compact(result, 1100)}`]
    }
    return []
  })
}

export function buildFollowupContext(
  messages: Message[],
  input: {
    symbol: string
    toolName: string
    question: string
    resultContext?: string
    company?: string
  }
): FollowupContext {
  const transcriptLines = messages.slice(-14).flatMap(message => {
    const parts = messageParts(message)
    return parts.length ? [`${message.role}: ${parts.join(' | ')}`] : []
  })
  const transcript = transcriptLines.join('\n').slice(-MAX_TRANSCRIPT)
  const recentQuestions = messages
    .filter(
      message => message.role === 'user' && typeof message.content === 'string'
    )
    .map(message => compact(message.content))
    .filter(Boolean)
    .slice(-8)
  const previousSuggestions = messages
    .slice(-20)
    .flatMap(message => {
      if (typeof message.content === 'string') {
        return parseCaptionWithFollowups(message.content).suggestions
      }
      if (!Array.isArray(message.content)) return []
      return message.content.flatMap((part: any) =>
        part?.type === 'tool-result' && typeof part.result?.caption === 'string'
          ? parseCaptionWithFollowups(part.result.caption).suggestions
          : []
      )
    })
    .slice(-12)

  return {
    symbol: compact(input.symbol, 180),
    company: input.company ? compact(input.company, 180) : undefined,
    toolName: input.toolName,
    question: compact(input.question, 700),
    language: /[\u3400-\u9fff]/.test(input.question) ? 'zh-TW' : 'en',
    transcript,
    recentQuestions,
    previousSuggestions,
    resultContext: compact(input.resultContext, 1800)
  }
}

export function parseFollowupResponse(raw: string): string[] {
  const text = raw
    .replace(/```(?:json|text)?/gi, '')
    .replace(/```/g, '')
    .trim()
  let values: unknown[] = []
  try {
    const parsed = JSON.parse(text)
    values = Array.isArray(parsed) ? parsed : parsed?.suggestions || []
  } catch {
    if (text.startsWith('[') || text.startsWith('{')) {
      const extracted: string[] = []
      const quoteRegex = /"((?:[^"\\]|\\.)+)"/g
      let match: RegExpExecArray | null
      while ((match = quoteRegex.exec(text)) !== null) {
        const candidate = match[1].replace(/\\"/g, '"').replace(/\\n/g, ' ').trim()
        // Drop partial trailing string if JSON was cut off mid-sentence
        const afterQuote = text.slice(match.index + match[0].length)
        if (/^\s*[,\]}]/.test(afterQuote)) {
          extracted.push(candidate)
        }
      }
      values = extracted
    } else {
      values = text.split(/\r?\n|\s*[•·]\s*/).map(normalizeFollowupText)
    }
  }
  return values.map(normalizeFollowupText).filter(Boolean)
}

export function normalizeFollowups(
  values: string[],
  context: FollowupContext
): string[] {
  return normalizeFollowupSuggestions(
    values,
    [
      context.question,
      ...context.recentQuestions,
      ...context.previousSuggestions
    ],
    4
  )
}

function financialFocus(question: string): string {
  return (
    question.match(
      /EBITDA|EBIT|EPS|ROE|ROIC|FCF|自由現金流|營收成長率|營收|營業利益率|毛利率|淨利率|本益比|P\/E|P\/B|P\/S|殖利率|負債比|流動比|YoY|QoQ|年增率|季增率/i
    )?.[0] || '目前討論的財務指標'
  )
}

const NON_STOCK_PSEUDO_SYMBOLS = new Set([
  'GLOBAL-MACRO',
  'GLOBAL-MACRO-REGIME',
  'US-FDDK-REGIME',
  'STOCKDATA-MACRO',
  'POLYMARKET-SENTIMENT',
  'EARNINGS-CALLS',
  'COMPANY-NETWORK',
  'GOV-PROCUREMENT',
  '全市場法人排行',
  '全球市場總覽',
  '全球股市熱力圖',
  '全球 ETF 熱力圖',
  '今日熱門股排行榜',
  '全球精選股票',
  '全市場',
  '目前主題'
])

function isNonStockPseudoSymbol(rawSymbol: string): boolean {
  const s = (rawSymbol || '').trim()
  if (!s || NON_STOCK_PSEUDO_SYMBOLS.has(s)) return true
  return /^(?:GLOBAL-|STOCKDATA-|POLYMARKET-|US-FDDK|EARNINGS-CALLS|COMPANY-NETWORK|GOV-PROCUREMENT|批次\s)/i.test(
    s
  )
}

export function contextDerivedFallback(context: FollowupContext): string[] {
  const isPseudoSymbol = isNonStockPseudoSymbol(context.symbol)
  const hasSpecificSubject = !isPseudoSymbol
  const subject =
    context.company && context.company !== context.symbol
      ? `${context.company}（${context.symbol}）`
      : hasSpecificSubject
        ? context.symbol
        : context.language === 'zh-TW'
          ? '目前討論的標的'
          : 'the current subject'
  const q = context.question || ''
  const focus = financialFocus(q)
  const isEconomicCalendar =
    context.toolName === 'showEconomicCalendar' ||
    /EconomicCalendar|總經數據|總經日曆|經濟數據|經濟日曆/i.test(
      `${context.toolName} ${q}`
    )
  const isMetric =
    /metric|financial|財務|ebitda|ebit|eps|營收|毛利|現金流|估值|yoy|qoq/i.test(
      `${context.toolName} ${q}`
    )
  const isPrediction =
    /Prediction|prediction|LSTM|TimesFM|Timestral|Moirai|Chronos|Kronos|ma-pullback|tri-bullish|regime-consensus|共振|預測|季線支撐/i.test(
      `${context.toolName} ${q}`
    )
  const isBroker = /Broker|broker|分點|券商/i.test(`${context.toolName} ${q}`)
  const isMacro =
    isEconomicCalendar ||
    /Macro|macro|Regime|FedWatch|Polymarket|MarketOverview|Heatmap|TrendingStocks|StockScreener|曝險|宏觀|總經|利率|PCE|CPI|非農|聯準會|美債|熱力圖|熱門股|大盤/i.test(
      `${context.toolName} ${q}`
    )

  if (isEconomicCalendar) {
    const candidates =
      context.language === 'zh-TW'
        ? [
            '解讀今晚美國重要總經數據對美債殖利率與美股科技股的影響',
            '查詢 Stockdata 目前的宏觀風險 Regime 與建議投資組合曝險',
            '查看 Polymarket 市場對聯準會下次利率決策的最新押注機率',
            '查詢原油期貨 CL=F 與黃金期貨 GC=F 的即時報價走勢'
          ]
        : [
            'Explain how tonight’s key US macro releases could impact Treasury yields and tech stocks',
            'Check the current Stockdata macro risk regime and recommended portfolio exposure',
            'Check Polymarket crowd odds for the next Federal Reserve rate decision',
            'Check live quotes and trends for Crude Oil (CL=F) and Gold (GC=F) futures'
          ]
    return normalizeFollowups(candidates, context)
  }

  if (isPrediction || isBroker || isMacro) {
    const label = hasSpecificSubject
      ? subject
      : context.language === 'zh-TW'
        ? '目前市場'
        : 'the current market'
    const candidates =
      context.language === 'zh-TW'
        ? [
            isPrediction
              ? `比較 ${label} 的模型訊號與最新價格或均線資料，標出仍需核實的欄位`
              : '',
            isBroker
              ? `核對 ${label} 券商分點資料的觀察期間、買賣單位與資料截至時間`
              : '',
            isMacro
              ? `比較目前宏觀風險 Regime、美債殖利率與近期重大總經事件的連動影響`
              : '',
            isMacro
              ? '查詢 Stockdata 三模型同步看漲（tri-bullish）與季線支撐回調排行'
              : `列出 ${label} 目前資料仍無法支持的結論與下一個可查證問題`
          ]
        : [
            isPrediction
              ? `Compare ${label}'s model signal with current price or moving-average fields and flag unverified values`
              : '',
            isBroker
              ? `Verify ${label}'s broker-branch observation window, units, and as-of timestamp`
              : '',
            isMacro
              ? `Compare the current macro regime, Treasury yields, and upcoming economic catalysts`
              : '',
            isMacro
              ? 'Check Stockdata tri-bullish consensus and ma-pullback rankings'
              : `List the conclusions that remain unsupported and the next verifiable question for ${label}`
          ]
    return normalizeFollowups(candidates.filter(Boolean), context)
  }
  const candidates =
    context.language === 'zh-TW'
      ? isMetric
        ? [
            `核對 ${subject} 的 ${focus} 所屬期間、幣別與 reported／adjusted 口徑`,
            `比較 ${subject} 的 ${focus} 與前期變化，並拆解主要驅動因素`,
            `用 ${subject} 最新營收、獲利率與自由現金流交叉驗證 ${focus}`,
            `列出目前回答 ${subject} 的 ${focus} 尚缺哪些可核實資料`
          ]
        : [
            `把 ${subject} 的上方資料拆成已確認事實、推論與尚待核實項目`,
            `追查 ${subject} 最近一季最影響目前結論的營運變化`,
            `比較 ${subject} 與主要同業在目前問題上的差異`,
            `列出 ${subject} 目前資料仍無法回答的關鍵缺口`
          ]
      : isMetric
        ? [
            `Verify ${subject}'s ${focus} by period, currency, and reported or adjusted basis`,
            `Compare ${subject}'s ${focus} with prior periods and explain the main drivers`,
            `Cross-check ${subject}'s ${focus} against revenue, margins, and free cash flow`,
            `Identify the missing evidence needed to verify ${subject}'s ${focus}`
          ]
        : [
            `Break ${subject}'s latest evidence into operating drivers and risks`,
            `Review ${subject}'s latest quarter and management guidance`,
            `Compare ${subject} with key peers on recent performance and valuation`,
            `List what remains unverified in the current ${subject} data`
          ]
  return normalizeFollowups(candidates, context)
}

export function serializeFollowups(
  answer: string,
  suggestions: string[]
): string {
  return serializeFollowupContent(answer, suggestions)
}
