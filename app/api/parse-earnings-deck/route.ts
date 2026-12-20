import { NextRequest, NextResponse } from 'next/server'
import { generateText } from 'ai'
import { createOpenAICompatible } from '@ai-sdk/openai-compatible'
import { readUrl2MD } from '@/lib/2md'
import { BoundedTtlCache } from '@/lib/cache-utils'
import { getProviderCandidates } from '@/lib/llm/providers'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'
import { isSafeExternalWebUrl, redactApiErrorMessage } from '@/lib/security-url'
import { safeProviderFetch } from '@/lib/security-fetch'

export const maxDuration = 60
export const dynamic = 'force-dynamic'

interface DeckCacheEntry {
  markdown: string
  aiSummary?: string
}

// Bounded 5-minute LRU cache to prevent unbounded memory growth
const deckCache = new BoundedTtlCache<DeckCacheEntry>({
  maxEntries: 60,
  defaultTtlMs: 300_000
})

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req)
    const rateLimit = checkRateLimit(`parse_deck:${ip}`, { maxRequests: 8, intervalMs: 60000 })
    if (!rateLimit.success) {
      return NextResponse.json(
        { success: false, error: '簡報解析請求過於頻繁，請於一分鐘後再試。' },
        { status: 429 }
      )
    }

    const body = await req.json().catch(() => null)
    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { success: false, error: '請求格式無效 (JSON 解析失敗)。' },
        { status: 400 }
      )
    }

    const { deckUrl, symbol, companyName, userKeyConfig } = body as {
      deckUrl?: unknown
      symbol?: unknown
      companyName?: unknown
      userKeyConfig?: unknown
    }

    if (!deckUrl || typeof deckUrl !== 'string') {
      return NextResponse.json(
        { success: false, error: '未提供法說會簡報連結 (deckUrl)' },
        { status: 400 }
      )
    }

    const safeUrlCheck = isSafeExternalWebUrl(deckUrl)
    if (!safeUrlCheck.safe) {
      return NextResponse.json(
        { success: false, error: `不安全的簡報連結：${safeUrlCheck.reason}` },
        { status: 400 }
      )
    }

    const targetSymbol = typeof symbol === 'string' && symbol.trim() ? symbol.trim() : '公司'
    const targetName = typeof companyName === 'string' && companyName.trim() ? companyName.trim() : targetSymbol

    const cachedEntry = deckCache.get(deckUrl)
    if (cachedEntry?.aiSummary) {
      return NextResponse.json({
        success: true,
        deckUrl,
        symbol: targetSymbol,
        companyName: targetName,
        aiSummary: cachedEntry.aiSummary,
        source: '2MD AnyDoc + AI Guidance Engine (Cached)'
      })
    }

    let parsedMarkdown = cachedEntry?.markdown || ''
    if (!parsedMarkdown) {
      try {
        parsedMarkdown = await readUrl2MD(deckUrl)
      } catch (readErr: unknown) {
        console.error('[parse-earnings-deck] 2MD Read error:', readErr)
        return NextResponse.json(
          { success: false, error: '無法讀取或解析該簡報檔案，請直接點擊簡報下載連結查閱。' },
          { status: 502 }
        )
      }
    }

    if (!parsedMarkdown || parsedMarkdown.trim().length < 50) {
      return NextResponse.json(
        { success: false, error: '簡報內容過短或上游伺服器限制存取，請點擊連結下載原檔。' },
        { status: 502 }
      )
    }

    deckCache.set(deckUrl, { markdown: parsedMarkdown })

    const truncatedContent = parsedMarkdown.slice(0, 16000)
    const prompt = `你是頂級機構法人資深半導體與科技股產業分析師。
請根據以下【${targetName} (${targetSymbol})】法人說明會簡報之萃取內容，精準提煉關鍵營運與財務指引：

【輸出要求（繁體中文）】：
請以精簡專業的條列格式回答：
1. **經營層營收與財務指引 (Guidance)**：下一季與全年營收預估、季增/年增率、毛利率與營業利益率展望區間。
2. **資本支出 (CapEx) 與產能規劃**：全年 CapEx 金額預估、主要投資項目（先進製程、封裝、廠房建設）、折舊費用趨勢。
3. **業務亮點與新技術/產品進展**：關鍵客戶需求動態、新架構/新產品量產時程、市場滲透率。
4. **潛在風險與營運逆風**：匯率變動、地緣政治、終端庫存調整或同業競爭壓力。

【簡報內容截錄】：
${truncatedContent}`

    const providers = getProviderCandidates(userKeyConfig).slice(0, 3)
    for (const provider of providers) {
      try {
        const client = createOpenAICompatible({
          name: 'stockbotModelProvider',
          baseURL: provider.baseURL,
          apiKey: provider.apiKey,
          fetch: safeProviderFetch
        })

        const { text } = await generateText({
          model: client.chatModel(provider.model),
          prompt,
          maxOutputTokens: 1200,
          maxRetries: 0,
          abortSignal: AbortSignal.timeout(15000)
        })

        const aiSummary = text.trim()
        if (aiSummary) {
          deckCache.set(deckUrl, { markdown: parsedMarkdown, aiSummary })
          return NextResponse.json({
            success: true,
            deckUrl,
            symbol: targetSymbol,
            companyName: targetName,
            aiSummary,
            source: '2MD AnyDoc + AI Guidance Engine'
          })
        }
      } catch (aiErr: unknown) {
        const msg = aiErr instanceof Error ? redactApiErrorMessage(aiErr.message, provider.apiKey) : String(aiErr)
        console.warn(`[parse-earnings-deck] ${provider.name} failed:`, msg)
      }
    }

    const cleanExcerpt = truncatedContent
      .split('\n')
      .filter(line => line.trim().length > 0)
      .slice(0, 30)
      .join('\n')

    const fallbackSummary = `### 法說會簡報摘要內容\n\n${cleanExcerpt}\n\n*(提示：已完成 2MD 簡報秒級解析，可點擊原檔連結查閱完整圖表)*`

    return NextResponse.json({
      success: true,
      deckUrl,
      symbol: targetSymbol,
      companyName: targetName,
      aiSummary: fallbackSummary,
      source: '2MD AnyDoc Fast Parser'
    })
  } catch (err: unknown) {
    console.error('[API /api/parse-earnings-deck] Error:', err)
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : '內部伺服器處理錯誤' },
      { status: 500 }
    )
  }
}
