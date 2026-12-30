import { api, unwrap } from '@/services/api'
import { FAQ as FALLBACK } from '@/data/faq'

export interface FaqItem {
  id: string
  category: string
  question: string
  answer: string
  position: number
  isPublished: boolean
}

/** FAQ publique. Si le serveur est injoignable, on affiche la FAQ intégrée plutôt qu'une page vide. */
export async function fetchFaqs(): Promise<FaqItem[]> {
  try {
    return unwrap<FaqItem[]>(await api.get('/faqs'))
  } catch {
    return FALLBACK.map((f, i) => ({ id: `local-${i}`, category: 'Général', question: f.q, answer: f.a, position: i, isPublished: true }))
  }
}
