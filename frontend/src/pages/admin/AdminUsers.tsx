/**
 * AdminUsers — gestion des comptes (API : /admin/users…).
 * Actions : suspendre/réactiver, changer le rôle, offrir des crédits, attribuer/révoquer un abonnement.
 */
import { useCallback, useEffect, useState } from 'react'
import type { AdminUserRow, PlanId, Role } from '@/types'
import { api, errorMessage, paginated, unwrap } from '@/services/api'
import { Badge } from '@/components/ui/Primitives'
import { Pager } from '@/components/ui/Pager'

const ROLE_TONE = { utilisateur: 'slate', premium: 'violet', admin: 'amber' } as const
const PLAN_TONE = { gratuit: 'slate', premium: 'violet', entreprise: 'indigo' } as const
const ROLES: Role[] = ['utilisateur', 'premium', 'admin']

export default function AdminUsers() {
  const [users, setUsers] = useState<AdminUserRow[]>([])
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [lastPage, setLastPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await paginated<AdminUserRow>('/admin/users', { search: search || undefined, page })
      setUsers(res.items)
      setLastPage(res.lastPage)
      setTotal(res.total)
      setError('')
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setLoading(false)
    }
  }, [search, page])

  useEffect(() => {
    load()
  }, [load])

  // recherche avec un petit délai (évite un appel à chaque frappe)
  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1)
      setSearch(query)
    }, 350)
    return () => clearTimeout(t)
  }, [query])

  function replace(row: AdminUserRow) {
    setUsers((prev) => prev.map((u) => (u.id === row.id ? row : u)))
  }

  async function act(fn: () => Promise<void>, ok: string) {
    setError('')
    setInfo('')
    try {
      await fn()
      setInfo(ok)
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  const toggleStatus = (u: AdminUserRow) =>
    act(async () => replace(unwrap<AdminUserRow>(await api.patch(`/admin/users/${u.id}/${u.status === 'actif' ? 'suspend' : 'reactivate'}`))), u.status === 'actif' ? 'Compte suspendu.' : 'Compte réactivé.')

  const changeRole = (u: AdminUserRow, role: Role) => act(async () => replace(unwrap<AdminUserRow>(await api.patch(`/admin/users/${u.id}/role`, { role }))), 'Rôle modifié.')

  const grantCredits = (u: AdminUserRow) => {
    const raw = window.prompt(`Combien de crédits offrir à ${u.name} ?`, '10')
    const amount = Number(raw)
    if (!raw || !Number.isInteger(amount) || amount < 1) return
    return act(async () => {
      await api.post(`/admin/users/${u.id}/credits`, { amount })
    }, `${amount} crédits offerts.`)
  }

  const setPlan = (u: AdminUserRow, plan: PlanId) =>
    act(async () => {
      if (plan === 'gratuit') await api.delete(`/admin/users/${u.id}/subscription`)
      else await api.post(`/admin/users/${u.id}/subscription`, { plan, billing_cycle: 'mensuel' })
      await load()
    }, plan === 'gratuit' ? 'Abonnement révoqué.' : `Plan ${plan} attribué.`)

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Utilisateurs</h1>
          <p className="mt-1 text-sm text-slate-500">{total} comptes enregistrés sur la plateforme.</p>
        </div>
        <div className="relative w-full sm:w-72">
          <i className="bi bi-search absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un utilisateur…"
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>
      </div>

      {error && <p className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">{error}</p>}
      {info && <p className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">{info}</p>}

      <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-100 bg-white">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
              <th className="px-4 py-3 font-semibold">Utilisateur</th>
              <th className="px-4 py-3 font-semibold">Rôle</th>
              <th className="px-4 py-3 font-semibold">Plan</th>
              <th className="px-4 py-3 font-semibold">Lettres</th>
              <th className="px-4 py-3 font-semibold">Inscrit le</th>
              <th className="px-4 py-3 font-semibold">Statut</th>
              <th className="px-4 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-slate-50 last:border-0">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-50 text-xs font-bold text-indigo-600">{(u.name[0] ?? '?').toUpperCase()}</span>
                    <div>
                      <p className="font-medium text-slate-800">{u.name}</p>
                      <p className="text-xs text-slate-400">{u.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <select value={u.role} onChange={(e) => changeRole(u, e.target.value as Role)} className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs focus:outline-none">
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                  <span className="sr-only">
                    <Badge tone={ROLE_TONE[u.role]}>{u.role}</Badge>
                  </span>
                </td>
                <td className="px-4 py-3">
                  <select value={u.plan} onChange={(e) => setPlan(u, e.target.value as PlanId)} className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs focus:outline-none">
                    {(['gratuit', 'premium', 'entreprise'] as PlanId[]).map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                  <span className="sr-only">
                    <Badge tone={PLAN_TONE[u.plan]}>{u.plan}</Badge>
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-600">{u.lettersCount}</td>
                <td className="px-4 py-3 text-slate-500">{new Date(u.joinedAt).toLocaleDateString('fr-FR')}</td>
                <td className="px-4 py-3">
                  <Badge tone={u.status === 'actif' ? 'emerald' : 'rose'}>{u.status}</Badge>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => grantCredits(u)} className="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-100">
                      + Crédits
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleStatus(u)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${u.status === 'actif' ? 'bg-rose-50 text-rose-600 hover:bg-rose-100' : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'}`}
                    >
                      {u.status === 'actif' ? 'Suspendre' : 'Réactiver'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {loading && <p className="px-4 py-8 text-center text-sm text-slate-400">Chargement…</p>}
        {!loading && users.length === 0 && <p className="px-4 py-8 text-center text-sm text-slate-400">Aucun utilisateur trouvé.</p>}
      </div>
      <Pager page={page} lastPage={lastPage} onChange={setPage} />
    </div>
  )
}
