/**
 * AdminDashboard — vue d'ensemble. Les chiffres viennent de 3 endpoints existants :
 *   /admin/users (total), /admin/payments (revenus), /admin/ai/providers + /admin/ai/logs (IA).
 * Le nombre de modèles vient du catalogue public.
 */
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, errorMessage, paginated, unwrap } from '@/services/api'
import { useCatalog } from '@/context/CatalogContext'
import { Card, Badge } from '@/components/ui/Primitives'

interface Provider {
  name: string
  status: 'ok' | 'quota' | 'indisponible'
  latencyMs: number
  usagePercent: number
  callsToday: number
}
interface Log {
  id: string
  task: string
  provider: string
  status: string
  userEmail: string | null
  createdAt: string
}

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const minutes = Math.floor(diff / 60_000)
  if (minutes < 1) return "à l'instant"
  if (minutes < 60) return `il y a ${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `il y a ${hours} h`
  return `il y a ${Math.floor(hours / 24)} j`
}

const STATUS_TONE: Record<string, 'emerald' | 'amber' | 'rose'> = { ok: 'emerald', quota: 'amber', indisponible: 'rose' }

export default function AdminDashboard() {
  const { templates } = useCatalog()
  const [users, setUsers] = useState<number | null>(null)
  const [revenue, setRevenue] = useState<Record<string, number>>({})
  const [providers, setProviders] = useState<Provider[]>([])
  const [logs, setLogs] = useState<Log[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    paginated('/admin/users').then((r) => setUsers(r.total)).catch((e) => setError(errorMessage(e)))
    paginated('/admin/payments').then((r) => setRevenue(((r.extra.summary as { revenue?: Record<string, number> })?.revenue) ?? {})).catch(() => {})
    api.get<unknown>('/admin/ai/providers').then((r) => setProviders(unwrap<Provider[]>(r))).catch(() => {})
    paginated<Log>('/admin/ai/logs').then((r) => setLogs(r.items.slice(0, 5))).catch(() => {})
  }, [])

  const calls = providers.reduce((sum, p) => sum + p.callsToday, 0)
  const revenueText =
    [revenue.XAF ? `${revenue.XAF.toLocaleString('fr-FR')} FCFA` : '', revenue.EUR ? `${(revenue.EUR / 100).toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €` : ''].filter(Boolean).join(' + ') || '0 FCFA'

  const stats = [
    { label: 'Utilisateurs', value: users ?? '…', icon: 'bi-people-fill', tone: 'bg-indigo-50 text-indigo-600' },
    { label: "Appels IA aujourd'hui", value: calls, icon: 'bi-cpu-fill', tone: 'bg-emerald-50 text-emerald-600' },
    { label: 'Modèles actifs', value: templates.length, icon: 'bi-grid-3x3-gap-fill', tone: 'bg-violet-50 text-violet-600' },
    { label: 'Revenus encaissés', value: revenueText, icon: 'bi-cash-stack', tone: 'bg-amber-50 text-amber-600' },
  ]

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Tableau de bord administrateur</h1>
      <p className="mt-1 text-sm text-slate-500">Vue d'ensemble de l'activité de la plateforme LettreAI.</p>
      {error && <p className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-600">{error}</p>}

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="p-5">
            <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl ${s.tone}`}>
              <i className={`bi ${s.icon}`} aria-hidden />
            </div>
            <p className="text-xl font-extrabold text-slate-900">{s.value}</p>
            <p className="text-xs text-slate-500">{s.label}</p>
          </Card>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Fournisseurs IA</h2>
            <Link to="/admin/ia" className="text-xs font-semibold text-indigo-600 hover:underline">
              Voir la supervision complète
            </Link>
          </div>
          <div className="mt-3 space-y-2">
            {providers.map((p) => (
              <div key={p.name} className="flex items-center justify-between rounded-2xl border border-slate-100 bg-white px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-50 text-slate-500">
                    <i className="bi bi-cpu-fill" aria-hidden />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{p.name}</p>
                    <p className="text-xs text-slate-400">
                      {p.callsToday} appels aujourd'hui · {p.latencyMs} ms
                    </p>
                  </div>
                </div>
                <Badge tone={STATUS_TONE[p.status]}>{p.status === 'ok' ? 'Opérationnel' : p.status === 'quota' ? 'Quota élevé' : 'Indisponible'}</Badge>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h2 className="text-sm font-semibold text-slate-900">Activité IA récente</h2>
          <div className="mt-3 space-y-3 rounded-2xl border border-slate-100 bg-white p-4">
            {logs.length === 0 && <p className="text-xs text-slate-400">Aucune activité pour le moment.</p>}
            {logs.map((l) => (
              <div key={l.id} className="flex gap-3">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-slate-500">
                  <i className="bi bi-stars text-xs" aria-hidden />
                </span>
                <div>
                  <p className="text-xs text-slate-700">
                    {l.task} via {l.provider} — {l.userEmail ?? 'système'}
                  </p>
                  <p className="text-[11px] text-slate-400">{timeAgo(l.createdAt)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
