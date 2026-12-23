const DEFAULT_ANSWERBOOK_BASE_URL = 'https://answerbook.david888.com'

const TAIWAN_CATALOGS = ['TW0050', 'TW0051', 'TW_POPULAR_ETF']
const US_CATALOGS = ['SP500', 'nasdaq100', 'dowjones', 'US_SECTOR_ETF', 'BOND_ETF', 'COMMODITY_CRYPTO_ETF']
const FUTURES_CATALOGS = ['ENERGY_FUTURES', 'METALS_FUTURES', 'AGRI_FUTURES', 'INDEX_RATES_FUTURES']
const FX_CATALOGS = ['MAJOR_FX', 'ASIA_FX']

function parseCatalog(payload: unknown): Map<string, string> {
  const stocks = new Map<string, string>()
  if (!payload || typeof payload !== 'object') return stocks

  for (const value of Object.values(payload as Record<string, unknown>)) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) continue
    for (const [symbol, name] of Object.entries(
      value as Record<string, unknown>
    )) {
      if (typeof name === 'string' && name.trim()) {
        const upper = symbol.toUpperCase()
        stocks.set(upper, name.trim())
        stocks.set(upper.replace('.', '-'), name.trim())
        stocks.set(upper.replace(/\.(TW|TWO)$/, ''), name.trim())
      }
    }
  }

  return stocks
}

export async function resolveMarketCatalogName(
  symbol: string
): Promise<string | undefined> {
  const rawUpper = symbol.split(':').pop()?.toUpperCase() || ''
  const code = rawUpper.replace(/\.(TW|TWO)$/, '')
  if (!code) return undefined

  const catalogs = rawUpper.endsWith('=F') || rawUpper === '^VIX'
    ? FUTURES_CATALOGS
    : rawUpper.endsWith('=X') || rawUpper === 'DX-Y.NYB'
      ? FX_CATALOGS
      : /^\d{4,6}[A-Z]?$/.test(code)
        ? TAIWAN_CATALOGS
        : US_CATALOGS
  const baseUrl = (
    process.env.ANSWERBOOK_BASE_URL || DEFAULT_ANSWERBOOK_BASE_URL
  ).replace(/\/+$/, '')

  const responses = await Promise.allSettled(
    catalogs.map(async catalog => {
      const response = await fetch(`${baseUrl}/${catalog}`, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(1800),
        next: { revalidate: 3600 }
      })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      return parseCatalog(await response.json())
    })
  )

  for (const response of responses) {
    if (response.status !== 'fulfilled') continue
    const name = response.value.get(code)
    if (name) return name
  }

  return undefined
}
