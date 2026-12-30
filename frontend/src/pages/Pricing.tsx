/**
 * Pricing — formules et packs de crédits, lus depuis l'API (GET /plans, GET /credit-packs).
 * Le bouton « Payer » ouvre CheckoutModal, qui crée un paiement côté serveur.
 */
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import { errorMessage } from '@/services/api'
import { fetchPlans, formatMoney, monthlyPrice, type ApiPlan } from '@/services/plans'
import { fetchPacks, type CreditPack } from '@/services/payments'
import { Badge, Spinner } from '@/components/ui/Primitives'
import { Button } from '@/components/ui/Button'
import { CheckoutModal, type CheckoutTarget } from '@/components/billing/CheckoutModal'

export default function Pricing() {
  const { isAuthenticated, plan } = useAuth()
  const { m, f } = useLanguage()
  const t = m.pricing
  const featureTexts = t.featureTexts as Record<string, string>
  const planNames = t.planNames as Record<string, string>
  const navigate = useNavigate()
  const [plans, setPlans] = useState<ApiPlan[]>([])
  const [packs, setPacks] = useState<CreditPack[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [annual, setAnnual] = useState(false)
  const [currency, setCurrency] = useState<'XAF' | 'EUR'>('XAF')
  const [checkout, setCheckout] = useState<CheckoutTarget | null>(null)

  useEffect(() => {
    Promise.all([fetchPlans(), fetchPacks()])
      .then(([p, k]) => {
        setPlans(p)
        setPacks(k)
      })
      .catch((e) => setError(errorMessage(e)))
      .finally(() => setLoading(false))
  }, [])

  function choose(p: ApiPlan) {
    if (!isAuthenticated) return navigate('/inscription')
    if (p.id === 'gratuit') return
    const discount = 1 - p.annualDiscountPercent / 100
    const monthly = { XAF: p.priceXAF, EUR: p.priceEUR }
    const factor = annual ? 12 * discount : 1
    setCheckout({
      title: f(t.checkoutSub, { name: planNames[p.id] ?? p.name, cycle: annual ? t.billedYearly : t.billedMonthly }),
      request: { kind: 'subscription', plan: p.id, billing_cycle: annual ? 'annuel' : 'mensuel' },
      estimate: { XAF: formatMoney(monthly.XAF * factor, 'XAF'), EUR: formatMoney(monthly.EUR * factor, 'EUR') },
    })
  }

  function buy(pack: CreditPack) {
    if (!isAuthenticated) return navigate('/inscription')
    setCheckout({
      title: f(t.checkoutPack, { n: pack.credits }),
      request: { kind: 'credit_pack', pack: pack.id },
      estimate: { XAF: formatMoney(pack.priceXAF, 'XAF'), EUR: formatMoney(pack.priceEUR, 'EUR') },
    })
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="text-center">
        <Badge tone="indigo">{t.tag}</Badge>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{t.title}</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
          {t.text}
        </p>

        <div className="mt-6 inline-flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-1">
          <button type="button" onClick={() => setAnnual(false)} className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${!annual ? 'bg-indigo-600 text-white' : 'text-slate-500'}`}>
            {t.monthly}
          </button>
          <button type="button" onClick={() => setAnnual(true)} className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${annual ? 'bg-indigo-600 text-white' : 'text-slate-500'}`}>
            {t.annual} <span className="text-[10px] opacity-80">-{plans[0]?.annualDiscountPercent ?? 20}%</span>
          </button>
        </div>

        <div className="mt-3">
          <button type="button" onClick={() => setCurrency((c) => (c === 'XAF' ? 'EUR' : 'XAF'))} className="text-xs font-medium text-indigo-600 hover:underline">
            {f(t.showIn, { currency: t.currencyNames[currency === 'XAF' ? 'EUR' : 'XAF'] })}
          </button>
        </div>
      </div>

      {loading && (
        <div className="mt-10 flex justify-center text-indigo-500">
          <Spinner />
        </div>
      )}
      {error && <p className="mt-8 rounded-xl bg-rose-50 px-4 py-3 text-center text-sm text-rose-600">{error}</p>}

      <div className="mt-10 grid gap-5 lg:grid-cols-3">
        {plans.map((p) => (
          <div key={p.id} className={`relative flex flex-col rounded-3xl border p-7 ${p.highlight ? 'border-indigo-300 bg-white shadow-xl shadow-indigo-100' : 'border-slate-100 bg-white'}`}>
            {p.highlight && (
              <span className="absolute -top-3 left-7 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-3 py-1 text-[11px] font-bold text-white">{t.popular}</span>
            )}
            <h2 className="text-lg font-bold text-slate-900">{planNames[p.id] ?? p.name}</h2>
            <p className="mt-3">
              <span className="text-3xl font-extrabold text-slate-900">{p.priceXAF === 0 && p.priceEUR === 0 ? (currency === 'XAF' ? '0 FCFA' : '0 €') : monthlyPrice(p, currency, annual)}</span>
              <span className="text-sm text-slate-400">{t.perMonth}</span>
            </p>
            <p className="mt-1 text-xs text-slate-400">{p.unlimited ? t.unlimitedAi : f(t.creditsPerMonth, { n: p.monthlyCredits ?? 0 })}</p>

            <ul className="mt-6 flex-1 space-y-2.5 text-sm text-slate-600">
              {p.features.map((feature) => (
                <li key={feature} className="flex items-start gap-2">
                  <i className="bi bi-check-circle-fill mt-0.5 text-emerald-500" aria-hidden />
                  {featureTexts[feature] ?? feature}
                </li>
              ))}
            </ul>

            <Button className="mt-7" variant={p.id === plan ? 'outline' : p.highlight ? 'primary' : 'secondary'} disabled={p.id === plan || (p.id === 'gratuit' && isAuthenticated)} onClick={() => choose(p)}>
              {p.id === plan ? t.active : p.id === 'gratuit' ? (isAuthenticated ? t.included : t.start) : f(t.choose, { name: planNames[p.id] ?? p.name })}
            </Button>
          </div>
        ))}
      </div>

      {packs.length > 0 && (
        <div className="mt-14">
          <h2 className="text-center text-lg font-bold text-slate-900">{t.moreCredits}</h2>
          <p className="mt-1 text-center text-sm text-slate-500">{t.packText}</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {packs.map((k) => (
              <div key={k.id} className="rounded-2xl border border-slate-100 bg-white p-5 text-center">
                <p className="text-3xl font-extrabold text-indigo-600">{k.credits}</p>
                <p className="text-xs text-slate-500">{t.aiCredits}</p>
                <p className="mt-3 text-sm font-bold text-slate-900">{formatMoney(currency === 'XAF' ? k.priceXAF : k.priceEUR, currency)}</p>
                <Button size="sm" variant="outline" className="mt-4" onClick={() => buy(k)}>
                  {t.buy}
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {checkout && <CheckoutModal target={checkout} onClose={() => setCheckout(null)} />}
    </div>
  )
}
