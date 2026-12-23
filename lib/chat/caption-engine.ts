import "server-only"

import { generateText } from "ai"
import { createOpenAICompatible } from "@ai-sdk/openai-compatible"
import { getProviderCandidates } from "@/lib/llm/providers"
import { safeProviderFetch } from "@/lib/security-fetch"
import {
  buildFollowupContext,
  contextDerivedFallback,
  normalizeFollowups,
  parseFollowupResponse,
  serializeFollowups
} from "@/lib/chat/followup-context"
import type { Message } from "@/lib/types"

interface CaptionAIState {
  get: () => { messages: Message[] }
}

export type ComparisonSymbolObject = {
  symbol: string
  position: "SameScale"
}

export async function generateCaptionWithProvider(
  symbol: string,
  comparisonSymbols: ComparisonSymbolObject[],
  toolName: string,
  aiState: CaptionAIState,
  contextData: string | undefined,
  userApiKey?: string
): Promise<string> {
  const stockString =
    comparisonSymbols.length === 0
      ? symbol
      : [symbol, ...comparisonSymbols.map(obj => obj.symbol)].join(', ')

  const researchTools = new Set([
    'searchFinancialWeb',
    'readWebPage',
    'readFinancialReport',
    'answerFinancialMetric',
    'showStockCompanyProfile'
  ])
  const tradingviewWidgetTools = new Set([
    'showMarketOverview',
    'showMarketHeatmap',
    'showETFHeatmap',
    'showTrendingStocks',
    'showStockScreener'
  ])
  const macroTools = new Set([
    'showEconomicCalendar',
    'showMacroFactorRegime',
    'showMacroRiskRegime',
    'showStockdataMacroDataset',
    'showPolymarketSentiment',
    'showTransmissionChain'
  ])
  const rankingOrListTools = new Set([
    'showStockPredictions',
    'showMarketInstitutionalLeaderboard',
    'showStockdataRankings',
    'showStockdataList',
    'showStockdataSectorRotation',
    'showEarningsCalls',
    'showCompanyNetwork',
    'showGovProcurement'
  ])

  const isResearchSynthesis = researchTools.has(toolName)
  const isWidgetTool = tradingviewWidgetTools.has(toolName)
  const isMacroTool = macroTools.has(toolName)
  const isRankingOrListTool = rankingOrListTools.has(toolName)
  const isMultiMasterCard = toolName === 'analyzeStockWithAI'

  const latestUserQuestion = [...(aiState.get().messages || [])]
    .reverse()
    .find(
      message =>
        message.role === 'user' &&
        typeof message.content === 'string' &&
        message.content.trim()
    )?.content as string | undefined

  const researchSystemMessage = `\
You are the synthesis stage of a live financial research agent.

Live provider evidence is supplied below. The UI may show either source links or a source card ABOVE your answer. Your job is to answer the user's actual question from that evidence, not to describe the search operation.

Rules:
- Start with a direct answer. Never repeat the search query as if it were an answer.
- Never output generic filler such as "以上是 ... 的最新即時市場情報與動態數據分析".
- For a company-business question, explain what the company does, its core products/services, customers or distribution model, and how it makes money when the evidence supports those points.
- For one requested financial metric, state the value first, then its reporting period, currency, and whether it is reported, adjusted, or an estimate. Do not confuse EBITDA with operating income or net income. Cite the source title inline. If the exact metric cannot be verified from the supplied evidence, say so plainly and identify the closest verified figure without presenting it as EBITDA.
- For a broad financial-and-valuation request, synthesize only evidence-backed values for the latest reporting period. Prioritize revenue and growth, gross/operating/net margins, EPS, operating/free cash flow, leverage, and valuation multiples. Omit unavailable fields rather than inventing them.
- Distinguish verified facts from inference. If the provided evidence is insufficient, state the missing point precisely instead of inventing it.
- Refer to the evidence as "上方搜尋結果" or "上方資料" because the source card is above the answer.
- Answer in the same language as the user's latest question. Chinese must use Traditional Chinese.
- Keep the main answer focused and useful. Return the answer only; a separate follow-up pass handles next questions.
`

  const widgetSystemMessage = `\
You are a senior Cross-Asset Market Strategist providing concise commentary below an interactive TradingView widget (${toolName}) rendered ABOVE your message.

### Strict Rules
- **Card Position**: The interactive TradingView widget is rendered ABOVE your text. Always say "如上方所示" or "以上是"; NEVER say "以下是" or "如下所示".
- **Zero-Hallucination on Client Widgets**: Because the TradingView iframe renders live tiles on the client browser, NEVER claim to read specific hidden rows, percentage gainers/losers, or stock names that do NOT appear in 【最新即時數據】 below.
- **Ground Every Figure**: Summarize ONLY the verified index futures, US Treasury yields, commodities, macro sentiment, and StockData leaders explicitly present in 【最新即時數據】 below, and briefly explain what dimensions to inspect in the interactive TradingView panel above (e.g., sector rotation, bond yields, or volume leaders).
- **Concise & Complete**: Write 3 short, crisp bullet points (about 120–240 words total). Finish every sentence cleanly.
- **Language**: Reply in the same language as the user's latest question (Traditional Chinese if Chinese). Return only the answer body without follow-up markers.

${contextData ? `【最新即時數據】：\n${contextData}\n` : ''}
`

  const macroSystemMessage = `\
You are a senior Global Macro & Cross-Asset Strategist summarizing live macro data already rendered in a card ABOVE your message.

### Strict Rules
- **Card Position**: The macro dashboard / economic calendar card is rendered ABOVE your text. Always say "如上方所示" or "以上是"; NEVER say "以下是" or "如下所示".
- **Stay 100% On-Topic**: This is a macro / cross-asset / economic-calendar view, NOT a single-stock K-line chart.
  - NEVER treat internal identifiers like "GLOBAL-MACRO", "US-FDDK-REGIME", "STOCKDATA-MACRO", "POLYMARKET-SENTIMENT", or "GLOBAL-MACRO-REGIME" as a stock ticker or company.
  - NEVER invent stock technical analysis (moving averages, support/resistance, candlestick curves), company profit margins, supply chains, or peer valuations.
- **Ground Every Claim in the Supplied Data**: Directly answer the user's question using ONLY the actual events, yields, futures, commodities, Polymarket probabilities, or regime indicators in 【最新即時數據】 below.
  - Name the actual upcoming or released economic indicators (e.g., Core PCE, Durable Goods Orders, Building Permits, GDP, CPI, NFP) and their actual / forecast / previous figures if present.
  - Briefly explain what matters for bond yields, equities, or risk appetite without fabricating missing numbers.
- **Concise & Complete**: Write 3 short, clear bullet points (about 150–300 words total). Finish every sentence cleanly.
- **Language**: Reply in the same language as the user's latest question (Traditional Chinese if Chinese). Return only the answer body without follow-up markers.

${contextData ? `【最新即時數據】：\n${contextData}\n` : ''}
`

  const rankingSystemMessage = `\
You are a senior Quantitative Equity Strategist summarizing a live ranking, list, schedule, or institutional dataset card already rendered ABOVE your message.

### Strict Rules
- **Card Position**: The data card is rendered ABOVE your text. Always say "如上方所示" or "以上是"; NEVER say "以下是" or "如下所示".
- **Stay 100% On-Topic**: Summarize ONLY the actual items, rankings, model consensus, conference dates, corporate network, or procurement records provided in 【最新即時數據】 below.
  - NEVER apply a single-stock technical moving-average template to a multi-stock ranking or list.
  - NEVER fabricate numbers, tickers, dates, or warnings that are not in the supplied data. If a field is unavailable or empty, state that plainly.
- **Concise & Complete**: Write 3 short, clear bullet points (about 150–300 words total) answering the user's question directly. Finish every sentence cleanly.
- **Language**: Reply in the same language as the user's latest question (Traditional Chinese if Chinese). Return only the answer body without follow-up markers.

${contextData ? `【最新即時數據】：\n${contextData}\n` : ''}
`

  const singleStockSystemMessage = `\
You are a senior Equity Analyst & Market Strategist providing concise, grounded commentary for the card rendered ABOVE your message.

### Strict Rules
- **Card Position**: All charts, quotes, financials, and analysis cards for「${stockString}」are rendered ABOVE your text. Always say "如上方所示" or "以上是"; NEVER say "以下是" or "如下所示". Never apologize for being unable to load a chart.
- **Evidence First**: Directly answer the user's latest question using ONLY verified values in 【最新即時數據】 when provided (live price, % change, MA20/MA60 trend, 1Y range, volume ratio, PE, revenue, EBITDA, EPS, FCF, or quant output). NEVER invent exact prices, margins, EPS, or ratios that are not present in 【最新即時數據】.
${isMultiMasterCard ? '- **Multi-Master Streaming Note**: 上方卡片正在即時向後端串流 16 位投資大師與圓桌辯論結果；請僅根據【最新即時數據】提供的即時價格、均線趨勢與核心財務數據做背景提要，嚴禁在結果尚未串流完成前捏造任何大師的多空立場或圓桌結論。\n' : ''}- **Concise & Complete**: Focus on 3 high-signal points relevant to what the user asked (about 180–320 words total) — e.g., key takeaway from the card, core fundamental/technical context, and main catalyst or risk. Finish every sentence cleanly.
- **Language**: Reply in the same language as the user's latest question (Traditional Chinese if Chinese). Return only the answer body without follow-up markers.

${contextData ? `【最新即時數據】：\n${contextData}\n` : ''}
`

  const captionSystemMessage = isResearchSynthesis
    ? researchSystemMessage
    : isWidgetTool
      ? widgetSystemMessage
      : isMacroTool
        ? macroSystemMessage
        : isRankingOrListTool
          ? rankingSystemMessage
          : singleStockSystemMessage

  const rawMessages = aiState.get().messages || []
  const followupContext = buildFollowupContext(rawMessages, {
    symbol: stockString,
    toolName,
    question: latestUserQuestion || symbol,
    resultContext: contextData
  })

  const messagesToModel: {
    role: 'system' | 'user' | 'assistant'
    content: string
  }[] = isResearchSynthesis
    ? [
        {
          role: 'system',
          content: captionSystemMessage
        },
        {
          role: 'user',
          content: `使用者原始問題：${latestUserQuestion || symbol}\n\n最近對話與工具紀錄：\n${followupContext.transcript || '無'}\n\n檢索查詢：${symbol}\n\n可用即時來源：\n${contextData || '沒有取得可用來源'}\n\n請只回答原始問題，不要輸出續問標記。`
        }
      ]
    : isWidgetTool || isMacroTool || isRankingOrListTool
      ? [
          {
            role: 'system',
            content: captionSystemMessage
          },
          {
            role: 'user',
            content: `使用者問題：${latestUserQuestion || symbol}\n\n最近對話脈絡（前幾輪出現過的指標與數值可作為延續參考）：\n${followupContext.transcript || '無'}\n\n請結合上方【最新即時數據】與對話脈絡直接回答使用者的問題，重點精簡完整，切勿捏造未出現的數據或套用個股技術分析模板。只輸出回答正文，不要輸出續問標記。`
          }
        ]
      : [
          {
            role: 'system',
            content: captionSystemMessage
          },
          {
            role: 'user',
            content: `使用者問題：${latestUserQuestion || symbol}\n\n最近對話脈絡：\n${followupContext.transcript || '無'}\n\n請依據上方數據與對話脈絡，針對「${stockString}」提供精簡且可核實的解說。只輸出回答正文，不要輸出續問標記。`
          }
        ]

  // 支援 2~3 個候選提供商容錯，並提供足夠超時與輸出 Token 預算（涵蓋 Reasoning 模型內部思考 Token，避免句中截斷）
  const candidates = getProviderCandidates(userApiKey).slice(
    0,
    isResearchSynthesis ? 3 : 2
  )

  for (const candidate of candidates) {
    try {
      const client = createOpenAICompatible({
        name: 'stockbotModelProvider',
        baseURL: candidate.baseURL,
        apiKey: candidate.apiKey,
        ...(candidate.isByok ? { fetch: safeProviderFetch } : {})
      })
      const timeoutMs = isResearchSynthesis ? 14000 : 12000
      const result = await generateText({
        model: client.chatModel(candidate.model),
        abortSignal: AbortSignal.timeout(timeoutMs),
        maxOutputTokens: isResearchSynthesis ? 1600 : 1400,
        maxRetries: 0,
        temperature: isResearchSynthesis ? 0.2 : 0.3,
        messages: messagesToModel
      })

      if (result.text && result.text.trim().length > 0) {
        return result.text.trim()
      }
    } catch (err: any) {
      console.warn(
        `[Caption Fallback] ${candidate.name} failed:`,
        err?.message || err
      )
    }
  }

  if (isResearchSynthesis) {
    return getResearchFallbackCaption(
      latestUserQuestion || symbol,
      contextData,
      toolName
    )
  }

  return getSmartFallbackCaption(
    symbol,
    toolName,
    latestUserQuestion,
    contextData
  )
}

function getResearchFallbackCaption(
  question: string,
  contextData?: string,
  toolName?: string
): string {
  if (toolName === 'answerFinancialMetric') {
    return `目前無法從上方即時來源可靠核實「${question}」的精確數值與財報期間；為避免把其他科目誤當成答案，本次不提供推估值。`
  }
  if (toolName === 'showStockCompanyProfile') {
    try {
      const payload = JSON.parse(contextData || '{}') as Record<string, unknown>
      const data =
        payload.data &&
        typeof payload.data === 'object' &&
        !Array.isArray(payload.data)
          ? (payload.data as Record<string, unknown>)
          : payload
      const name =
        typeof data.name === 'string'
          ? data.name
          : typeof data.company_name === 'string'
            ? data.company_name
            : ''
      const summary =
        typeof data.business_summary === 'string'
          ? data.business_summary.trim()
          : ''
      if (summary) return `${name || question} 主要從事：${summary}`
      if (name)
        return `目前可確認公司為「${name}」，但上方資料沒有提供可核實的業務簡介，暫不自行推測。`
    } catch {
      // Fall through to the evidence-safe generic fallback.
    }
  }
  const trimmedContext = (contextData || '').trim()
  if (trimmedContext.startsWith('{') && trimmedContext.endsWith('}')) {
    try {
      const parsed = JSON.parse(trimmedContext) as {
        status?: string
        warnings?: string[]
        data?: unknown
      }
      const warningList = Array.isArray(parsed.warnings)
        ? parsed.warnings.filter(w => typeof w === 'string' && w.trim())
        : []
      if (parsed.status === 'unavailable') {
        const reason = warningList.length > 0 ? warningList.join('；') : '目前查無可核實的即時資料。'
        return `如上方卡片所示，本次查詢暫時無法取得完整數據：${reason} 請補充明確市場與股票代號（如 TWSE:2330、NASDAQ:NVDA）後再試。`
      }
      if (warningList.length > 0) {
        return `如上方卡片所示，資料已載入，注意事項：${warningList.join('；')}。`
      }
      return `如上方卡片所示，已完成即時資料檢索，請參考上方表格與數據明細。`
    } catch {
      // Fall through to plain-text line parsing below
    }
  }

  const evidence = trimmedContext
    .split('\n')
    .map(line => line.replace(/\s*\|\s*網址:.+$/i, '').trim())
    .filter(Boolean)
    .slice(0, 3)

  if (evidence.length === 0) {
    return `即時檢索目前沒有取得足以回答「${question}」的可靠資料，暫時無法據此下結論。`
  }

  return `根據上方即時檢索資料，目前可確認的重點是：\n\n${evidence.map(item => `- ${item}`).join('\n')}`
}

function getSmartFallbackCaption(
  symbol: string,
  toolName = 'card',
  question?: string,
  contextData?: string
): string {
  if (toolName === 'showEconomicCalendar' && contextData) {
    try {
      const parsed = JSON.parse(contextData) as {
        asOfDate?: string
        topEvents?: string[]
        yields?: string[]
        futures?: string[]
        commodities?: string[]
      }
      const events = Array.isArray(parsed.topEvents) ? parsed.topEvents.slice(0, 6) : []
      const yields = Array.isArray(parsed.yields) ? parsed.yields.slice(0, 4) : []
      const futures = Array.isArray(parsed.futures) ? parsed.futures.slice(0, 4) : []
      const parts: string[] = [
        `如上方卡片所示，已為您整理全球重大總經日曆與跨資產即時風向${parsed.asOfDate ? `（截至 ${parsed.asOfDate}）` : ''}：`
      ]
      if (events.length > 0) {
        parts.push(`**重點總經事件**\n${events.map(e => `- ${e}`).join('\n')}`)
      }
      if (yields.length > 0) {
        parts.push(`**美債殖利率參考**：${yields.join('｜')}`)
      }
      if (futures.length > 0) {
        parts.push(`**指數期貨動向**：${futures.join('｜')}`)
      }
      if (parts.length > 1) return parts.join('\n\n')
    } catch {
      // Fall through to generic fallback
    }
  }

  if (toolName === 'showStockNews' && contextData) {
    return `如上方卡片所示，${symbol} 最新重大動態與財報情報已為您即時彙整：\n\n${contextData}\n\n若需進一步剖析各項消息對營運體質或估值的影響，可點擊下方快捷追問。`
  }

  if (toolName === 'showCompanyNetwork' && contextData) {
    try {
      const parsed = JSON.parse(contextData)
      if (parsed.name) {
        const parts = [
          `如上方卡片所示，依據經濟部商業司公開登記索引，${parsed.name}（統編：${parsed.id}）實收資本額為 ${parsed.capital}，登記代表人為 ${parsed.representative}。`,
          parsed.downstreamAffiliatesCount > 0
            ? `旗下轉投資與子公司群共計 ${parsed.downstreamAffiliatesCount} 家（包含 ${parsed.downstream.map((d: any) => d.stockCode ? `${d.name} [${d.stockCode}]` : d.name).join('、')} 等關聯事業）。`
            : '',
          parsed.upstreamAffiliatesCount > 0
            ? `上層主要法人股東包括 ${parsed.upstream.join('、')}。`
            : '',
          `若需深入檢視股權穿透與關聯實體，可點擊上方「開啟互動關係圖譜」查看完整的視覺化圖譜。`
        ].filter(Boolean)
        return parts.join('\n\n')
      }
    } catch {
      // Fall through to generic fallback
    }
  }

  if (toolName === 'showGovProcurement' && contextData) {
    try {
      const parsed = JSON.parse(contextData)
      if (parsed.isGeneralSearch) {
        if (parsed.isUnavailable) {
          return `如上方卡片所示，目前 ToBid 台灣政府採購公開情報服務暫時無法連線；稍後可再次嘗試查詢「${parsed.query}」之最新標案紀錄。`
        }
        const parts = [
          `如上方卡片所示，依據 ToBid 台灣政府採購公開情報統計，關鍵字「${parsed.query}」之最新標案與採購預告：`,
          `共彙整 ${parsed.recentTendersCount || 0} 筆相關決標或招標案件，以及 ${parsed.forecastsCount || 0} 筆未來採購預告。`,
          `詳細標案案號、預算與得標廠商明細已完整呈現於上方卡片。`
        ]
        return parts.join('\n\n')
      }
      if (parsed.company?.name) {
        let complianceMsg = '🛡️ 政府採購投標資格：正常合規，無停權或拒絕往來紀錄。'
        if (parsed.complianceStatus === 'debarred') {
          complianceMsg = '⚠️ 【重大風控警示】該公司目前處於《政府採購法》第 101 條停權列管狀態（拒絕往來廠商），暫無法投標任何公部門採購案件。'
        } else if (parsed.complianceStatus === 'unknown') {
          complianceMsg = 'ℹ️ 政府採購停權狀態：待連線核實（未取得合規清單紀錄）。'
        }

        const parts = [
          `如上方卡片所示，依據 ToBid 台灣政府採購公開情報統計，${parsed.company.name}（${parsed.company.legalName}）：`,
          complianceMsg,
          parsed.hasReport
            ? `歷年參與政府標案累計得標 ${parsed.totalWins?.toLocaleString()} 案（投標 ${parsed.totalParticipations?.toLocaleString()} 次，勝率 ${parsed.winRatePct?.toFixed(1)}%），累積得標總金額逾 NT$ ${parsed.knownAwardTotal ? (parsed.knownAwardTotal / 100_000_000).toFixed(0) + ' 億' : '0 元'}。`
            : '',
          parsed.topClients?.length > 0
            ? `主要發包客戶機關集中於：${parsed.topClients.map((c: any) => c.unit).join('、')}。`
            : '',
          `詳細開標實況與標案明細已完整呈現於上方卡片。`
        ].filter(Boolean)
        return parts.join('\n\n')
      }
    } catch {
      // Fall through to generic fallback
    }
  }
  if (contextData) {
    return `根據上方資料，目前可確認的重點已整理在卡片中；未提供的數值不做推估。`
  }
  return `如上方卡片所示，${symbol} 的資料已呈現；目前先回答${question ? `「${question}」` : '本次問題'}。`
}

async function safeGenerateCaption(
  symbol: string,
  comparisonSymbols: ComparisonSymbolObject[],
  toolName: string,
  aiState: CaptionAIState,
  contextData: string | undefined,
  userApiKey?: string
): Promise<string> {
  try {
    return await generateCaptionWithProvider(
      symbol,
      comparisonSymbols,
      toolName,
      aiState,
      contextData,
      userApiKey
    )
  } catch (err: any) {
    console.warn(
      `[safeGenerateCaption] Error in ${toolName} for ${symbol}:`,
      err?.message || err
    )
    const researchTools = new Set([
      'searchFinancialWeb',
      'readWebPage',
      'readFinancialReport',
      'answerFinancialMetric',
      'showStockCompanyProfile'
    ])
    if (researchTools.has(toolName)) {
      const latestUserQuestion = [...(aiState.get().messages || [])]
        .reverse()
        .find(
          message =>
            message.role === 'user' &&
            typeof message.content === 'string' &&
            message.content.trim()
        )?.content as string | undefined
      return getResearchFallbackCaption(
        latestUserQuestion || symbol,
        contextData,
        toolName
      )
    }
    return getSmartFallbackCaption(symbol)
  }
}

export async function _generateCaption(
  symbol: string,
  comparisonSymbols: ComparisonSymbolObject[],
  toolName: string,
  aiState: CaptionAIState,
  contextData?: string,
  userApiKey?: string
): Promise<string> {
  try {
    const answer = await safeGenerateCaption(
      symbol,
      comparisonSymbols,
      toolName,
      aiState,
      contextData,
      userApiKey
    )
    return await appendContextualFollowups(
      answer,
      {
        symbol,
        toolName,
        question: getLatestUserQuestion(aiState) || symbol,
        resultContext: contextData
      },
      aiState,
      userApiKey
    )
  } catch (error) {
    console.warn(
      `[generateCaption] Failed for ${toolName} on ${symbol}:`,
      error
    )
    return getSmartFallbackCaption(symbol, toolName)
  }
}

export const generateCaption = _generateCaption

function getLatestUserQuestion(aiState: CaptionAIState): string {
  return (
    ([...(aiState.get().messages || [])]
      .reverse()
      .find(
        message =>
          message.role === 'user' &&
          typeof message.content === 'string' &&
          message.content.trim()
      )?.content as string | undefined) || ''
  )
}

export async function generateContextualFollowups(
  aiState: CaptionAIState,
  input: {
    symbol: string
    toolName: string
    question: string
    resultContext?: string
    company?: string
  },
  userApiKey?: string
): Promise<string[]> {
  const context = buildFollowupContext(aiState.get().messages || [], input)
  let partialSuggestions: string[] = []
  const instruction = `
You generate only actionable follow-up questions for a live financial research chat.
Return ONLY a JSON array of 2 to 4 strings. No markdown, explanation, invitation, or code fence.
Each string must be a complete question in ${context.language === 'zh-TW' ? 'Traditional Chinese' : 'English'}.
Continue the user's current topic. Use the actual symbol/company or macro topic from context. NEVER treat internal tool IDs like "GLOBAL-MACRO", "US-FDDK-REGIME", "EARNINGS-CALLS", or "GOV-PROCUREMENT" as a company name or stock ticker.
Ask about a concrete next fact, comparison, period, metric, macro impact, event, or missing evidence.
Do not repeat the current question, recent questions, or previous suggestions. Do not invent a company, ticker, price, date, or financial value.

Current topic/symbol: ${context.company || context.symbol}
Tool intent: ${context.toolName}
Current question: ${context.question}
Current result/evidence: ${context.resultContext || 'none'}
Recent conversation and tool records:
${context.transcript || 'none'}
`

  for (const candidate of getProviderCandidates(userApiKey).slice(0, 2)) {
    try {
      const client = createOpenAICompatible({
        name: 'stockbotModelProvider',
        baseURL: candidate.baseURL,
        apiKey: candidate.apiKey,
        ...(candidate.isByok ? { fetch: safeProviderFetch } : {})
      })
      const result = await generateText({
        model: client.chatModel(candidate.model),
        abortSignal: AbortSignal.timeout(5000),
        maxOutputTokens: 600,
        maxRetries: 0,
        temperature: 0.35,
        messages: [{ role: 'system', content: instruction }]
      })
      const suggestions = normalizeFollowups(
        parseFollowupResponse(result.text),
        context
      )
      if (suggestions.length >= 2) return suggestions
      partialSuggestions = suggestions
    } catch (error: any) {
      console.warn('[Followup] provider failed:', error?.message || error)
    }
  }
  return normalizeFollowups(
    [...partialSuggestions, ...contextDerivedFallback(context)],
    context
  )
}

export async function appendContextualFollowups(
  answer: string,
  input: {
    symbol: string
    toolName: string
    question: string
    resultContext?: string
    company?: string
  },
  aiState: CaptionAIState,
  userApiKey?: string
): Promise<string> {
  const suggestions = await generateContextualFollowups(aiState, input, userApiKey)
  return serializeFollowups(answer, suggestions)
}

