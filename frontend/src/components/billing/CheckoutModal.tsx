/**
 * CheckoutModal — fenêtre de paiement (abonnement OU pack de crédits).
 *
 * Étapes : 1) choix devise + moyen de paiement (+ téléphone si Mobile Money)
 *          2) création du paiement côté serveur
 *          3) attente : on interroge le serveur toutes les 3 s jusqu'à "paye" ou "echoue".
 *
 * Mode simulation (prestataire "sandbox") : rien n'est débité. Le paiement est confirmé quand le
 * "prestataire" appelle le webhook ; en développement, on le simule avec :
 *     docker compose exec app php artisan payments:simulate LAI-XXXXXXXX
 */
import { useEffect, useRef, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { errorMessage } from '@/services/api'
import {
  METHOD_ICONS,
  STATUS_LABEL,
  createPayment,
  fetchMethods,
  fetchPayment,
  newIdempotencyKey,
  type Payment,
  type PaymentMethod,
  type PaymentRequest,
} from '@/services/payments'
import { Button } from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Primitives'

export interface CheckoutTarget {
  title: string
  request: Pick<PaymentRequest, 'kind' | 'plan' | 'billing_cycle' | 'pack'>
  /** Montants indicatifs par devise (le serveur reste la référence) */
  estimate: { XAF: string; EUR: string }
}

export function CheckoutModal({ target, onClose }: { target: CheckoutTarget; onClose: () => void }) {
  const { refresh, user } = useAuth()
  const [methods, setMethods] = useState<PaymentMethod[]>([])
  const [currency, setCurrency] = useState<'XAF' | 'EUR'>('XAF')
  const [method, setMethod] = useState('')
  const [phone, setPhone] = useState(user?.phone ?? '')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [payment, setPayment] = useState<Payment | null>(null)
  const idemKey = useRef(newIdempotencyKey())

  useEffect(() => {
    fetchMethods()
      .then(setMethods)
      .catch((e) => setError(errorMessage(e)))
      .finally(() => setLoading(false))
  }, [])

  const available = methods.filter((m) => m.currencies.includes(currency))
  const selected = available.find((m) => m.id === method)

  // si le moyen choisi n'accepte pas la devise, on le désélectionne
  useEffect(() => {
    if (method && !available.some((m) => m.id === method)) setMethod('')
  }, [currency]) // eslint-disable-line react-hooks/exhaustive-deps

  // Interrogation du serveur tant que le paiement est en attente
  useEffect(() => {
    if (!payment || payment.status !== 'en_attente') return
    const timer = setInterval(async () => {
      try {
        const fresh = await fetchPayment(payment.id)
        setPayment(fresh)
        if (fresh.status === 'paye') await refresh() // nouvelle formule / nouveaux crédits
      } catch {
        /* on réessaiera au prochain tour */
      }
    }, 3000)
    return () => clearInterval(timer)
  }, [payment, refresh])

  async function pay() {
    if (!selected) return
    setError('')
    setSubmitting(true)
    try {
      const created = await createPayment(
        { ...target.request, method: selected.id, currency, phone: selected.requiresPhone ? phone : undefined },
        idemKey.current,
      )
      setPayment(created)
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">Paiement sécurisé</h3>
          <button type="button" onClick={onClose} aria-label="Fermer" className="text-slate-400 hover:text-slate-700">
            <i className="bi bi-x-lg" aria-hidden />
          </button>
        </div>
        <p className="mt-1 text-xs text-slate-400">{target.title}</p>

        {!payment ? (
          <>
            <div className="mt-5 flex gap-2">
              {(['XAF', 'EUR'] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCurrency(c)}
                  className={`flex-1 rounded-lg border py-1.5 text-xs font-semibold ${
                    currency === c ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-200 text-slate-600'
                  }`}
                >
                  {c === 'XAF' ? 'Franc CFA (FCFA)' : 'Euro (€)'}
                </button>
              ))}
            </div>

            <p className="mb-2 mt-5 text-xs font-medium text-slate-500">Choisissez votre moyen de paiement</p>
            {loading ? (
              <div className="flex justify-center py-6 text-indigo-500">
                <Spinner />
              </div>
            ) : available.length === 0 ? (
              <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-700">Aucun moyen de paiement disponible pour cette devise.</p>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {available.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMethod(m.id)}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition ${
                      method === m.id ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    <i className={`bi ${METHOD_ICONS[m.id] ?? 'bi-wallet2'}`} aria-hidden />
                    {m.label}
                  </button>
                ))}
              </div>
            )}

            {selected?.requiresPhone && (
              <div className="mt-4">
                <label className="mb-1.5 block text-xs font-medium text-slate-500">Numéro {selected.label}</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+237 6 70 00 00 00"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            )}

            <div className="mt-5 flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
              <span className="text-sm text-slate-600">Total estimé</span>
              <span className="text-sm font-bold text-slate-900">{target.estimate[currency]}</span>
            </div>
            <p className="mt-1.5 text-[11px] text-slate-400">Le montant exact est calculé et confirmé par le serveur.</p>

            {error && <p className="mt-4 rounded-xl bg-rose-50 px-3 py-2 text-sm font-medium text-rose-600">{error}</p>}

            <Button fullWidth size="lg" className="mt-5" disabled={!selected || submitting || (selected.requiresPhone && !phone)} onClick={pay} icon={<i className="bi bi-lock-fill" />}>
              {submitting ? 'Création du paiement…' : 'Payer maintenant'}
            </Button>
          </>
        ) : (
          <div className="mt-6 text-center">
            {payment.status === 'en_attente' && (
              <>
                <div className="flex justify-center text-indigo-500">
                  <Spinner className="h-8 w-8" />
                </div>
                <p className="mt-4 text-sm font-semibold text-slate-900">En attente de confirmation…</p>
                <p className="mt-1 text-xs text-slate-500">
                  {payment.instructions ?? 'Terminez le paiement auprès de votre prestataire.'}
                </p>
                {payment.checkoutUrl && (
                  <a href={payment.checkoutUrl} target="_blank" rel="noreferrer" className="mt-3 inline-block text-xs font-semibold text-indigo-600 hover:underline">
                    Ouvrir la page de paiement
                  </a>
                )}
                {import.meta.env.DEV && (
                  <p className="mt-4 rounded-xl bg-slate-50 px-3 py-2 text-left text-[11px] leading-relaxed text-slate-500">
                    Mode simulation : validez ce paiement avec la commande
                    <br />
                    <code className="font-semibold text-slate-700">docker compose exec app php artisan payments:simulate {payment.id}</code>
                  </p>
                )}
              </>
            )}
            {payment.status === 'paye' && (
              <>
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-3xl text-emerald-500">
                  <i className="bi bi-check-circle-fill" aria-hidden />
                </span>
                <p className="mt-4 text-sm font-semibold text-slate-900">Paiement confirmé — {payment.amountDisplay}</p>
                <p className="mt-1 text-xs text-slate-500">{payment.label}</p>
              </>
            )}
            {(payment.status === 'echoue' || payment.status === 'rembourse') && (
              <>
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-3xl text-rose-500">
                  <i className="bi bi-x-circle-fill" aria-hidden />
                </span>
                <p className="mt-4 text-sm font-semibold text-slate-900">{STATUS_LABEL[payment.status].label}</p>
                {payment.failureReason && <p className="mt-1 text-xs text-slate-500">{payment.failureReason}</p>}
              </>
            )}
            <Button fullWidth variant={payment.status === 'paye' ? 'primary' : 'outline'} className="mt-6" onClick={onClose}>
              {payment.status === 'en_attente' ? 'Fermer (le paiement continue en arrière-plan)' : 'Fermer'}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
