/** AdminPricing — plans (GET/PUT /admin/plans) et coût en crédits des opérations IA (GET/PUT /admin/settings/credit-costs). */
import { useEffect, useState } from 'react'
import { api, errorMessage, unwrap } from '@/services/api'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Primitives'

interface AdminPlan {
  id: string
  name: string
  priceXAF: number
  priceEUR: number
  monthlyCredits: number | null
  highlight: boolean
  subscribersCount: number
}

const COST_LABELS: Record<string, string> = {
  generate: 'Génération de lettre',
  correct: 'Correction',
  rewrite: 'Reformulation',
  shorten: 'Raccourcir',
  expand: 'Développer',
}

export default function AdminPricing() {
  const [plans, setPlans] = useState<AdminPlan[]>([])
  const [costs, setCosts] = useState<Record<string, number>>({})
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    Promise.all([api.get<unknown>('/admin/plans').then((r) => unwrap<AdminPlan[]>(r)), api.get<unknown>('/admin/settings/credit-costs').then((r) => unwrap<Record<string, number>>(r))])
      .then(([p, c]) => {
        setPlans(p)
        setCosts(c)
      })
      .catch((e) => setMsg({ ok: false, text: errorMessage(e) }))
  }, [])

  const updatePlan = (id: string, patch: Partial<AdminPlan>) => setPlans((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)))

  async function save() {
    setSaving(true)
    setMsg(null)
    try {
      for (const p of plans) {
        await api.put(`/admin/plans/${p.id}`, {
          name: p.name,
          price_xaf: p.priceXAF,
          price_eur: p.priceEUR, // l'API attend des euros (elle convertit en centimes)
          is_highlighted: p.highlight,
        })
      }
      await api.put('/admin/settings/credit-costs', costs)
      setMsg({ ok: true, text: 'Configuration enregistrée.' })
    } catch (e) {
      setMsg({ ok: false, text: errorMessage(e) })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Plans & crédits</h1>
      <p className="mt-1 text-sm text-slate-500">Tarification modifiable sans redéploiement — cf. cahier des charges §5.8.</p>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        {plans.map((p) => {
          const free = p.id === 'gratuit'
          return (
            <div key={p.id} className="rounded-2xl border border-slate-100 bg-white p-5">
              <div className="flex items-center justify-between">
                <input value={p.name} onChange={(e) => updatePlan(p.id, { name: e.target.value })} className="w-2/3 rounded-lg border border-transparent px-1 text-sm font-bold text-slate-900 hover:border-slate-200 focus:border-indigo-400 focus:outline-none" />
                {p.highlight && <Badge tone="violet">Mis en avant</Badge>}
              </div>
              <p className="mt-1 text-xs text-slate-400">
                {p.subscribersCount} abonné{p.subscribersCount > 1 ? 's' : ''} · {p.monthlyCredits === null ? 'crédits illimités' : `${p.monthlyCredits} crédits / mois`}
              </p>

              <div className="mt-4 space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-500">Prix (FCFA / mois)</label>
                  <input type="number" min={0} disabled={free} value={p.priceXAF} onChange={(e) => updatePlan(p.id, { priceXAF: Number(e.target.value) })} className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm focus:border-indigo-400 focus:outline-none disabled:bg-slate-50" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-500">Prix (EUR / mois)</label>
                  <input type="number" min={0} step="0.01" disabled={free} value={p.priceEUR} onChange={(e) => updatePlan(p.id, { priceEUR: Number(e.target.value) })} className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm focus:border-indigo-400 focus:outline-none disabled:bg-slate-50" />
                </div>
              </div>

              <label className="mt-3 flex items-center gap-2 text-xs text-slate-500">
                <input type="checkbox" checked={p.highlight} onChange={(e) => updatePlan(p.id, { highlight: e.target.checked })} className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600" />
                Mettre en avant sur la page tarifs
              </label>
            </div>
          )
        })}
      </div>

      <div className="mt-8">
        <h2 className="text-sm font-semibold text-slate-900">Coût des opérations IA (en crédits)</h2>
        <div className="mt-3 space-y-2 rounded-2xl border border-slate-100 bg-white p-4">
          {Object.keys(costs).map((key) => (
            <div key={key} className="flex items-center justify-between border-b border-slate-50 py-2 last:border-0">
              <span className="text-sm text-slate-700">{COST_LABELS[key] ?? key}</span>
              <input type="number" min={0} max={100} value={costs[key]} onChange={(e) => setCosts((c) => ({ ...c, [key]: Number(e.target.value) }))} className="w-20 rounded-lg border border-slate-200 px-2 py-1 text-right text-sm focus:border-indigo-400 focus:outline-none" />
            </div>
          ))}
        </div>
      </div>

      <div className="mt-6 flex items-center gap-3">
        <Button onClick={save} disabled={saving}>
          {saving ? 'Enregistrement…' : 'Enregistrer les modifications'}
        </Button>
        {msg && <span className={`text-xs font-medium ${msg.ok ? 'text-emerald-600' : 'text-rose-600'}`}>{msg.text}</span>}
      </div>
    </div>
  )
}
