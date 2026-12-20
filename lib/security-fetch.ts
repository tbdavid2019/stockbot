import 'server-only'

import dns from 'node:dns/promises'
import net from 'node:net'
import { isPrivateIpAddress, isSafeApiBaseUrl, isTrustedDomain } from '@/lib/security-url'

/**
 * Resolves DNS records for non-trusted hostnames and rejects private/reserved targets.
 * Fails closed on unresolvable addresses; respects explicit development localhost.
 */
export async function assertSafeResolvedUrl(urlString: string): Promise<{ safe: boolean; reason?: string }> {
  const lexical = isSafeApiBaseUrl(urlString)
  if (!lexical.safe) return lexical

  const parsed = new URL(urlString.trim())
  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.+$/, '')

  if (
    process.env.NODE_ENV === 'development' &&
    (hostname === 'localhost' || hostname === '127.0.0.1')
  ) {
    return { safe: true }
  }

  if (isTrustedDomain(hostname) || net.isIP(hostname) !== 0) {
    return { safe: true }
  }

  try {
    const records = await dns.lookup(hostname, { all: true, verbatim: true })
    if (records.length === 0) {
      return { safe: false, reason: '無法解析該端點網域名稱' }
    }
    for (const rec of records) {
      if (isPrivateIpAddress(rec.address)) {
        return { safe: false, reason: '網域解析至私有 IP 或內部保留位址，已拒絕連線' }
      }
    }
    return { safe: true }
  } catch {
    return { safe: false, reason: '網域 DNS 解析失敗，已中止連線' }
  }
}

/**
 * Custom fetch wrapper for OpenAI-compatible SDK clients that disables redirects
 * and performs DNS SSRF validation before issuing outbound requests.
 */
export const safeProviderFetch: typeof fetch = async (input, init) => {
  const urlString =
    typeof input === 'string'
      ? input
      : input instanceof URL
        ? input.toString()
        : input.url
  const check = await assertSafeResolvedUrl(urlString)
  if (!check.safe) {
    throw new Error(check.reason || '不安全的 API 端點')
  }
  return fetch(input, {
    ...init,
    redirect: 'error'
  })
}
