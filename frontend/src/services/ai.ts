/**
 * ai.ts — appels à l'IA (Laravel les relaie au fournisseur : la clé secrète reste côté serveur).
 * Chaque réponse contient le texte et le solde de crédits restant.
 */
import { api } from '@/services/api'
import type { Tone } from '@/types'

/** Langue dans laquelle l'IA rédige (celle de l'interface). */
export type AiLanguage = 'fr' | 'en'

export interface AIResponse {
  content: string
  creditsUsed: number
  creditsBalance: number | null
  meta?: { provider: string; latencyMs: number }
}

export type TransformTask = 'rewrite' | 'correct' | 'shorten' | 'expand'

export function generateLetter(templateSlug: string, data: Record<string, string>, tone: Tone, language: AiLanguage = 'fr', letterId?: string) {
  return api.post<AIResponse>('/ai/generate', {
    template_id: templateSlug,
    data,
    tone,
    language,
    letter_id: letterId ? Number(letterId) : undefined,
  })
}

export function transformText(task: TransformTask, text: string, tone?: Tone, language: AiLanguage = 'fr', letterId?: string) {
  return api.post<AIResponse>(`/ai/${task}`, { text, tone, language, letter_id: letterId ? Number(letterId) : undefined })
}
