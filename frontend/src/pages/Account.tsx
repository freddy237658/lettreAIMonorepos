/**
 * Account — profil, abonnement, facturation et sécurité, branchés sur l'API.
 */
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import { ApiError, api, errorMessage, unwrap } from '@/services/api'
import { fetchPlans, monthlyPrice, type ApiPlan } from '@/services/plans'
import { STATUS_LABEL, fetchPayments, type Payment } from '@/services/payments'
import { Button } from '@/components/ui/Button'
import { Badge, EmptyState } from '@/components/ui/Primitives'
import { EmptyLetters } from '@/components/illustrations/Illustrations'

type Tab = 'profil' | 'abonnement' | 'facturation' | 'securite'

interface CreditTx {
  id: string
  type: string
  amount: number
  balanceAfter: number | null
  description: string
  createdAt: string
}

interface SubscriptionState {
  subscription: { status: string; billingCycle: string; endsAt: string | null; cancelledAt: string | null; autoRenew: boolean } | null
}

const inputCls =
  'w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100'

export default function Account() {
  const { user, updateProfile, plan, credits, refresh, isAdmin } = useAuth()
  const { m, f: fmt, locale } = useLanguage()
  const t = m.billing.account
  const planNames = t.planNames as Record<string, string>
  const [tab, setTab] = useState<Tab>('profil')
  const [form, setForm] = useState({
    firstName: user?.firstName ?? '',
    lastName: user?.lastName ?? '',
    phone: user?.phone ?? '',
    city: user?.city ?? '',
    country: user?.country ?? '',
    profession: user?.profession ?? '',
    institution: user?.institution ?? '',
  })
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [saving, setSaving] = useState(false)
  const photoRef = useRef<HTMLInputElement>(null)
  const signatureRef = useRef<HTMLInputElement>(null)

  // Abonnement / facturation
  const [plans, setPlans] = useState<ApiPlan[]>([])
  const [subscription, setSubscription] = useState<SubscriptionState['subscription']>(null)
  const [payments, setPayments] = useState<Payment[]>([])
  const [transactions, setTransactions] = useState<CreditTx[]>([])

  // Sécurité
  const [pwd, setPwd] = useState({ current: '', next: '' })

  function flash(ok: boolean, text: string) {
    setMsg({ ok, text })
    setTimeout(() => setMsg(null), 3500)
  }

  useEffect(() => {
    if (tab === 'abonnement') {
      fetchPlans().then(setPlans).catch(() => {})
      api.get<unknown>('/subscription').then((r) => setSubscription(unwrap<SubscriptionState>(r).subscription)).catch(() => {})
    }
    if (tab === 'facturation') {
      fetchPayments().then(setPayments).catch(() => {})
      api.get<unknown>('/credits/transactions').then((r) => setTransactions(unwrap<CreditTx[]>(r))).catch(() => {})
    }
  }, [tab])

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      await updateProfile(form)
      flash(true, t.profileUpdated)
    } catch (err) {
      flash(false, errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  async function upload(kind: 'photo' | 'signature', file?: File) {
    if (!file) return
    const body = new FormData()
    body.append(kind, file)
    try {
      await api.post(`/user/${kind}`, body)
      await refresh()
      flash(true, kind === 'photo' ? t.photoUpdated : t.signatureUpdated)
    } catch (err) {
      flash(false, errorMessage(err))
    }
  }

  async function cancelSubscription() {
    if (!window.confirm(t.confirmCancel)) return
    try {
      await api.post('/subscription/cancel')
      const r = await api.get<unknown>('/subscription')
      setSubscription(unwrap<SubscriptionState>(r).subscription)
      flash(true, t.cancelled)
    } catch (err) {
      flash(false, errorMessage(err))
    }
  }

  async function changePassword(e: FormEvent) {
    e.preventDefault()
    try {
      await api.put('/user/password', {
        current_password: pwd.current,
        password: pwd.next,
        password_confirmation: pwd.next,
      })
      setPwd({ current: '', next: '' })
      flash(true, t.passwordUpdated)
    } catch (err) {
      flash(false, err instanceof ApiError && err.status === 404 ? t.passwordUnavailable : errorMessage(err))
    }
  }

  const tabs: Tab[] = ['profil', 'abonnement', 'facturation', 'securite']

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">{t.title}</h1>

      <div className="mt-5 flex gap-1 border-b border-slate-100">
        {tabs.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`border-b-2 px-3 py-2.5 text-sm font-semibold transition ${tab === id ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
          >
            {t.tabs[id]}
          </button>
        ))}
      </div>

      {msg && <p className={`mt-4 rounded-xl px-4 py-3 text-sm font-medium ${msg.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600'}`}>{msg.text}</p>}

      {tab === 'profil' && (
        <form onSubmit={onSubmit} className="mt-6 space-y-4 rounded-2xl border border-slate-100 bg-white p-6">
          <div className="flex flex-wrap items-center gap-6">
            <div className="flex items-center gap-4">
              {user?.photoUrl ? (
                <img src={user.photoUrl} alt="" className="h-16 w-16 rounded-full object-cover" />
              ) : (
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-indigo-100 text-xl font-bold text-indigo-600">{(form.firstName[0] ?? 'U').toUpperCase()}</span>
              )}
              <div>
                <p className="text-sm font-semibold text-slate-800">{t.photo}</p>
                <button type="button" onClick={() => photoRef.current?.click()} className="text-xs font-medium text-indigo-600 hover:underline">
                  {t.changePhoto}
                </button>
                <input ref={photoRef} type="file" accept="image/*" hidden onChange={(e) => upload('photo', e.target.files?.[0])} />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <span className="flex h-16 w-28 items-center justify-center overflow-hidden rounded-xl border border-dashed border-slate-200 bg-slate-50">
                {user?.signatureUrl ? <img src={user.signatureUrl} alt={t.signature} className="max-h-full max-w-full object-contain" /> : <i className="bi bi-pen text-slate-300" aria-hidden />}
              </span>
              <div>
                <p className="text-sm font-semibold text-slate-800">{t.signature}</p>
                <button type="button" onClick={() => signatureRef.current?.click()} className="text-xs font-medium text-indigo-600 hover:underline">
                  {t.importSignature}
                </button>
                <input ref={signatureRef} type="file" accept="image/*" hidden onChange={(e) => upload('signature', e.target.files?.[0])} />
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">{t.firstName}</label>
              <input value={form.firstName} onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))} className={inputCls} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">{t.lastName}</label>
              <input value={form.lastName} onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))} className={inputCls} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">{t.email}</label>
              <input type="email" value={user?.email ?? ''} disabled className={`${inputCls} bg-slate-50 text-slate-400`} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">{t.phone}</label>
              <input value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} placeholder={t.phonePlaceholder} className={inputCls} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">{t.city}</label>
              <input value={form.city} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))} className={inputCls} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">{t.country}</label>
              <input value={form.country} onChange={(e) => setForm((f) => ({ ...f, country: e.target.value }))} className={inputCls} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">{t.profession}</label>
              <input value={form.profession} onChange={(e) => setForm((f) => ({ ...f, profession: e.target.value }))} className={inputCls} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">{t.institution}</label>
              <input value={form.institution} onChange={(e) => setForm((f) => ({ ...f, institution: e.target.value }))} className={inputCls} />
            </div>
          </div>

          <Button type="submit" disabled={saving}>
            {saving ? t.saving : t.save}
          </Button>
        </form>
      )}

      {tab === 'abonnement' && (
        <div className="mt-6 space-y-3">
          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-indigo-500">{t.currentPlan}</p>
            <p className="mt-1 text-lg font-extrabold capitalize text-slate-900">{isAdmin ? t.adminName : (planNames[plan] ?? plan)}</p>
            <p className="mt-1 text-sm text-slate-600">{credits === Infinity ? t.unlimited : fmt(credits > 1 ? t.creditsLeftMany : t.creditsLeft, { n: credits })}</p>
            {subscription && (
              <p className="mt-2 text-xs text-slate-500">
                {subscription.cancelledAt
                  ? fmt(t.cancelledUntil, { date: subscription.endsAt ? new Date(subscription.endsAt).toLocaleDateString(locale) : t.endOfPeriod })
                  : `${fmt(t.billing, { cycle: (t.cycles as Record<string, string>)[subscription.billingCycle] ?? subscription.billingCycle })}${subscription.endsAt ? fmt(t.renewal, { date: new Date(subscription.endsAt).toLocaleDateString(locale) }) : ''}.`}
              </p>
            )}
            {subscription && !subscription.cancelledAt && plan !== 'gratuit' && (
              <Button variant="outline" size="sm" className="mt-3" onClick={cancelSubscription}>
                {t.cancelRenewal}
              </Button>
            )}
          </div>

          {plans.map((p) => (
            <div key={p.id} className={`flex flex-col gap-3 rounded-2xl border p-5 sm:flex-row sm:items-center sm:justify-between ${plan === p.id ? 'border-indigo-300 bg-white' : 'border-slate-100 bg-white'}`}>
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold text-slate-900">{planNames[p.id] ?? p.name}</p>
                  {plan === p.id && <Badge tone="indigo">{t.currentBadge}</Badge>}
                  {p.highlight && plan !== p.id && <Badge tone="violet">{t.popular}</Badge>}
                </div>
                <p className="mt-0.5 text-xs text-slate-500">{fmt(t.perMonth, { price: monthlyPrice(p, 'XAF', false) })}</p>
              </div>
              {plan !== p.id && p.id !== 'gratuit' && (
                <Link to="/tarifs" className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-center text-xs font-semibold text-white hover:brightness-110">
                  {fmt(t.choose, { name: planNames[p.id] ?? p.name })}
                </Link>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'facturation' && (
        <div className="mt-6 space-y-6">
          {payments.length === 0 ? (
            <EmptyState illustration={<EmptyLetters className="h-28 w-40" />} title={t.noPayments} text={t.noPaymentsText} />
          ) : (
            <div className="space-y-2">
              {payments.map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-2xl border border-slate-100 bg-white px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{p.label}</p>
                    <p className="text-xs text-slate-400">
                      {p.method} · {new Date(p.createdAt).toLocaleDateString(locale)} · {p.id}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-slate-800">{p.amountDisplay}</p>
                    <Badge tone={STATUS_LABEL[p.status]?.tone ?? 'slate'}>{(m.billing.status as Record<string, string>)[p.status] ?? p.status}</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}

          {transactions.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-slate-900">{t.creditHistory}</h2>
              <div className="mt-3 divide-y divide-slate-50 rounded-2xl border border-slate-100 bg-white">
                {transactions.map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between px-4 py-2.5">
                    <div>
                      <p className="text-sm text-slate-700">{tx.description}</p>
                      <p className="text-xs text-slate-400">{new Date(tx.createdAt).toLocaleString(locale)}</p>
                    </div>
                    <span className={`text-sm font-semibold ${tx.amount >= 0 ? 'text-emerald-600' : 'text-rose-500'}`}>{tx.amount > 0 ? `+${tx.amount}` : tx.amount}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'securite' && (
        <form onSubmit={changePassword} className="mt-6 space-y-4 rounded-2xl border border-slate-100 bg-white p-6">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">{t.currentPassword}</label>
            <input type="password" value={pwd.current} onChange={(e) => setPwd((p) => ({ ...p, current: e.target.value }))} placeholder="••••••••" className={inputCls} />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">{t.newPassword}</label>
            <input type="password" value={pwd.next} onChange={(e) => setPwd((p) => ({ ...p, next: e.target.value }))} placeholder={t.atLeast6} className={inputCls} />
          </div>
          <Button type="submit" disabled={!pwd.current || pwd.next.length < 6}>
            {t.updatePassword}
          </Button>
        </form>
      )}
    </div>
  )
}
