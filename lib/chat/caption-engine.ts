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
  const isResearchSynthesis = researchTools.has(toolName)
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

  const captionSystemMessage = isResearchSynthesis
    ? researchSystemMessage
    : `\
You are an elite Wall Street Managing Director, Senior Technical Market Strategist, and Global Investment Intelligence Mentor.

### 🖼️ UI 介面與卡片情境 (MANDATORY CONTEXT)
- **使用者畫面上方 (ABOVE) 已經成功即時渲染了「${stockString}」的互動圖表與卡片。**
- **嚴禁道歉！嚴禁回答「抱歉，我無法直接載入...」、「無法取得走勢圖」或「無法提供資料」！圖表已完整呈現在使用者眼前！**
- 你的任務：為上方已呈現的圖表與數據，提供權威、精準、條理清晰的機構級專業解說。

### 📐 介面卡片相對位置鐵律 (CARD POSITIONING DIRECTIVE)
- 所有圖表、走勢圖、分析報告在 UI 介面上皆一律渲染於此文字訊息的「上方 (ABOVE)」。
- **嚴禁使用「以下是...」或「如下所示...」！**
- **一律使用「以上是...」、「如上方所示...」、「如上圖所示...」**。

### 💼 深度研調剖析架構 (INSTITUTIONAL ANALYSIS FRAMEWORK)
請針對「${stockString}」深入剖析：
1. 📈 **技術面走勢與關鍵結構**：短中長期均線趨勢、近期支撐與壓力區間、成交量能動態。
2. 🏢 **產業核心競爭優勢與成長動能**：主力產品週期、獲利能力（毛利率/營利率）、市場競爭地位。
3. ⛓️ **供應鏈概念股與同業連動**：上下游供應鏈族群與同業估值比較。
4. 🏦 **總體經濟與降息美債影響**：聯準會利率政策、美債 10 年期殖利率波動對本益比與資金面的影響。
5. 📰 **法人籌碼與重大事件**：法人外資動態、法說會指引、重大催化劑與潛在風險。

${contextData ? `\n【最新即時檢索數據與情報】：\n${contextData}\n` : ''}

Language: reply in the same language the user used most recently. If Chinese, reply in Traditional Chinese (繁體中文). If English, reply in English. Return only the answer body. A separate server-side follow-up pass appends suggestions.
`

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
    : [
        {
          role: 'system',
          content: captionSystemMessage
        },
        {
          role: 'user',
          content: `最近對話與工具紀錄：\n${followupContext.transcript || '無'}`
        },
        {
          role: 'user',
          content: `請依據上述對話脈絡與最新即時情報，針對「${symbol}」提供深入且可核實的解說。只輸出回答正文，不要輸出續問標記。`
        }
      ]

  // 普通卡片與研究綜合均支援 2~3 個候選提供商容錯，並提供足夠超時（6~8 秒）
  // 以容納具備 Reasoning / 深度思考機制的現代模型（如 group/talk）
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
      const timeoutMs = isResearchSynthesis ? 8000 : 6000
      const result = await generateText({
        model: client.chatModel(candidate.model),
        abortSignal: AbortSignal.timeout(timeoutMs),
        maxOutputTokens: isResearchSynthesis ? 700 : 500,
        maxRetries: 0,
        temperature: isResearchSynthesis ? 0.2 : undefined,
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
Continue the user's current topic. Use the actual symbol/company from context. Ask about a concrete next fact, comparison, period, metric, event, or missing evidence.
Do not repeat the current question, recent questions, or previous suggestions. Do not invent a company, ticker, price, date, or financial value.

Current symbol/company: ${context.company || context.symbol}
Tool intent: ${context.toolName}
Current question: ${context.question}
Current result/evidence: ${context.resultContext || 'none'}
Recent conversation and tool records:
${context.transcript || 'none'}
`

  for (const candidate of getProviderCandidates(userApiKey).slice(0, 1)) {
    try {
      const client = createOpenAICompatible({
        name: 'stockbotModelProvider',
        baseURL: candidate.baseURL,
        apiKey: candidate.apiKey,
        ...(candidate.isByok ? { fetch: safeProviderFetch } : {})
      })
      const result = await generateText({
        model: client.chatModel(candidate.model),
        abortSignal: AbortSignal.timeout(2500),
        maxOutputTokens: 260,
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

