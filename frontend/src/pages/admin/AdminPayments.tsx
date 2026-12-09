/** AdminPayments — transactions de la plateforme (API : GET /admin/payments). Lecture seule : seuls les webhooks modifient un paiement. */
import { useCallback, useEffect, useState } from 'react'
import { errorMessage, paginated } from '@/services/api'
import { STATUS_LABEL, type Payment } from '@/services/payments'
import { Badge, EmptyState } from '@/components/ui/Primitives'
import { Pager } from '@/components/ui/Pager'

interface AdminPayment extends Payment {
  user?: { id: string; name: string; email: string }
  provider?: string
}

interface Summary {
  revenue?: Record<string, number>
  counts?: Record<string, number>
}

export default function AdminPayments() {
  const [rows, setRows] = useState<AdminPayment[]>([])
  const [summary, setSummary] = useState<Summary>({})
  const [status, setStatus] = useState('')
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [lastPage, setLastPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await paginated<AdminPayment>('/admin/payments', { status: status || undefined, search: search || undefined, page })
      setRows(res.items)
      setLastPage(res.lastPage)
      setSummary((res.extra.summary as Summary) ?? {})
      setError('')
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setLoading(false)
    }
  }, [status, search, page])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1)
      setSearch(query)
    }, 350)
    return () => clearTimeout(t)
  }, [query])

  const paid = summary.counts?.paye ?? 0
  const failed = summary.counts?.echoue ?? 0
  const pending = summary.counts?.en_attente ?? 0

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Paiements</h1>
      <p className="mt-1 text-sm text-slate-500">
        {paid} réussis · {pending} en attente · {failed} échoués.
        {summary.revenue && Object.keys(summary.revenue).length > 0 && (
          <>
            {' '}
            Revenus : {summary.revenue.XAF ? `${summary.revenue.XAF.toLocaleString('fr-FR')} FCFA` : ''}
            {summary.revenue.XAF && summary.revenue.EUR ? ' + ' : ''}
            {summary.revenue.EUR ? `${(summary.revenue.EUR / 100).toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €` : ''}
          </>
        )}
      </p>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Référence ou e-mail…"
          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-400 focus:outline-none sm:max-w-xs"
        />
        <select value={status} onChange={(e) => { setPage(1); setStatus(e.target.value) }} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:outline-none">
          <option value="">Tous les statuts</option>
          <option value="paye">Payés</option>
          <option value="en_attente">En attente</option>
          <option value="echoue">Échoués</option>
          <option value="rembourse">Remboursés</option>
        </select>
      </div>

      {error && <p className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-600">{error}</p>}

      {!loading && rows.length === 0 ? (
        <div className="mt-6">
          <EmptyState icon="bi-receipt" title="Aucun paiement" />
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-100 bg-white">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                <th className="px-4 py-3 font-semibold">Utilisateur</th>
                <th className="px-4 py-3 font-semibold">Détail</th>
                <th className="px-4 py-3 font-semibold">Moyen</th>
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 font-semibold">Montant</th>
                <th className="px-4 py-3 font-semibold">Statut</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} className="border-b border-slate-50 last:border-0">
                  <td className="px-4 py-3 text-slate-600">{p.user?.email ?? '—'}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-800">{p.label}</p>
                    <p className="text-[11px] text-slate-400">{p.id}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-500">{p.method}</td>
                  <td className="px-4 py-3 text-slate-500">{new Date(p.createdAt).toLocaleDateString('fr-FR')}</td>
                  <td className="px-4 py-3 font-semibold text-slate-800">{p.amountDisplay}</td>
                  <td className="px-4 py-3">
                    <Badge tone={STATUS_LABEL[p.status]?.tone ?? 'slate'}>{STATUS_LABEL[p.status]?.label ?? p.status}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {loading && <p className="px-4 py-6 text-center text-sm text-slate-400">Chargement…</p>}
        </div>
      )}
      <Pager page={page} lastPage={lastPage} onChange={setPage} />

      <p className="mt-4 text-xs text-slate-400">
        Un paiement n'est marqué « payé » que par le webhook signé du prestataire, jamais depuis le navigateur (cahier des charges §5.9).
      </p>
    </div>
  )
}
