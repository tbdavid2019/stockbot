import { useCallback, useRef, type MutableRefObject } from 'react'
import {
  IME_POST_COMPOSITION_GUARD_MS,
  isImeComposingEvent,
  type KeyboardEventLike
} from '@/lib/ime-core'

export {
  IME_POST_COMPOSITION_GUARD_MS,
  isImeComposingEvent,
  type KeyboardEventLike
}

export function useImeGuard(): {
  isComposingRef: MutableRefObject<boolean>
  lastCompositionEndRef: MutableRefObject<number>
  onCompositionStart: () => void
  onCompositionEnd: () => void
  isImeEvent: (event: KeyboardEventLike) => boolean
  blockImeEnterSubmit: (event: React.KeyboardEvent<HTMLInputElement>) => void
} {
  const isComposingRef = useRef(false)
  const lastCompositionEndRef = useRef(0)

  const onCompositionStart = useCallback(() => {
    isComposingRef.current = true
  }, [])

  const onCompositionEnd = useCallback(() => {
    isComposingRef.current = false
    lastCompositionEndRef.current = Date.now()
  }, [])

  const isImeEvent = useCallback((event: KeyboardEventLike): boolean => {
    return isImeComposingEvent(
      event,
      isComposingRef.current,
      lastCompositionEndRef.current
    )
  }, [])

  const blockImeEnterSubmit = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>): void => {
      if (event.key === 'Enter' && isImeEvent(event)) {
        event.preventDefault()
      }
    },
    [isImeEvent]
  )

  return {
    isComposingRef,
    lastCompositionEndRef,
    onCompositionStart,
    onCompositionEnd,
    isImeEvent,
    blockImeEnterSubmit
  }
}
