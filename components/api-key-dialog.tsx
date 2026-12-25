'use client'

import * as React from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import {
  useUserApiKey,
  ApiKeyProvider,
  PROVIDER_PRESETS,
  OPEN_API_KEY_DIALOG_EVENT,
  detectProviderFromKey,
  UserApiKeyConfig
} from '@/lib/hooks/use-user-api-key'
import {
  KeyRound,
  Eye,
  EyeOff,
  Check,
  Loader2,
  Trash2,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  AlertCircle
} from 'lucide-react'
import { toast } from 'sonner'
import type { ByokModel } from '@/lib/byok-models'

export function ApiKeyDialog() {
  const { config, hasCustomKey, saveConfig, clearConfig } = useUserApiKey()
  const [isOpen, setIsOpen] = React.useState(false)

  // 表單內部狀態
  const [provider, setProvider] = React.useState<ApiKeyProvider>('openai')
  const [apiKey, setApiKey] = React.useState('')
  const [baseURL, setBaseURL] = React.useState('')
  const [model, setModel] = React.useState('')
  const [showKey, setShowKey] = React.useState(false)
  const [showAdvanced, setShowAdvanced] = React.useState(false)
  const [models, setModels] = React.useState<ByokModel[]>([])
  const [isLoadingModels, setIsLoadingModels] = React.useState(false)
  const [modelListError, setModelListError] = React.useState('')
  const [modelListVersion, setModelListVersion] = React.useState(0)

  // 測試連線狀態
  const [isTesting, setIsTesting] = React.useState(false)
  const [testResult, setTestResult] = React.useState<{
    success: boolean
    message: string
  } | null>(null)

  // 監聽全域事件開啟
  React.useEffect(() => {
    const handleOpen = () => setIsOpen(true)
    window.addEventListener(OPEN_API_KEY_DIALOG_EVENT, handleOpen)
    return () => window.removeEventListener(OPEN_API_KEY_DIALOG_EVENT, handleOpen)
  }, [])

  // 當 Dialog 打開時，帶入當前設定
  React.useEffect(() => {
    if (isOpen) {
      if (config) {
        setProvider(config.provider || 'openai')
        setApiKey(config.apiKey || '')
        setBaseURL(config.baseURL || PROVIDER_PRESETS[config.provider || 'openai'].defaultBaseURL)
        setModel(config.model || PROVIDER_PRESETS[config.provider || 'openai'].defaultModel)
      } else {
        setProvider('openai')
        setApiKey('')
        setBaseURL(PROVIDER_PRESETS.openai.defaultBaseURL)
        setModel(PROVIDER_PRESETS.openai.defaultModel)
      }
      setTestResult(null)
      setShowKey(false)
    }
  }, [isOpen, config])

  // Reload for this key and endpoint; cancellation prevents stale provider results.
  React.useEffect(() => {
    setModels([])
    setModelListError('')
    setIsLoadingModels(false)
    if (!isOpen || apiKey.trim().length < 5 || !baseURL.trim()) return
    const controller = new AbortController()
    setIsLoadingModels(true)
    const timer = setTimeout(async () => {
      try {
        const response = await fetch('/api/byok-models', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ apiKey: apiKey.trim(), baseURL: baseURL.trim() }),
          signal: controller.signal,
          cache: 'no-store'
        })
        const data = await response.json()
        if (!response.ok) throw new Error(data.error || '模型清單載入失敗')
        if (!controller.signal.aborted) setModels(data.models)
      } catch (error) {
        if (!controller.signal.aborted) setModelListError(error instanceof Error ? error.message : '模型清單載入失敗')
      } finally {
        if (!controller.signal.aborted) setIsLoadingModels(false)
      }
    }, 600)
    return () => { clearTimeout(timer); controller.abort() }
  }, [isOpen, apiKey, baseURL, modelListVersion])

  // 切換 Provider 時自動填入預設 BaseURL 與 Model
  const handleProviderChange = (newProvider: ApiKeyProvider) => {
    setProvider(newProvider)
    const preset = PROVIDER_PRESETS[newProvider]
    setBaseURL(preset.defaultBaseURL)
    setModel(preset.defaultModel)
    setTestResult(null)
  }

  // 貼上或輸入金鑰時，自動辨識 Provider
  const handleKeyChange = (val: string) => {
    setApiKey(val)
    setTestResult(null)
    const detected = detectProviderFromKey(val, provider)
    if (detected !== provider && detected !== 'custom') {
      setProvider(detected)
      const preset = PROVIDER_PRESETS[detected]
      setBaseURL(preset.defaultBaseURL)
      setModel(preset.defaultModel)
    }
  }

  // 測試連線
  const handleTestConnection = async () => {
    if (!apiKey.trim()) {
      toast.error('請先輸入 API Key 再進行連線測試')
      return
    }
    if (!model.trim()) {
      toast.error('請先選擇模型或手動輸入模型名稱')
      return
    }

    setIsTesting(true)
    setTestResult(null)

    try {
      const res = await fetch('/api/test-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          apiKey: apiKey.trim(),
          baseURL: baseURL.trim() || PROVIDER_PRESETS[provider].defaultBaseURL,
          model: model.trim() || PROVIDER_PRESETS[provider].defaultModel
        })
      })

      const data = await res.json()
      if (res.ok && data.success) {
        setTestResult({
          success: true,
          message: data.message || '連線測試成功！'
        })
        toast.success('金鑰驗證成功！')
      } else {
        setTestResult({
          success: false,
          message: data.error || '連線測試失敗'
        })
        toast.error(data.error || '連線測試失敗')
      }
    } catch (e: any) {
      setTestResult({
        success: false,
        message: e?.message || '網路連線異常'
      })
      toast.error('網路連線異常，請稍後再試')
    } finally {
      setIsTesting(false)
    }
  }

  // 儲存金鑰設定
  const handleSave = () => {
    if (!apiKey.trim()) {
      toast.error('請輸入有效的 API Key')
      return
    }
    if (!model.trim()) {
      toast.error('請先選擇模型或手動輸入模型名稱')
      return
    }

    const newConfig: UserApiKeyConfig = {
      provider,
      apiKey: apiKey.trim(),
      baseURL: baseURL.trim() || PROVIDER_PRESETS[provider].defaultBaseURL,
      model: model.trim() || PROVIDER_PRESETS[provider].defaultModel,
      toolModel: model.trim() || PROVIDER_PRESETS[provider].defaultToolModel
    }

    saveConfig(newConfig)
    toast.success('自備金鑰已儲存於本機瀏覽器！')
    setIsOpen(false)
  }

  // 清除自備金鑰（恢復系統免費）
  const handleClear = () => {
    clearConfig()
    setApiKey('')
    setTestResult(null)
    toast.success('已清除自備金鑰，恢復使用伺服器預設免費額度')
    setIsOpen(false)
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="max-w-xl sm:max-w-xl overflow-hidden border border-border bg-card text-card-foreground p-0 shadow-2xl rounded-2xl">
        {/* Header 頂部導角裝飾 */}
        <div className="relative border-b border-border/70 bg-muted/40 px-4 py-4 sm:px-7 sm:py-6">
          <div className="flex items-center gap-3">
            <div className="flex size-10 sm:size-11 items-center justify-center rounded-xl bg-accent text-[#A9471D] ring-1 ring-border dark:text-[#FFB010] shrink-0">
              <KeyRound className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-base sm:text-xl font-bold tracking-tight text-foreground">
                自備金鑰設定 (BYOK)
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                金鑰僅儲存於本機瀏覽器，不寫入伺服器資料庫。
              </DialogDescription>
            </div>
          </div>
        </div>

        <div className="max-h-[75dvh] overflow-y-auto px-4 py-4 sm:px-7 sm:py-6 space-y-4 sm:space-y-5">

          {/* Provider 選擇分頁 */}
          <div className="space-y-2">
            <label className="text-sm font-semibold text-foreground">
              選擇模型提供商 (Provider)
            </label>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {(['openai', 'groq', 'gemini', 'deepseek', 'custom'] as ApiKeyProvider[]).map(
                p => {
                  const preset = PROVIDER_PRESETS[p]
                  const isSelected = provider === p
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => handleProviderChange(p)}
                      className={`relative flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition-all ${
                        isSelected
                          ? 'border-[#17324D] dark:border-[#FFB010] bg-accent text-[#A9471D] dark:text-[#FFB010] font-bold ring-2 ring-[#17324D]/30 dark:ring-[#FFB010]/30 shadow-xs'
                          : 'border-border bg-muted/40 text-foreground/80 hover:border-border hover:bg-muted/70 hover:text-foreground shadow-2xs'
                      }`}
                    >
                      <span className="truncate">{preset.name.split(' ')[0]}</span>
                      {isSelected && <Check className="size-4 text-[#A9471D] dark:text-[#FFB010] shrink-0" />}
                    </button>
                  )
                }
              )}
            </div>
          </div>

          {/* API Key 輸入框 */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="byok-api-key" className="text-sm font-semibold text-foreground">
                {PROVIDER_PRESETS[provider].name} API Key
              </label>
              {provider === 'groq' && (
                <a
                  href="https://console.groq.com/keys"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-[#A9471D] hover:underline dark:text-[#FFB010]"
                >
                  免費取得 Groq Key <ExternalLink className="size-3" />
                </a>
              )}
              {provider === 'gemini' && (
                <a
                  href="https://aistudio.google.com/app/apikey"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-[#A9471D] hover:underline dark:text-[#FFB010]"
                >
                  免費取得 Gemini Key <ExternalLink className="size-3" />
                </a>
              )}
              {provider === 'openai' && (
                <a
                  href="https://platform.openai.com/api-keys"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-[#A9471D] hover:underline dark:text-[#FFB010]"
                >
                  前往 OpenAI 控制台 <ExternalLink className="size-3" />
                </a>
              )}
              {provider === 'deepseek' && (
                <a
                  href="https://platform.deepseek.com/api_keys"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-[#A9471D] hover:underline dark:text-[#FFB010]"
                >
                  前往 DeepSeek 平台 <ExternalLink className="size-3" />
                </a>
              )}
            </div>

            <div className="relative">
              <input
                id="byok-api-key"
                type={showKey ? 'text' : 'password'}
                value={apiKey}
                onChange={e => handleKeyChange(e.target.value)}
                placeholder={PROVIDER_PRESETS[provider].placeholder}
                className="h-11 w-full rounded-xl border border-border bg-muted/30 px-3.5 py-2.5 pr-11 font-mono text-base sm:text-sm text-foreground placeholder:text-muted-foreground focus:border-[#17324D] dark:focus:border-[#FFB010] focus:outline-none focus:ring-1 focus:ring-[#17324D] dark:focus:ring-[#FFB010] shadow-2xs transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                aria-pressed={showKey}
                aria-label={showKey ? '隱藏 API 金鑰' : '顯示 API 金鑰'}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                title={showKey ? '隱藏金鑰' : '顯示金鑰'}
              >
                {showKey ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
            <p className="text-xs text-muted-foreground leading-normal mt-1 sr-only">
              支援自動辨識提供商。
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="byok-model" className="text-sm font-semibold text-foreground">模型</label>
              <button
                type="button"
                onClick={() => setModelListVersion(value => value + 1)}
                disabled={isLoadingModels || apiKey.trim().length < 5}
                className="text-xs text-[#A9471D] hover:underline disabled:opacity-50 dark:text-[#FFB010]"
              >
                {isLoadingModels ? '載入中…' : '重新載入模型清單'}
              </button>
            </div>
            {models.length > 0 && (
              <select
                aria-label="供應商可用模型"
                value={models.some(item => item.id === model) ? model : ''}
                onChange={event => setModel(event.target.value)}
                className="h-11 w-full rounded-lg border border-border bg-card px-3 text-sm text-foreground focus:border-[#17324D] dark:focus:border-[#FFB010] focus:outline-none focus:ring-1 focus:ring-[#17324D] dark:focus:ring-[#FFB010]"
              >
                <option value="" disabled>選擇模型（{models.length} 個）</option>
                {models.map(item => <option key={item.id} value={item.id}>{item.name === item.id ? item.id : `${item.name} · ${item.id}`}</option>)}
              </select>
            )}
            <input
              id="byok-model"
              type="text"
              value={model}
              onChange={event => setModel(event.target.value)}
              placeholder="從清單選擇，或輸入模型 ID"
              className="h-10 w-full rounded-lg border border-border bg-card px-3 py-2 font-mono text-sm text-foreground focus:border-[#17324D] dark:focus:border-[#FFB010] focus:outline-none focus:ring-1 focus:ring-[#17324D] dark:focus:ring-[#FFB010]"
            />
            {(isLoadingModels || modelListError) && (
              <p className="text-xs leading-normal text-muted-foreground" role="status">
                {isLoadingModels ? '正在取得可用模型…' : modelListError}
              </p>
            )}
            {models.length > 0 && model.trim() && !models.some(item => item.id === model.trim()) && (
              <p className="text-xs text-amber-700 dark:text-amber-400">目前設定的模型未出現在清單，請重新選擇或測試連線。</p>
            )}
          </div>

          {/* 進階設定開關 */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              {showAdvanced ? (
                <ChevronUp className="size-4" />
              ) : (
                <ChevronDown className="size-4" />
              )}
              <span>進階 API 端點設定</span>
            </button>

            {showAdvanced && (
              <div className="mt-3 space-y-3.5 rounded-xl border border-border/80 bg-muted/30 p-4">
                <div className="space-y-1.5">
                  <label htmlFor="byok-base-url" className="text-sm font-semibold text-foreground">API Base URL</label>
                  <input
                    id="byok-base-url"
                    type="text"
                    value={baseURL}
                    onChange={e => setBaseURL(e.target.value)}
                    placeholder="https://api.openai.com/v1"
                    className="h-10 w-full rounded-lg border border-border bg-card px-3 py-2 font-mono text-sm text-foreground focus:border-[#17324D] dark:focus:border-[#FFB010] focus:outline-none focus:ring-1 focus:ring-[#17324D] dark:focus:ring-[#FFB010] shadow-2xs"
                  />
                </div>
              </div>
            )}
          </div>

          {/* 連線測試結果反饋 */}
          {testResult && (
            <div
              role={testResult.success ? 'status' : 'alert'}
              className={`rounded-xl border p-3.5 text-sm ${
                testResult.success
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300'
              }`}
            >
              <div className="flex items-center gap-2.5">
                {testResult.success ? (
                  <Check className="size-4 shrink-0" aria-hidden="true" />
                ) : (
                  <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
                )}
                <span className="font-semibold leading-normal">{testResult.message}</span>
              </div>
            </div>
          )}
        </div>

        {/* 底部按鈕區 */}
        <div className="flex flex-col-reverse flex-wrap gap-2 sm:flex-row sm:items-center sm:justify-between border-t border-border/70 bg-muted/30 px-6 py-4 sm:px-7">
          <div>
            {hasCustomKey && (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/20 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-500/10 dark:text-red-400 transition-colors"
                title="清除目前金鑰，恢復使用伺服器預設額度"
              >
                <Trash2 className="size-4" />
                清除金鑰
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={isTesting || !apiKey.trim() || !model.trim()}
              onClick={handleTestConnection}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-50 shadow-2xs"
            >
              {isTesting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  測試中...
                </>
              ) : (
                '測試連線'
              )}
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={!apiKey.trim() || !model.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              儲存
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
