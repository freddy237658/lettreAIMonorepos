/** plans.ts — formules d'abonnement lues depuis l'API (GET /plans). */
import { api, unwrap } from '@/services/api'

export interface ApiPlan {
  id: string // code : gratuit | premium | entreprise
  name: string
  priceXAF: number
  priceEUR: number
  monthlyCredits: number | null
  unlimited: boolean
  features: string[]
  highlight: boolean
  annualDiscountPercent: number
}

export async function fetchPlans(): Promise<ApiPlan[]> {
  return unwrap<ApiPlan[]>(await api.get('/plans'))
}

export function formatMoney(value: number, currency: 'XAF' | 'EUR') {
  if (currency === 'XAF') return `${Math.round(value).toLocaleString('fr-FR')} FCFA`
  return `${value.toFixed(2).replace('.', ',')} €`
}

/** Prix mensuel affiché (avec remise si facturation annuelle). */
export function monthlyPrice(plan: ApiPlan, currency: 'XAF' | 'EUR', annual: boolean) {
  const base = currency === 'XAF' ? plan.priceXAF : plan.priceEUR
  return formatMoney(annual ? base * (1 - plan.annualDiscountPercent / 100) : base, currency)
}
