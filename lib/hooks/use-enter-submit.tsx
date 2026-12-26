import { useRef, type RefObject } from 'react'
import { useImeGuard } from '@/lib/ime'

export function useEnterSubmit(): {
  formRef: RefObject<HTMLFormElement>
  onKeyDown: (event: React.KeyboardEvent<HTMLTextAreaElement>) => void
  onCompositionStart: () => void
  onCompositionEnd: () => void
} {
  const formRef = useRef<HTMLFormElement>(null)
  const { onCompositionStart, onCompositionEnd, isImeEvent } = useImeGuard()

  const handleKeyDown = (
    event: React.KeyboardEvent<HTMLTextAreaElement>
  ): void => {
    if (event.key === 'Enter' && !event.shiftKey && !isImeEvent(event)) {
      formRef.current?.requestSubmit()
      event.preventDefault()
    }
  }

  return {
    formRef,
    onKeyDown: handleKeyDown,
    onCompositionStart,
    onCompositionEnd
  }
}
