import test from 'node:test'
import assert from 'node:assert/strict'
import {
  IME_POST_COMPOSITION_GUARD_MS,
  isImeComposingEvent
} from './ime-core.ts'

test('blocks Enter when nativeEvent.isComposing is true', () => {
  assert.equal(
    isImeComposingEvent({ key: 'Enter', nativeEvent: { isComposing: true } }),
    true
  )
})

test('blocks Enter when keyCode is 229 (IME Process)', () => {
  assert.equal(
    isImeComposingEvent({ key: 'Enter', nativeEvent: { keyCode: 229 } }),
    true
  )
  assert.equal(isImeComposingEvent({ key: 'Enter', keyCode: 229 }), true)
})

test('blocks Enter during active composition state', () => {
  assert.equal(isImeComposingEvent({ key: 'Enter' }, true, 0, 1000), true)
})

test('blocks Safari post-compositionend Enter within guard window', () => {
  const endAt = 1000
  assert.equal(
    isImeComposingEvent(
      { key: 'Enter' },
      false,
      endAt,
      endAt + IME_POST_COMPOSITION_GUARD_MS - 1
    ),
    true
  )
  assert.equal(
    isImeComposingEvent(
      { key: 'Enter' },
      false,
      endAt,
      endAt + IME_POST_COMPOSITION_GUARD_MS + 1
    ),
    false
  )
})

test('allows normal Enter submission outside composition', () => {
  assert.equal(
    isImeComposingEvent(
      { key: 'Enter', keyCode: 13, nativeEvent: { isComposing: false, keyCode: 13 } },
      false,
      0,
      5000
    ),
    false
  )
})
