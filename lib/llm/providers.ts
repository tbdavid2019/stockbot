import { isSafeApiBaseUrl } from '@/lib/security-url'

export interface ProviderCandidate {
  name: string
  baseURL: string
  apiKey: string
  model: string
  toolModel: string
  isByok?: boolean
}

export interface DecisionKeys {
  openAiApiKey?: string
  typesafeApiKey?: string
}

/**
 * Extracts explicit Decision Engine keys (OpenAI / TypeSafe) from BYOK config.
 * Only forwards keys when the provider is explicitly OpenAI (or the baseURL is api.openai.com),
 * preventing custom third-party `sk-...` keys from leaking to OpenAI Decisions API.
 */
export function extractByokDecisionKeys(userKeyOrConfig?: unknown): DecisionKeys {
  if (!userKeyOrConfig) return {}

  let parsed: Record<string, unknown> | null = null
  if (typeof userKeyOrConfig === 'string') {
    const trimmed = userKeyOrConfig.trim()
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      try {
        const obj = JSON.parse(trimmed)
        if (obj && typeof obj === 'object') parsed = obj as Record<string, unknown>
      } catch {
        return {}
      }
    } else if (trimmed.startsWith('sk-') && !trimmed.startsWith('gsk_') && trimmed.length > 20) {
      return { openAiApiKey: trimmed }
    }
  } else if (typeof userKeyOrConfig === 'object') {
    parsed = userKeyOrConfig as Record<string, unknown>
  }

  if (!parsed) return {}

  const apiKey = typeof parsed.apiKey === 'string' ? parsed.apiKey.trim() : undefined
  const provider = parsed.provider ? String(parsed.provider).toLowerCase() : undefined
  const baseURL = typeof parsed.baseURL === 'string' ? parsed.baseURL.toLowerCase() : ''
  const isOfficialOpenAi =
    provider === 'openai' ||
    (!provider && baseURL.includes('api.openai.com')) ||
    (!provider && !baseURL && Boolean(apiKey?.startsWith('sk-') && !apiKey.startsWith('gsk_')))

  let openAiApiKey: string | undefined
  let typesafeApiKey: string | undefined

  if (isOfficialOpenAi && apiKey) {
    openAiApiKey = apiKey
  }
  if (provider === 'typesafe' || provider === 'jev') {
    typesafeApiKey = apiKey
  }
  if (typeof parsed.typesafeApiKey === 'string' && parsed.typesafeApiKey.trim()) {
    typesafeApiKey = parsed.typesafeApiKey.trim()
  }
  if (typeof parsed.openAiApiKey === 'string' && parsed.openAiApiKey.trim()) {
    openAiApiKey = parsed.openAiApiKey.trim()
  }

  return { openAiApiKey, typesafeApiKey }
}

/**
 * Single source of truth for LLM provider & BYOK failover resolution across
 * Server Actions and API Routes.
 */
export function getProviderCandidates(userKeyOrConfig?: unknown): ProviderCandidate[] {
  const candidates: ProviderCandidate[] = []

  // 0. User client BYOK (zero server retention)
  if (userKeyOrConfig) {
    let parsedConfig: Record<string, unknown> | null = null

    if (typeof userKeyOrConfig === 'string') {
      const trimmed = userKeyOrConfig.trim()
      if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
        try {
          const obj = JSON.parse(trimmed)
          if (obj && typeof obj === 'object') parsedConfig = obj as Record<string, unknown>
        } catch {}
      } else if (trimmed.length > 5) {
        if (trimmed.startsWith('gsk_')) {
          candidates.push({
            name: 'User Groq Key [openai/gpt-oss-20b]',
            baseURL: 'https://api.groq.com/openai/v1',
            apiKey: trimmed,
            model: 'openai/gpt-oss-20b',
            toolModel: 'openai/gpt-oss-20b',
            isByok: true
          })
        } else if (trimmed.startsWith('sk-')) {
          candidates.push({
            name: 'User OpenAI Key [gpt-4o-mini]',
            baseURL: 'https://api.openai.com/v1',
            apiKey: trimmed,
            model: 'gpt-4o-mini',
            toolModel: 'gpt-4o-mini',
            isByok: true
          })
        } else if (trimmed.startsWith('AIza')) {
          candidates.push({
            name: 'User Gemini Key [gemini-flash-latest]',
            baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/',
            apiKey: trimmed,
            model: 'gemini-flash-latest',
            toolModel: 'gemini-flash-latest',
            isByok: true
          })
        }
      }
    } else if (typeof userKeyOrConfig === 'object') {
      parsedConfig = userKeyOrConfig as Record<string, unknown>
    }

    if (parsedConfig && typeof parsedConfig.apiKey === 'string') {
      const k = parsedConfig.apiKey.trim()
      if (k.length > 5 && typeof parsedConfig.model === 'string' && parsedConfig.model.trim()) {
        const providerName = typeof parsedConfig.provider === 'string' ? parsedConfig.provider : 'custom'
        const baseURL =
          typeof parsedConfig.baseURL === 'string' && parsedConfig.baseURL.trim()
            ? parsedConfig.baseURL.trim()
            : 'https://api.openai.com/v1'
        const safeCheck = isSafeApiBaseUrl(baseURL)
        if (!safeCheck.safe) {
          console.warn('[getProviderCandidates] Rejected unsafe BYOK baseURL:', baseURL, safeCheck.reason)
        } else {
          const model = parsedConfig.model.trim()
          const toolModel =
            typeof parsedConfig.toolModel === 'string' && parsedConfig.toolModel.trim()
              ? parsedConfig.toolModel.trim()
              : model
          candidates.push({
            name: `User BYOK [${providerName}: ${toolModel}]`,
            baseURL,
            apiKey: k,
            model,
            toolModel,
            isByok: true
          })
        }
      }
    }
  }

  // 1. Primary model config
  const primaryKey = process.env.PRIMARY_API_KEY || process.env.OPENAI_API_KEY
  const primaryBaseUrl =
    process.env.PRIMARY_BASE_URL ||
    process.env.OPENAI_BASE_URL ||
    'https://api.openai.com/v1'
  const primaryModel =
    process.env.PRIMARY_MODEL ||
    process.env.MAIN_MODEL ||
    process.env.MODEL ||
    'gpt-4o-mini'
  const primaryToolModel =
    process.env.PRIMARY_TOOL_MODEL || process.env.TOOL_MODEL || primaryModel

  if (primaryKey) {
    candidates.push({
      name: `Primary [Tool: ${primaryToolModel} | Chat: ${primaryModel}]`,
      baseURL: primaryBaseUrl,
      apiKey: primaryKey,
      model: primaryModel,
      toolModel: primaryToolModel
    })
  }

  // 2. Numbered fallbacks (1..10)
  for (let i = 1; i <= 10; i++) {
    const fbKey =
      process.env[`FALLBACK_${i}_API_KEY`] ||
      process.env[`FALLBACK_${i}_KEY`] ||
      process.env[`LLM_FALLBACK_${i}_KEY`]
    if (fbKey) {
      const fbUrl =
        process.env[`FALLBACK_${i}_BASE_URL`] ||
        process.env[`FALLBACK_${i}_URL`] ||
        process.env[`LLM_FALLBACK_${i}_URL`] ||
        'https://api.groq.com/openai/v1'
      const fbModel =
        process.env[`FALLBACK_${i}_MODEL`] ||
        process.env[`LLM_FALLBACK_${i}_MODEL`] ||
        'openai/gpt-oss-20b'
      const fbToolModel =
        process.env[`FALLBACK_${i}_TOOL_MODEL`] ||
        process.env[`LLM_FALLBACK_${i}_TOOL_MODEL`] ||
        fbModel

      candidates.push({
        name: `Fallback #${i} [Tool: ${fbToolModel} | Chat: ${fbModel}]`,
        baseURL: fbUrl,
        apiKey: fbKey,
        model: fbModel,
        toolModel: fbToolModel
      })
    }
  }

  // 3. Named providers
  const groqKey = process.env.GROQ_API_KEY || process.env.FALLBACK_API_KEY
  if (groqKey) {
    const groqUrl =
      process.env.GROQ_BASE_URL ||
      process.env.FALLBACK_BASE_URL ||
      'https://api.groq.com/openai/v1'
    const groqModel =
      process.env.GROQ_MODEL ||
      process.env.FALLBACK_MODEL ||
      'openai/gpt-oss-20b'
    const groqToolModel = process.env.GROQ_TOOL_MODEL || groqModel

    candidates.push({
      name: `Groq [Tool: ${groqToolModel} | Chat: ${groqModel}]`,
      baseURL: groqUrl,
      apiKey: groqKey,
      model: groqModel,
      toolModel: groqToolModel
    })
    if (groqModel !== 'openai/gpt-oss-120b') {
      candidates.push({
        name: 'Groq Backup [openai/gpt-oss-120b]',
        baseURL: groqUrl,
        apiKey: groqKey,
        model: 'openai/gpt-oss-120b',
        toolModel: 'openai/gpt-oss-120b'
      })
    }
  }

  const geminiKey = process.env.GEMINI_API_KEY
  if (geminiKey) {
    const geminiUrl =
      process.env.GEMINI_BASE_URL ||
      'https://generativelanguage.googleapis.com/v1beta/openai/'
    const geminiModel = process.env.GEMINI_MODEL || 'gemini-flash-latest'
    candidates.push({
      name: `Google Gemini [${geminiModel}]`,
      baseURL: geminiUrl,
      apiKey: geminiKey,
      model: geminiModel,
      toolModel: geminiModel
    })
  }

  const deepseekKey = process.env.DEEPSEEK_API_KEY
  if (deepseekKey) {
    const dsModel = process.env.DEEPSEEK_MODEL || 'deepseek-chat'
    candidates.push({
      name: `DeepSeek Official [${dsModel}]`,
      baseURL: process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com/v1',
      apiKey: deepseekKey,
      model: dsModel,
      toolModel: dsModel
    })
  }

  const uniqueCandidates: ProviderCandidate[] = []
  const seen = new Set<string>()
  for (const c of candidates) {
    const key = `${c.baseURL}::${c.apiKey}::${c.model}`
    if (!seen.has(key)) {
      seen.add(key)
      uniqueCandidates.push(c)
    }
  }

  return uniqueCandidates
}
