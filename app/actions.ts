'use server'

import { getProviderCandidates } from '@/lib/llm/providers'

export async function getMissingKeys(): Promise<string[]> {
  return getProviderCandidates().length > 0 ? [] : ['PRIMARY_API_KEY']
}
