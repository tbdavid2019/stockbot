'use client'

import * as React from 'react'
import NumberFlow, { type Format } from '@number-flow/react'
import { cn } from '@/lib/utils'

export interface AnimatedNumberProps {
  value?: number | null
  prefix?: string
  suffix?: string
  format?: Format
  locales?: Intl.LocalesArgument
  className?: string
  fallback?: string
  trend?: number | ((oldValue: number, value: number) => number)
  willChange?: boolean
}

/**
 * Financial-grade odometer number transition powered by @number-flow/react.
 * Automatically respects prefers-reduced-motion, uses tabular numerals, and
 * safely renders a fallback dash for non-finite / missing numbers.
 */
export function AnimatedNumber({
  value,
  prefix,
  suffix,
  format,
  locales = 'en-US',
  className,
  fallback = '—',
  trend,
  willChange = false
}: AnimatedNumberProps) {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return <span className={cn('tabular-nums', className)}>{fallback}</span>
  }

  return (
    <NumberFlow
      value={value}
      prefix={prefix}
      suffix={suffix}
      format={format}
      locales={locales}
      trend={trend}
      willChange={willChange}
      respectMotionPreference
      className={cn('tabular-nums', className)}
    />
  )
}
