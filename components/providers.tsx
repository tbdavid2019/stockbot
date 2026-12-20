'use client'

import * as React from 'react'
import { ThemeProvider as NextThemesProvider } from 'next-themes'
import { ThemeProviderProps } from 'next-themes/dist/types'
import { TooltipProvider } from '@/components/ui/tooltip'
import { PriceColorProvider } from '@/lib/hooks/use-price-color'

export function Providers({ children, ...props }: ThemeProviderProps) {
  return (
    <NextThemesProvider {...props}>
      <PriceColorProvider>
        <TooltipProvider>{children}</TooltipProvider>
      </PriceColorProvider>
    </NextThemesProvider>
  )
}
