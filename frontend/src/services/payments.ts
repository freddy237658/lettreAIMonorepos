/**
 * payments.ts — paiements (module 8 du backend).
 * Règle d'or : le navigateur ne confirme JAMAIS un paiement. Il demande un paiement (POST /payments),
 * puis interroge le serveur (GET /payments/{reference}) jusqu'à ce que le prestataire ait confirmé
 * par webhook. Seul le statut renvoyé par le serveur fait foi.
 */
import { api, unwrap } from '@/services/api'

export interface PaymentMethod {
  id: string // orange_money | mtn_momo | carte | paypal
  label: string
  currencies: ('XAF' | 'EUR')[]
  requiresPhone: boolean
}

export interface CreditPack {
  id: string
  credits: number
  priceXAF: number
  priceEUR: number
}

export type PaymentStatus = 'en_attente' | 'paye' | 'echoue' | 'rembourse'

export interface Payment {
  id: string // référence LAI-…
  kind: 'subscription' | 'credit_pack'
  label: string
  amount: number
  currency: 'XAF' | 'EUR'
  amountDisplay: string
  method: string
  status: PaymentStatus
  checkoutUrl: string | null
  instructions: string | null
  failureReason: string | null
  plan: string | null
  billingCycle: 'mensuel' | 'annuel' | null
  credits: number | null
  createdAt: string
  paidAt: string | null
}

export interface PaymentRequest {
  kind: 'subscription' | 'credit_pack'
  plan?: string
  billing_cycle?: 'mensuel' | 'annuel'
  pack?: string
  method: string
  currency: 'XAF' | 'EUR'
  phone?: string
}

export const METHOD_ICONS: Record<string, string> = {
  carte: 'bi-credit-card-fill',
  paypal: 'bi-paypal',
  orange_money: 'bi-phone-fill',
  mtn_momo: 'bi-phone-fill',
}

export const STATUS_LABEL: Record<PaymentStatus, { label: string; tone: 'emerald' | 'amber' | 'rose' | 'slate' }> = {
  paye: { label: 'Payé', tone: 'emerald' },
  en_attente: { label: 'En attente', tone: 'amber' },
  echoue: { label: 'Échoué', tone: 'rose' },
  rembourse: { label: 'Remboursé', tone: 'slate' },
}

export const fetchMethods = async () => unwrap<PaymentMethod[]>(await api.get('/payment-methods'))
export const fetchPacks = async () => unwrap<CreditPack[]>(await api.get('/credit-packs'))
export const fetchPayments = async () => unwrap<Payment[]>(await api.get('/payments'))
export const fetchPayment = async (ref: string) => unwrap<Payment>(await api.get(`/payments/${ref}`))

/**
 * Ouvre un paiement. L'en-tête Idempotency-Key évite un double paiement si l'utilisateur
 * double-clique ou si la requête est rejouée : le serveur renvoie alors le même paiement.
 */
export async function createPayment(body: PaymentRequest, idempotencyKey: string) {
  const res = await api.post<unknown>('/payments', body, { headers: { 'Idempotency-Key': idempotencyKey } })
  return unwrap<Payment>(res)
}

export function newIdempotencyKey() {
  return crypto.randomUUID ? crypto.randomUUID() : `k-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}
