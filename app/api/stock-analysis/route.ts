import { NextRequest, NextResponse } from 'next/server'
import http from 'node:http'
import https from 'node:https'

import { checkRateLimit, getClientIp } from '@/lib/rate-limit'

// Vercel Serverless Function 執行時間設定 (允許最多 60 秒)
export const maxDuration = 60
export const dynamic = 'force-dynamic'

// API 設定 - 優先使用正式 HTTPS 域名，備援節點使用 dns.glsoft.ai:6000
const AI_HEDGE_FUND_HOST = process.env.AI_HEDGE_FUND_HOST || 'hedgeapi.afpicapital.com'
const AI_HEDGE_FUND_PORT = process.env.AI_HEDGE_FUND_PORT || (AI_HEDGE_FUND_HOST.includes('afpicapital.com') ? '443' : '6000')
const AI_HEDGE_FUND_FALLBACK_HOST = process.env.AI_HEDGE_FUND_FALLBACK_HOST || 'dns.glsoft.ai'
const AI_HEDGE_FUND_FALLBACK_PORT = process.env.AI_HEDGE_FUND_FALLBACK_PORT || '6000'

interface TargetServer {
  host: string
  port: string | number
}

const TARGETS_TO_TRY: TargetServer[] = [
  { host: AI_HEDGE_FUND_HOST, port: AI_HEDGE_FUND_PORT },
  { host: AI_HEDGE_FUND_FALLBACK_HOST, port: AI_HEDGE_FUND_FALLBACK_PORT }
].filter(t => Boolean(t.host))

// 預設核心分析師團隊 (涵蓋全部 16 位傳奇投資大師與全方位量化分析模型)
const DEFAULT_ANALYSTS = [
  'warren_buffett',
  'cathie_wood',
  'michael_burry',
  'technical_analyst',
  'valuation_analyst',
  'sentiment_analyst',
  'wsb',
  'nancy_pelosi',
  'charlie_munger',
  'ben_graham',
  'peter_lynch',
  'bill_ackman',
  'fundamentals_analyst',
  'phil_fisher',
  'stanley_druckenmiller',
  'decision_model'
]

const MAX_RESPONSE_BYTES = 5 * 1024 * 1024 // 5 MB safety cap

function parsePythonJson(text: string): any {
  const sanitized = text
    .replace(/:\s*NaN\b/g, ': null')
    .replace(/:\s*Infinity\b/g, ': null')
    .replace(/:\s*-Infinity\b/g, ': null')
  return JSON.parse(sanitized)
}

function requestHedgeFundApi(
  host: string,
  port: string | number,
  path: string,
  method: 'GET' | 'POST',
  payload?: any,
  timeoutMs = 55000
): Promise<any> {
  return new Promise((resolve, reject) => {
    const postData = payload ? JSON.stringify(payload) : null
    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    }
    if (postData) {
      headers['Content-Length'] = String(Buffer.byteLength(postData))
    }

    const cleanHost = host.replace(/^https?:\/\//i, '').replace(/:\d+$/, '')
    const portNum = Number(port)
    const isHttps = portNum === 443 || host.startsWith('https://') || cleanHost.includes('afpicapital.com')
    const client = isHttps ? https : http

    const options = {
      hostname: cleanHost,
      port: portNum,
      path,
      method,
      headers,
      timeout: timeoutMs
    }

    const req = client.request(options, (res) => {
      const chunks: Buffer[] = []
      let totalBytes = 0
      res.on('data', (chunk) => {
        const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
        totalBytes += buf.length
        if (totalBytes > MAX_RESPONSE_BYTES) {
          req.destroy(new Error('Upstream response exceeded size limit'))
          return
        }
        chunks.push(buf)
      })
      res.on('end', () => {
        const data = Buffer.concat(chunks).toString('utf8')
        if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
          try {
            resolve(parsePythonJson(data))
          } catch (e: any) {
            reject(new Error(`解析分析數據失敗: ${e.message}`))
          }
        } else {
          try {
            const errJson = JSON.parse(data)
            reject(new Error(errJson.error || `API 回應代碼 ${res.statusCode}`))
          } catch {
            reject(new Error(`API 回應代碼 ${res.statusCode}: ${data.slice(0, 300)}`))
          }
        }
      })
    })

    req.on('error', (err) => reject(err))
    req.on('timeout', () => {
      req.destroy()
      reject(new Error('AI 分析連線超時（超過 55 秒）'))
    })

    if (postData) {
      req.write(postData)
    }
    req.end()
  })
}

// 查詢異步任務狀態
export async function GET(request: NextRequest) {
  try {
    const ip = getClientIp(request)
    const rateLimit = checkRateLimit(`task_status:${ip}`, { maxRequests: 60, intervalMs: 60000 })
    if (!rateLimit.success) {
      return NextResponse.json(
        { error: '請求過於頻繁，請稍後再試。' },
        { status: 429 }
      )
    }

    const searchParams = request.nextUrl.searchParams
    const rawTaskId = searchParams.get('taskId') || searchParams.get('task_id') || ''
    const taskId = rawTaskId.trim()

    // 嚴格白名單檢驗 taskId，防止路徑遍歷與字串注入
    if (!taskId || !/^[a-zA-Z0-9_-]{1,64}$/.test(taskId)) {
      return NextResponse.json({ error: '無效或缺少 taskId 參數格式' }, { status: 400 })
    }

    let taskData = null
    let lastError: any = null

    for (const target of TARGETS_TO_TRY) {
      try {
        taskData = await requestHedgeFundApi(
          target.host,
          target.port,
          `/api/task/${encodeURIComponent(taskId)}`,
          'GET',
          null,
          10000
        )
        if (taskData) break
      } catch (err: any) {
        lastError = err
      }
    }

    if (!taskData) {
      return NextResponse.json(
        { error: lastError?.message || '無法查詢任務狀態' },
        { status: 502 }
      )
    }

    return NextResponse.json(taskData)
  } catch (error: any) {
    return NextResponse.json(
      { error: `查詢任務錯誤: ${error.message}` },
      { status: 500 }
    )
  }
}

function normalizeTickerForBackend(sym: string): string {
  if (!sym) return ''
  let cleaned = sym.trim().toUpperCase()
  cleaned = cleaned.replace(/^(TWSE:|TPEX:|TPE:|ROCO:)/i, '')
  cleaned = cleaned.replace(/^(NASDAQ:|NYSE:|AMEX:|BATS:|ARCA:|INDEX:)/i, '')

  // Hong Kong stock normalization
  if (/^(HKEX|HKG|HK|HKE):/i.test(cleaned)) {
    const code = cleaned.replace(/^(HKEX|HKG|HK|HKE):/i, '').replace(/^0+/, '') || '700'
    return `${code.padStart(4, '0')}.HK`
  }
  const hkMatch = cleaned.match(/^0*(\d{1,5})\.HK$/i)
  if (hkMatch) {
    return `${hkMatch[1].padStart(4, '0')}.HK`
  }

  // Taiwan stock: 4-digit number like 1216, 2330 -> 1216.TW
  if (/^\d{4}$/.test(cleaned)) {
    return `${cleaned}.TW`
  }
  return cleaned
}

// 執行分析 (支援同步與異步任務模式)
export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request)
    const rateLimit = checkRateLimit(`stock_analysis:${ip}`, { maxRequests: 20, intervalMs: 60000 })
    if (!rateLimit.success) {
      return NextResponse.json(
        { error: '分析請求過於頻繁，請稍候再試。' },
        { status: 429 }
      )
    }

    const body = await request.json().catch(() => null)
    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { error: '請求格式無效 (JSON 解析失敗)' },
        { status: 400 }
      )
    }
    const {
      tickers,
      selectedAnalysts,
      modelName,
      modelProvider,
      enableRoundTable = true,
      roundTableRounds = 2,
      pointInTime,
      portfolio,
      startDate,
      endDate,
      async: isAsync = true
    } = body as Record<string, any>

    if (!tickers || typeof tickers !== 'string' || tickers.trim().length === 0 || tickers.length > 50) {
      return NextResponse.json(
        { error: '無效或缺少股票代碼 (tickers)' },
        { status: 400 }
      )
    }

    const safeRounds = Math.min(Math.max(Number.isFinite(Number(roundTableRounds)) ? Math.floor(Number(roundTableRounds)) : 2, 1), 5)
    const normalizedTicker = normalizeTickerForBackend(tickers)

    const allowedAnalystSet = new Set(DEFAULT_ANALYSTS)
    const analysts = Array.isArray(selectedAnalysts) && selectedAnalysts.length > 0
      ? selectedAnalysts.filter((a): a is string => typeof a === 'string' && allowedAnalystSet.has(a))
      : DEFAULT_ANALYSTS

    const requestPayload: Record<string, unknown> = {
      tickers: normalizedTicker,
      selectedAnalysts: analysts.length > 0 ? analysts : DEFAULT_ANALYSTS,
      enableRoundTable: Boolean(enableRoundTable),
      roundTableRounds: safeRounds,
      async: Boolean(isAsync)
    }

    if (pointInTime !== undefined) {
      requestPayload.pointInTime = Boolean(pointInTime)
    }

    if (portfolio && typeof portfolio === 'object') {
      requestPayload.portfolio = portfolio
    }

    if (startDate && typeof startDate === 'string') {
      requestPayload.startDate = startDate
    }

    if (endDate && typeof endDate === 'string') {
      requestPayload.endDate = endDate
    }

    if (modelProvider && typeof modelProvider === 'string') {
      requestPayload.modelProvider = modelProvider
    }

    const rawCash = body.initialCash ?? body.initial_cash ?? body.capital ?? body.cash
    if (rawCash !== undefined && rawCash !== null && rawCash !== '') {
      const parsedCash = Number(String(rawCash).replace(/,/g, ''))
      if (isNaN(parsedCash) || !isFinite(parsedCash)) {
        return NextResponse.json({ error: '初始金額 (initialCash) 必須為有效數字' }, { status: 400 })
      }
      if (parsedCash <= 0) {
        return NextResponse.json({ error: '初始金額 (initialCash) 不得為負數或零，必須大於 0' }, { status: 400 })
      }
      if (parsedCash < 100) {
        return NextResponse.json({ error: '初始金額 (initialCash) 數值過小，最低初始投資金額門檻為 100' }, { status: 400 })
      }
      requestPayload.initialCash = parsedCash
    }

    if (modelName) {
      requestPayload.modelName = modelName
    }

    console.log('Stock Analysis Request:', {
      ticker: normalizedTicker,
      analystCount: (requestPayload.selectedAnalysts as string[]).length,
      isAsync: Boolean(isAsync),
      roundTableRounds: safeRounds
    })

    let data = null
    let lastError: any = null

    // 優先嘗試異步端點 /api/analysis/async，若後端尚未支援則自動降級為同步
    for (const target of TARGETS_TO_TRY) {
      try {
        if (isAsync) {
          try {
            data = await requestHedgeFundApi(target.host, target.port, '/api/analysis/async', 'POST', requestPayload, 15000)
            if (data) break
          } catch {
            // 後端若未重啟或不支援 async 端點，嘗試直接向 /api/analysis 傳送 async: true
            data = await requestHedgeFundApi(target.host, target.port, '/api/analysis', 'POST', requestPayload, 55000)
            if (data) break
          }
        } else {
          data = await requestHedgeFundApi(target.host, target.port, '/api/analysis', 'POST', requestPayload, 55000)
          if (data) break
        }
      } catch (err: any) {
        lastError = err
        console.warn(`⚠️ Failed to connect to ${target.host}:${target.port}:`, err.message)
      }
    }

    if (!data) {
      return NextResponse.json(
        { error: lastError?.message || '無法連線至 AI 分析後端服務，請確認伺服器狀態。' },
        { status: 502 }
      )
    }

    console.log('✅ Analysis request accepted / processed')
    return NextResponse.json(data)

  } catch (error: any) {
    console.error('Stock analysis error:', error)
    return NextResponse.json(
      { error: `分析服務錯誤: ${error.message || '請稍後再試'}` },
      { status: 500 }
    )
  }
}

