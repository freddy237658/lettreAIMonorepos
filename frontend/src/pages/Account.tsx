/**
 * Account — profil, abonnement, facturation et sécurité, branchés sur l'API.
 */
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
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
      flash(true, 'Profil mis à jour.')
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
      flash(true, kind === 'photo' ? 'Photo mise à jour.' : 'Signature mise à jour.')
    } catch (err) {
      flash(false, errorMessage(err))
    }
  }

  async function cancelSubscription() {
    if (!window.confirm("Annuler le renouvellement ? Vous gardez l'accès jusqu'à la fin de la période payée.")) return
    try {
      await api.post('/subscription/cancel')
      const r = await api.get<unknown>('/subscription')
      setSubscription(unwrap<SubscriptionState>(r).subscription)
      flash(true, 'Renouvellement annulé.')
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
      flash(true, 'Mot de passe mis à jour.')
    } catch (err) {
      flash(false, err instanceof ApiError && err.status === 404 ? "Cette fonction n'est pas encore activée côté serveur (voir backend-ajouts)." : errorMessage(err))
    }
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: 'profil', label: 'Profil' },
    { id: 'abonnement', label: 'Abonnement' },
    { id: 'facturation', label: 'Facturation' },
    { id: 'securite', label: 'Sécurité' },
  ]

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Mon compte</h1>

      <div className="mt-5 flex gap-1 border-b border-slate-100">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`border-b-2 px-3 py-2.5 text-sm font-semibold transition ${tab === t.id ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
          >
            {t.label}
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
                <p className="text-sm font-semibold text-slate-800">Photo de profil</p>
                <button type="button" onClick={() => photoRef.current?.click()} className="text-xs font-medium text-indigo-600 hover:underline">
                  Changer la photo
                </button>
                <input ref={photoRef} type="file" accept="image/*" hidden onChange={(e) => upload('photo', e.target.files?.[0])} />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <span className="flex h-16 w-28 items-center justify-center overflow-hidden rounded-xl border border-dashed border-slate-200 bg-slate-50">
                {user?.signatureUrl ? <img src={user.signatureUrl} alt="Signature" className="max-h-full max-w-full object-contain" /> : <i className="bi bi-pen text-slate-300" aria-hidden />}
              </span>
              <div>
                <p className="text-sm font-semibold text-slate-800">Signature</p>
                <button type="button" onClick={() => signatureRef.current?.click()} className="text-xs font-medium text-indigo-600 hover:underline">
                  Importer ma signature
                </button>
                <input ref={signatureRef} type="file" accept="image/*" hidden onChange={(e) => upload('signature', e.target.files?.[0])} />
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Prénom</label>
              <input value={form.firstName} onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))} className={inputCls} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Nom</label>
              <input value={form.lastName} onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))} className={inputCls} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">E-mail</label>
              <input type="email" value={user?.email ?? ''} disabled className={`${inputCls} bg-slate-50 text-slate-400`} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Téléphone</label>
              <input value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} placeholder="Ex. +237 6 12 34 56 78" className={inputCls} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Ville</label>
              <input value={form.city} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))} className={inputCls} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Pays</label>
              <input value={form.country} onChange={(e) => setForm((f) => ({ ...f, country: e.target.value }))} className={inputCls} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Profession</label>
              <input value={form.profession} onChange={(e) => setForm((f) => ({ ...f, profession: e.target.value }))} className={inputCls} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Établissement</label>
              <input value={form.institution} onChange={(e) => setForm((f) => ({ ...f, institution: e.target.value }))} className={inputCls} />
            </div>
          </div>

          <Button type="submit" disabled={saving}>
            {saving ? 'Enregistrement…' : 'Enregistrer'}
          </Button>
        </form>
      )}

      {tab === 'abonnement' && (
        <div className="mt-6 space-y-3">
          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-indigo-500">Formule actuelle</p>
            <p className="mt-1 text-lg font-extrabold capitalize text-slate-900">{isAdmin ? 'Administrateur' : plan}</p>
            <p className="mt-1 text-sm text-slate-600">{credits === Infinity ? 'Générations IA illimitées' : `${credits} crédit${credits > 1 ? 's' : ''} IA restant${credits > 1 ? 's' : ''}`}</p>
            {subscription && (
              <p className="mt-2 text-xs text-slate-500">
                {subscription.cancelledAt
                  ? `Annulé — accès jusqu'au ${subscription.endsAt ? new Date(subscription.endsAt).toLocaleDateString('fr-FR') : 'terme de la période'}.`
                  : `Facturation ${subscription.billingCycle}${subscription.endsAt ? ` · renouvellement le ${new Date(subscription.endsAt).toLocaleDateString('fr-FR')}` : ''}.`}
              </p>
            )}
            {subscription && !subscription.cancelledAt && plan !== 'gratuit' && (
              <Button variant="outline" size="sm" className="mt-3" onClick={cancelSubscription}>
                Annuler le renouvellement
              </Button>
            )}
          </div>

          {plans.map((p) => (
            <div key={p.id} className={`flex flex-col gap-3 rounded-2xl border p-5 sm:flex-row sm:items-center sm:justify-between ${plan === p.id ? 'border-indigo-300 bg-white' : 'border-slate-100 bg-white'}`}>
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold text-slate-900">{p.name}</p>
                  {plan === p.id && <Badge tone="indigo">Plan actuel</Badge>}
                  {p.highlight && plan !== p.id && <Badge tone="violet">Populaire</Badge>}
                </div>
                <p className="mt-0.5 text-xs text-slate-500">{monthlyPrice(p, 'XAF', false)} / mois</p>
              </div>
              {plan !== p.id && p.id !== 'gratuit' && (
                <Link to="/tarifs" className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-center text-xs font-semibold text-white hover:brightness-110">
                  Choisir {p.name}
                </Link>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'facturation' && (
        <div className="mt-6 space-y-6">
          {payments.length === 0 ? (
            <EmptyState illustration={<EmptyLetters className="h-28 w-40" />} title="Aucun paiement enregistré" text="Vos reçus apparaîtront ici après un abonnement ou un achat de crédits." />
          ) : (
            <div className="space-y-2">
              {payments.map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-2xl border border-slate-100 bg-white px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{p.label}</p>
                    <p className="text-xs text-slate-400">
                      {p.method} · {new Date(p.createdAt).toLocaleDateString('fr-FR')} · {p.id}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-slate-800">{p.amountDisplay}</p>
                    <Badge tone={STATUS_LABEL[p.status]?.tone ?? 'slate'}>{STATUS_LABEL[p.status]?.label ?? p.status}</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}

          {transactions.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Historique des crédits</h2>
              <div className="mt-3 divide-y divide-slate-50 rounded-2xl border border-slate-100 bg-white">
                {transactions.map((t) => (
                  <div key={t.id} className="flex items-center justify-between px-4 py-2.5">
                    <div>
                      <p className="text-sm text-slate-700">{t.description}</p>
                      <p className="text-xs text-slate-400">{new Date(t.createdAt).toLocaleString('fr-FR')}</p>
                    </div>
                    <span className={`text-sm font-semibold ${t.amount >= 0 ? 'text-emerald-600' : 'text-rose-500'}`}>{t.amount > 0 ? `+${t.amount}` : t.amount}</span>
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
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Mot de passe actuel</label>
            <input type="password" value={pwd.current} onChange={(e) => setPwd((p) => ({ ...p, current: e.target.value }))} placeholder="••••••••" className={inputCls} />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Nouveau mot de passe</label>
            <input type="password" value={pwd.next} onChange={(e) => setPwd((p) => ({ ...p, next: e.target.value }))} placeholder="Au moins 6 caractères" className={inputCls} />
          </div>
          <Button type="submit" disabled={!pwd.current || pwd.next.length < 6}>
            Mettre à jour le mot de passe
          </Button>
        </form>
      )}
    </div>
  )
}
