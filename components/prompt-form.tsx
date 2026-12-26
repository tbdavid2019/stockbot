'use client'

import * as React from 'react'
import Textarea from 'react-textarea-autosize'
import { useActions, useUIState } from '@ai-sdk/rsc'
import { Paperclip, FileText, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { nanoid } from 'nanoid'

import { UserMessage, SpinnerMessage } from './stocks/message'
import { type AI } from '@/lib/chat/actions'
import { Button } from '@/components/ui/button'
import { IconArrowDown, IconClose } from '@/components/ui/icons'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip'
import { useEnterSubmit } from '@/lib/hooks/use-enter-submit'
import { useLocalStorage } from '@/lib/hooks/use-local-storage'
import { useUserApiKey } from '@/lib/hooks/use-user-api-key'

interface AttachedDocument {
  filename: string
  title?: string
  pages?: number
  content: string
  size?: number
}

export function PromptForm({
  input,
  setInput
}: {
  input: string
  setInput: (value: string) => void
}) {
  const { formRef, onKeyDown, onCompositionStart, onCompositionEnd } = useEnterSubmit()
  const inputRef = React.useRef<HTMLTextAreaElement>(null)
  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const { submitUserMessage } = useActions()
  const [, setMessages] = useUIState<typeof AI>()
  const { serializedConfig, config: userKeyConfig, openDialog } = useUserApiKey()
  const [lang] = useLocalStorage<'zh' | 'en'>('stockbot_lang', 'zh')

  const [attachedDoc, setAttachedDoc] = React.useState<AttachedDocument | null>(null)
  const [isUploading, setIsUploading] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [isDesktop, setIsDesktop] = React.useState(false)

  React.useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const mq = window.matchMedia('(min-width: 640px)')
    const sync = () => setIsDesktop(mq.matches)
    sync()
    mq.addEventListener?.('change', sync)
    return () => mq.removeEventListener?.('change', sync)
  }, [])

  // Only auto-focus on desktop fine-pointer devices to avoid popping OS keyboard on mobile load
  React.useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(pointer: fine)').matches &&
      inputRef.current
    ) {
      inputRef.current.focus()
    }
  }, [])

  const handleFileUpload = async (file: File) => {
    if (!file) return

    if (file.size > 25 * 1024 * 1024) {
      toast.error(lang === 'en' ? 'File size must not exceed 25MB.' : '檔案大小不能超過 25MB')
      return
    }

    setIsUploading(true)
    const toastId = toast.loading(
      lang === 'en'
        ? `Parsing ${file.name} via 2MD AnyDoc...`
        : `正在透過 2MD AnyDoc 解析 ${file.name}...`
    )

    try {
      const formData = new FormData()
      formData.append('file', file)

      const res = await fetch('/api/parse-document', {
        method: 'POST',
        body: formData
      })

      const data = await res.json().catch(() => ({}))

      if (!res.ok || !data.success) {
        throw new Error(data.error || (lang === 'en' ? 'File parsing failed' : '檔案解析失敗'))
      }

      setAttachedDoc({
        filename: data.filename || file.name,
        title: data.title,
        pages: data.pages,
        content: data.content,
        size: data.size || file.size
      })

      toast.success(
        lang === 'en'
          ? `${file.name} parsed${data.pages ? ` (${data.pages} pages)` : ''}.`
          : `${file.name} 解析完成${data.pages ? ` (共 ${data.pages} 頁)` : ''}`,
        { id: toastId }
      )
    } catch (err: unknown) {
      console.error('Upload document error:', err)
      const msg = err instanceof Error ? err.message : lang === 'en' ? 'Check file format' : '請確認檔案格式'
      toast.error(lang === 'en' ? `Parse failed: ${msg}` : `解析失敗: ${msg}`, {
        id: toastId
      })
    } finally {
      setIsUploading(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const handleSubmitForm = async () => {
    if (isSubmitting || isUploading) return
    const value = input.trim()
    if (!value && !attachedDoc) return

    if (userKeyConfig && !userKeyConfig.model?.trim()) {
      toast.error(lang === 'en' ? 'Please select a model in BYOK settings first.' : '請先在自備金鑰設定選擇模型')
      openDialog()
      return
    }

    const previousInput = input
    const currentDoc = attachedDoc
    const optimisticId = nanoid()

    let userDisplayNode: React.ReactNode
    let fullPromptPayload: string

    if (currentDoc) {
      userDisplayNode = (
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-accent border border-border text-accent-foreground text-xs font-semibold">
            <FileText className="size-3.5 shrink-0" aria-hidden="true" />
            <span>
              {lang === 'en' ? 'Attachment: ' : '附件財報/文件：'}
              {currentDoc.filename}
            </span>
            {currentDoc.pages ? (
              <span className="text-xs opacity-80">
                ({currentDoc.pages} {lang === 'en' ? 'p.' : '頁'})
              </span>
            ) : null}
          </div>
          <p className="text-sm">
            {value ||
              '請詳細解讀並深度分析這份財報/文件，包含關鍵財務數據、毛利率、自由現金流、營收成長、主要風險與大師投資評價。'}
          </p>
        </div>
      )

      fullPromptPayload = `【使用者上傳附件文件 (${currentDoc.filename})】\n<uploaded_document filename="${encodeURIComponent(currentDoc.filename)}">\n${currentDoc.content}\n</uploaded_document>\n\n【使用者分析指令/提問】：\n${value || '請詳細解讀並深度分析這份財報/文件，包含關鍵財務數據、毛利率、自由現金流、營收成長趨勢、主要風險與大師投資評價。'}`
    } else {
      userDisplayNode = value
      fullPromptPayload = value
    }

    setIsSubmitting(true)
    setInput('')
    setAttachedDoc(null)

    const pendingId = `pending-${nanoid()}`
    setMessages(currentMessages => [
      ...currentMessages,
      {
        id: optimisticId,
        display: <UserMessage>{userDisplayNode}</UserMessage>
      },
      {
        id: pendingId,
        display: <SpinnerMessage />
      }
    ])

    try {
      const responseMessage = await submitUserMessage(fullPromptPayload, serializedConfig)
      setMessages(currentMessages =>
        currentMessages.map(m => (m.id === pendingId ? responseMessage : m))
      )
    } catch (err: unknown) {
      console.error('[PromptForm] submitUserMessage failed:', err)
      // Restore draft & attached document so the user never loses work on transient errors
      setInput(previousInput)
      setAttachedDoc(currentDoc)
      setMessages(currentMessages =>
        currentMessages.filter(m => m.id !== optimisticId && m.id !== pendingId)
      )
      toast.error(
        lang === 'en'
          ? 'Request failed or timed out. Your message and attachment were restored.'
          : '送出失敗或連線逾時，已為您保留文字與附件，請重試。'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form
      ref={formRef}
      onSubmit={async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()

        if (typeof window !== 'undefined' && window.innerWidth < 600) {
          const field = e.currentTarget.elements.namedItem('message') as HTMLElement | null
          field?.blur()
        }

        await handleSubmitForm()
      }}
    >
      <input
        type="file"
        ref={fileInputRef}
        className="hidden"
        accept=".pdf,.doc,.docx,.xlsx,.xls,.csv,.txt,.md"
        aria-label={lang === 'en' ? 'Upload financial document' : '上傳財報或文件'}
        onChange={e => {
          const file = e.target.files?.[0]
          if (file) void handleFileUpload(file)
        }}
      />

      <div className="flex flex-col rounded-2xl border border-border bg-card p-2 sm:p-2.5 shadow-xs transition-all focus-within:border-foreground/50 focus-within:ring-1 focus-within:ring-primary/30">
        {attachedDoc && (
          <div className="mb-2 flex items-center gap-2 rounded-lg border border-border bg-accent/80 px-2.5 py-1.5 text-xs text-accent-foreground">
            <FileText className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="font-semibold truncate max-w-[220px] sm:max-w-xs">
              {attachedDoc.filename}
            </span>
            {attachedDoc.pages && (
              <span className="rounded bg-background/70 px-1.5 py-0.5 text-xs font-semibold">
                {attachedDoc.pages} {lang === 'en' ? 'pages' : '頁'}
              </span>
            )}
            <button
              type="button"
              onClick={() => setAttachedDoc(null)}
              className="ml-auto inline-flex size-6 items-center justify-center rounded-md hover:bg-background/60"
              aria-label={lang === 'en' ? 'Remove attachment' : '移除附件'}
              title={lang === 'en' ? 'Remove attachment' : '移除附件'}
            >
              <IconClose className="size-3.5" />
            </button>
          </div>
        )}

        <div className="flex items-end gap-1.5 sm:gap-2">
          <div className="flex shrink-0 items-center gap-1 pb-0.5">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  disabled={isUploading || isSubmitting}
                  className="size-9 rounded-full bg-card p-0 border border-border hover:border-foreground/40 text-foreground"
                  aria-label={
                    lang === 'en'
                      ? 'Upload financial report, PDF or spreadsheet'
                      : '上傳財報、年報、PDF 或 Excel 文件解讀'
                  }
                  onClick={() => fileInputRef.current?.click()}
                >
                  {isUploading ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Paperclip className="size-4" aria-hidden="true" />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {lang === 'en'
                  ? 'Upload financial report, PDF or spreadsheet'
                  : '上傳財報、年報、PDF 或 Excel 文件解讀'}
              </TooltipContent>
            </Tooltip>
          </div>

          <Textarea
            ref={inputRef}
            tabIndex={0}
            onKeyDown={onKeyDown}
            onCompositionStart={onCompositionStart}
            onCompositionEnd={onCompositionEnd}
            disabled={isSubmitting}
            aria-label={lang === 'en' ? 'Chat message input' : '輸入股票分析問題'}
            placeholder={
              attachedDoc
                ? isDesktop
                  ? lang === 'en'
                    ? 'Enter analysis prompt (e.g. margins, valuation)...'
                    : '輸入分析指令（例如：分析毛利率與自由現金流）...'
                  : lang === 'en'
                    ? 'Enter analysis prompt...'
                    : '輸入財報指令...'
                : isDesktop
                  ? lang === 'zh'
                    ? '輸入股票、問題或上傳財報（如：台積電、NVDA、SPCX）...'
                    : 'Message or upload reports (e.g. 2330, NVDA, SPCX)...'
                  : lang === 'zh'
                    ? '輸入股票或問題...'
                    : 'Ask a stock or question...'
            }
            className="flex-1 min-h-[40px] sm:min-h-[44px] max-h-48 resize-none bg-transparent px-2 py-2 text-base leading-relaxed focus-within:outline-none placeholder:text-sm sm:placeholder:text-base placeholder:whitespace-nowrap placeholder:overflow-hidden placeholder:text-ellipsis placeholder:text-muted-foreground disabled:opacity-60"
            spellCheck={false}
            autoComplete="off"
            autoCorrect="off"
            name="message"
            rows={1}
            value={input}
            onChange={e => setInput(e.target.value)}
          />

          <div className="flex shrink-0 items-center pb-0.5">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="submit"
                  size="icon"
                  className="size-9 rounded-xl shadow-2xs active:scale-95 transition-transform"
                  aria-label={lang === 'en' ? 'Send message' : '傳送訊息'}
                  disabled={(input.trim() === '' && !attachedDoc) || isUploading || isSubmitting}
                >
                  {isSubmitting ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <div className="rotate-180">
                      <IconArrowDown className="size-4" />
                    </div>
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {lang === 'en' ? 'Send message' : '傳送訊息 (Send)'}
              </TooltipContent>
            </Tooltip>
          </div>
        </div>
      </div>
    </form>
  )
}
