/**
 * SSRF 防禦與安全 Base URL 驗證模組（純 JS，無 Node.js 內建模組相依，可安全用於 Client/Edge/Node）
 * 防止惡意使用者透過 BYOK 自訂端點或外部網址探測內部網路與雲端中繼服務 (169.254.169.254)
 */

const TRUSTED_DOMAINS = [
  'api.openai.com',
  'api.groq.com',
  'generativelanguage.googleapis.com',
  'api.deepseek.com',
  'openrouter.ai',
  'api.together.xyz',
  'api.fireworks.ai',
  'api.mistral.ai',
  'api.anthropic.com',
  'api.perplexity.ai'
]

const FORBIDDEN_DNS_REBIND_SUFFIXES = [
  '.nip.io',
  '.sslip.io',
  '.xip.io',
  '.traefik.me',
  '.localtest.me',
  '.vcap.me',
  '.lvh.me'
]

const IPV4_REGEX = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/

function isPrivateIPv4(ip: string): boolean {
  const match = IPV4_REGEX.exec(ip)
  if (!match) return false
  const parts = [Number(match[1]), Number(match[2]), Number(match[3]), Number(match[4])]
  if (parts.some(n => Number.isNaN(n) || n < 0 || n > 255)) return false

  const [p0, p1] = parts
  if (p0 === 0) return true // 0.0.0.0/8
  if (p0 === 10) return true // 10.0.0.0/8
  if (p0 === 100 && p1 >= 64 && p1 <= 127) return true // 100.64.0.0/10 CGNAT
  if (p0 === 127) return true // 127.0.0.0/8 Loopback
  if (p0 === 169 && p1 === 254) return true // 169.254.0.0/16 Link-local & Metadata
  if (p0 === 172 && p1 >= 16 && p1 <= 31) return true // 172.16.0.0/12
  if (p0 === 192 && p1 === 168) return true // 192.168.0.0/16
  if (p0 >= 224) return true // 224.0.0.0/4 Multicast & 240.0.0.0/4 Reserved

  return false
}

function expandIPv6Groups(rawIp: string): number[] | null {
  let work = rawIp.toLowerCase().trim()
  const lastColon = work.lastIndexOf(':')
  if (lastColon !== -1 && work.slice(lastColon + 1).includes('.')) {
    const v4 = work.slice(lastColon + 1)
    const parts = v4.split('.').map(Number)
    if (parts.length !== 4 || parts.some(n => Number.isNaN(n) || n < 0 || n > 255)) {
      return null
    }
    const g1 = ((parts[0] << 8) | parts[1]).toString(16)
    const g2 = ((parts[2] << 8) | parts[3]).toString(16)
    work = `${work.slice(0, lastColon)}:${g1}:${g2}`
  }

  const halves = work.split('::')
  if (halves.length > 2) return null

  const left = halves[0] ? halves[0].split(':') : []
  const right = halves.length === 2 && halves[1] ? halves[1].split(':') : []
  const missing = 8 - (left.length + right.length)
  if (halves.length === 2 ? missing < 1 : missing !== 0) return null

  const full = [...left, ...Array<string>(halves.length === 2 ? missing : 0).fill('0'), ...right]
  if (full.length !== 8) return null

  const nums = full.map(g => {
    if (!/^[0-9a-f]{1,4}$/.test(g)) return NaN
    return parseInt(g, 16)
  })
  return nums.some(Number.isNaN) ? null : nums
}

function isPrivateIPv6(cleanIp: string): boolean {
  const groups = expandIPv6Groups(cleanIp)
  if (!groups) return true

  const [g0, g1, g2, g3, g4, g5, g6, g7] = groups
  const allZeroPrefix6 = g0 === 0 && g1 === 0 && g2 === 0 && g3 === 0 && g4 === 0 && g5 === 0
  if (allZeroPrefix6 && g6 === 0 && (g7 === 0 || g7 === 1)) return true // :: / ::1
  if (allZeroPrefix6) return true // ::/96 deprecated
  if ((g0 & 0xffc0) === 0xfe80) return true // fe80::/10 Link-local
  if ((g0 & 0xfe00) === 0xfc00) return true // fc00::/7 Unique local
  if ((g0 & 0xff00) === 0xff00) return true // ff00::/8 Multicast

  const isV4Mapped = g0 === 0 && g1 === 0 && g2 === 0 && g3 === 0 && g4 === 0 && g5 === 0xffff
  const isNat64 = g0 === 0x0064 && g1 === 0xff9b && g2 === 0 && g3 === 0 && g4 === 0 && g5 === 0
  if (isV4Mapped || isNat64) {
    const v4 = `${(g6 >> 8) & 0xff}.${g6 & 0xff}.${(g7 >> 8) & 0xff}.${g7 & 0xff}`
    return isPrivateIPv4(v4)
  }

  return false
}

export function isPrivateIpAddress(ip: string): boolean {
  if (IPV4_REGEX.test(ip)) return isPrivateIPv4(ip)
  if (ip.includes(':')) return isPrivateIPv6(ip)
  return false
}

export function isTrustedDomain(hostname: string): boolean {
  return TRUSTED_DOMAINS.some(trusted => hostname === trusted || hostname.endsWith(`.${trusted}`))
}

export function isSafeApiBaseUrl(
  urlString: string,
  options: { allowHttp?: boolean } = {}
): { safe: boolean; reason?: string } {
  if (!urlString || typeof urlString !== 'string') {
    return { safe: false, reason: '未提供 URL' }
  }

  const trimmed = urlString.trim()

  try {
    const url = new URL(trimmed)

    const isAllowedProtocol = options.allowHttp
      ? url.protocol === 'https:' || url.protocol === 'http:'
      : url.protocol === 'https:'

    if (!isAllowedProtocol) {
      if (
        process.env.NODE_ENV === 'development' &&
        url.protocol === 'http:' &&
        (url.hostname === 'localhost' || url.hostname === '127.0.0.1')
      ) {
        return { safe: true }
      }
      return { safe: false, reason: '安全性限制：API 端點必須使用 HTTPS 加密協定' }
    }

    if (url.username || url.password) {
      return { safe: false, reason: 'URL 不得直接包含帳號密碼資訊' }
    }

    const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.+$/, '')
    if (!hostname) {
      return { safe: false, reason: 'URL 主機名稱無效' }
    }

    if (isTrustedDomain(hostname)) {
      return { safe: true }
    }

    if (
      hostname === 'localhost' ||
      hostname.endsWith('.localhost') ||
      hostname.endsWith('.local') ||
      hostname.endsWith('.internal') ||
      hostname.endsWith('.lan')
    ) {
      return { safe: false, reason: '禁止存取本機或區域網路端點' }
    }

    for (const suffix of FORBIDDEN_DNS_REBIND_SUFFIXES) {
      if (hostname.endsWith(suffix) || hostname === suffix.slice(1)) {
        return { safe: false, reason: '禁止使用 DNS Rebinding / Wildcard 服務端點' }
      }
    }

    if (IPV4_REGEX.test(hostname) || hostname.includes(':')) {
      if (isPrivateIpAddress(hostname)) {
        return { safe: false, reason: '禁止存取私有 IP、內部保留位址或雲端中繼服務 (Metadata)' }
      }
    }

    if (/^(0x[0-9a-f]+|\d+)$/i.test(hostname)) {
      return { safe: false, reason: '禁止使用非標準數值格式之 IP 位址' }
    }

    return { safe: true }
  } catch {
    return { safe: false, reason: 'URL 格式無效，請確認為正確的 HTTPS 網址' }
  }
}

export function isSafeExternalWebUrl(urlString: string): { safe: boolean; reason?: string } {
  return isSafeApiBaseUrl(urlString, { allowHttp: true })
}

export function redactApiErrorMessage(message: string, knownSecret?: string): string {
  let clean = message || ''
  if (knownSecret && knownSecret.length >= 6) {
    clean = clean.split(knownSecret).join('[REDACTED]')
  }
  return clean
    .replace(/\b(sk-[A-Za-z0-9_-]{8,}|gsk_[A-Za-z0-9_-]{8,}|AIza[A-Za-z0-9_-]{12,}|ghp_[A-Za-z0-9]{12,})\b/g, '[REDACTED]')
    .slice(0, 300)
}
