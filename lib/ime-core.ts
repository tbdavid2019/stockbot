/**
 * Safari/WebKit may fire `compositionend` immediately before the `keydown`
 * Enter event that confirms a CJK IME candidate. Guarding a brief post-end
 * window prevents premature submission across Chrome, Firefox, and Safari.
 */
export const IME_POST_COMPOSITION_GUARD_MS = 120

export interface KeyboardEventLike {
  key?: string
  keyCode?: number
  isComposing?: boolean
  nativeEvent?: {
    isComposing?: boolean
    keyCode?: number
  }
}

export function isImeComposingEvent(
  event: KeyboardEventLike,
  isComposing = false,
  lastCompositionEndAt = 0,
  now = Date.now()
): boolean {
  if (isComposing) return true
  if (event.isComposing || event.nativeEvent?.isComposing) return true
  if (event.keyCode === 229 || event.nativeEvent?.keyCode === 229) return true
  if (
    lastCompositionEndAt > 0 &&
    now - lastCompositionEndAt < IME_POST_COMPOSITION_GUARD_MS
  ) {
    return true
  }
  return false
}
