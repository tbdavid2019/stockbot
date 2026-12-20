'use client'

import * as React from 'react'

/**
 * User-controlled market price color polarity:
 * - 'red-up': Taiwan / Asia convention (紅漲綠跌)
 * - 'green-up': US / International convention (綠漲紅跌)
 */
export type PriceColorMode = 'red-up' | 'green-up'

const STORAGE_KEY = 'stockbot_price_color_mode'

const RED_TEXT = 'text-[#A9471D] dark:text-[#F08A6C]'
const GREEN_TEXT = 'text-emerald-700 dark:text-emerald-400'
const RED_BADGE = 'bg-[#A9471D]/10 text-[#A9471D] border-[#A9471D]/25 dark:bg-[#F08A6C]/15 dark:text-[#F08A6C] dark:border-[#F08A6C]/30'
const GREEN_BADGE = 'bg-emerald-500/10 text-emerald-700 border-emerald-600/25 dark:bg-emerald-400/15 dark:text-emerald-300 dark:border-emerald-400/30'

interface PriceColorContextValue {
  mode: PriceColorMode
  setMode: (mode: PriceColorMode) => void
  toggleMode: () => void
  upTextClass: string
  downTextClass: string
  upBadgeClass: string
  downBadgeClass: string
  getChangeTextClass: (value: number) => string
  getChangeBadgeClass: (value: number) => string
  getDirectionGlyph: (value: number) => string
}

const defaultValue: PriceColorContextValue = {
  mode: 'red-up',
  setMode: () => {},
  toggleMode: () => {},
  upTextClass: RED_TEXT,
  downTextClass: GREEN_TEXT,
  upBadgeClass: RED_BADGE,
  downBadgeClass: GREEN_BADGE,
  getChangeTextClass: (v: number) =>
    v > 0 ? RED_TEXT : v < 0 ? GREEN_TEXT : 'text-muted-foreground',
  getChangeBadgeClass: (v: number) =>
    v > 0 ? RED_BADGE : v < 0 ? GREEN_BADGE : 'bg-muted text-muted-foreground border-border',
  getDirectionGlyph: (v: number) => (v > 0 ? '▲' : v < 0 ? '▼' : '')
}

const PriceColorContext = React.createContext<PriceColorContextValue>(defaultValue)

export function PriceColorProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = React.useState<PriceColorMode>('red-up')

  React.useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY)
      if (saved === 'red-up' || saved === 'green-up') {
        setModeState(saved)
      }
    } catch {}
  }, [])

  const setMode = React.useCallback((next: PriceColorMode) => {
    setModeState(next)
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
    } catch {}
  }, [])

  const toggleMode = React.useCallback(() => {
    setModeState(prev => {
      const next: PriceColorMode = prev === 'red-up' ? 'green-up' : 'red-up'
      try {
        window.localStorage.setItem(STORAGE_KEY, next)
      } catch {}
      return next
    })
  }, [])

  const value = React.useMemo<PriceColorContextValue>(() => {
    const isRedUp = mode === 'red-up'
    const upTextClass = isRedUp ? RED_TEXT : GREEN_TEXT
    const downTextClass = isRedUp ? GREEN_TEXT : RED_TEXT
    const upBadgeClass = isRedUp ? RED_BADGE : GREEN_BADGE
    const downBadgeClass = isRedUp ? GREEN_BADGE : RED_BADGE
    return {
      mode,
      setMode,
      toggleMode,
      upTextClass,
      downTextClass,
      upBadgeClass,
      downBadgeClass,
      getChangeTextClass: (v: number) =>
        v > 0 ? upTextClass : v < 0 ? downTextClass : 'text-muted-foreground',
      getChangeBadgeClass: (v: number) =>
        v > 0 ? upBadgeClass : v < 0 ? downBadgeClass : 'bg-muted text-muted-foreground border-border',
      getDirectionGlyph: (v: number) => (v > 0 ? '▲' : v < 0 ? '▼' : '')
    }
  }, [mode, setMode, toggleMode])

  return (
    <PriceColorContext.Provider value={value}>
      {children}
    </PriceColorContext.Provider>
  )
}

export function usePriceColor(): PriceColorContextValue {
  return React.useContext(PriceColorContext)
}
