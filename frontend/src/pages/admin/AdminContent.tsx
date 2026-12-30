/**
 * AdminContent — contenus diffusés aux utilisateurs :
 *  - Notifications : diffusion réelle (tous / abonnés / comptes gratuits) + historique avec taux de lecture ;
 *  - FAQ : ajout, modification, publication, ordre, suppression (tout passe par l'API).
 */
import { useCallback, useEffect, useState } from 'react'
import { api, errorMessage, unwrap } from '@/services/api'
import { Button } from '@/components/ui/Button'
import { timeAgo } from '@/components/layout/NotificationsPanel'
import type { FaqItem } from '@/services/faq'

type Audience = 'all' | 'premium' | 'free'
type BType = 'info' | 'template' | 'security' | 'success'
interface BroadcastRow { batch: string; title: string; text: string; type: string; recipients: number; reads: number; sentAt: string }

const inputCls = 'w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100'
const TYPE_LABELS: Record<BType, string> = { info: 'Information', template: 'Nouveauté', security: 'Sécurité', success: 'Succès' }
const AUDIENCE_LABELS: Record<Audience, string> = { all: 'Tous les utilisateurs', premium: 'Abonnés uniquement', free: 'Comptes gratuits' }

function NotificationsTab() {
  const [form, setForm] = useState({ title: '', text: '', type: 'info' as BType, audience: 'all' as Audience, link: '' })
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [history, setHistory] = useState<BroadcastRow[]>([])

  const load = useCallback(async () => setHistory(unwrap<BroadcastRow[]>(await api.get('/admin/notifications/broadcasts')).slice(0, 10)), [])
  useEffect(() => {
    void load().catch(() => undefined)
  }, [load])

  async function send() {
    if (!form.title.trim() || !form.text.trim()) return
    setBusy(true)
    setMsg(null)
    try {
      const res = unwrap<{ recipients: number }>(await api.post('/admin/notifications/broadcast', { ...form, link: form.link.trim() || null }))
      setMsg({ ok: true, text: `Notification envoyée à ${res.recipients} utilisateur${res.recipients > 1 ? 's' : ''}.` })
      setForm((f) => ({ ...f, title: '', text: '', link: '' }))
      void load()
    } catch (e) {
      setMsg({ ok: false, text: errorMessage(e) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mt-6 space-y-6">
      <div className="space-y-4 rounded-2xl border border-slate-100 bg-white p-6">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700" htmlFor="b-title">Titre</label>
          <input id="b-title" maxLength={150} value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="Ex. Nouveau modèle disponible" className={inputCls} />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700" htmlFor="b-text">Message</label>
          <textarea id="b-text" rows={3} maxLength={1000} value={form.text} onChange={(e) => setForm((f) => ({ ...f, text: e.target.value }))} className={`${inputCls} resize-none`} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="mb-1.5 text-sm font-medium text-slate-700">Type</p>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(TYPE_LABELS) as BType[]).map((t) => (
                <button key={t} type="button" onClick={() => setForm((f) => ({ ...f, type: t }))} aria-pressed={form.type === t} className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${form.type === t ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 text-slate-600'}`}>
                  {TYPE_LABELS[t]}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700" htmlFor="b-aud">Destinataires</label>
            <select id="b-aud" value={form.audience} onChange={(e) => setForm((f) => ({ ...f, audience: e.target.value as Audience }))} className={inputCls}>
              {(Object.keys(AUDIENCE_LABELS) as Audience[]).map((a) => (
                <option key={a} value={a}>{AUDIENCE_LABELS[a]}</option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700" htmlFor="b-link">Lien au clic <span className="font-normal text-slate-400">(facultatif, page interne)</span></label>
          <input id="b-link" value={form.link} onChange={(e) => setForm((f) => ({ ...f, link: e.target.value }))} placeholder="/modeles" className={inputCls} />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={() => void send()} disabled={busy || !form.title.trim() || !form.text.trim()} icon={<i className="bi bi-broadcast" />}>
            {busy ? 'Envoi…' : 'Diffuser'}
          </Button>
          {msg && <span className={`text-xs font-medium ${msg.ok ? 'text-emerald-600' : 'text-rose-600'}`} role="status">{msg.text}</span>}
        </div>
      </div>

      <div>
        <h2 className="mb-2 text-sm font-bold text-slate-800">Dernières diffusions</h2>
        {history.length === 0 ? (
          <p className="rounded-2xl border border-slate-100 bg-white p-5 text-sm text-slate-400">Aucune diffusion pour l’instant.</p>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white">
            {history.map((h) => (
              <div key={h.batch} className="flex items-center justify-between gap-3 border-b border-slate-50 px-4 py-3 last:border-0">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-800">{h.title}</p>
                  <p className="truncate text-xs text-slate-400">{TYPE_LABELS[h.type as BType] ?? h.type} · {timeAgo(h.sentAt.replace(' ', 'T') + (h.sentAt.endsWith('Z') ? '' : 'Z'))}</p>
                </div>
                <div className="shrink-0 text-right text-xs text-slate-500">
                  <p className="font-semibold text-slate-700">{h.recipients} destinataire{h.recipients > 1 ? 's' : ''}</p>
                  <p>{h.recipients ? Math.round((h.reads / h.recipients) * 100) : 0} % lu</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function FaqTab() {
  const [items, setItems] = useState<FaqItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState<{ id: string | null; category: string; question: string; answer: string } | null>(null)

  const load = useCallback(async () => {
    try {
      setItems(unwrap<FaqItem[]>(await api.get('/admin/faqs')))
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setLoading(false)
    }
  }, [])
  useEffect(() => {
    void load()
  }, [load])

  const run = async (fn: () => Promise<unknown>) => {
    setError(null)
    try {
      await fn()
      await load()
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  const save = () =>
    editing &&
    run(async () => {
      const body = { category: editing.category.trim() || 'Général', question: editing.question.trim(), answer: editing.answer.trim() }
      if (editing.id) await api.put(`/admin/faqs/${editing.id}`, body)
      else await api.post('/admin/faqs', body)
      setEditing(null)
    })

  const move = (index: number, dir: -1 | 1) => {
    const ids = items.map((i) => i.id)
    const j = index + dir
    if (j < 0 || j >= ids.length) return
    ;[ids[index], ids[j]] = [ids[j], ids[index]]
    setItems(ids.map((id) => items.find((i) => i.id === id) as FaqItem)) // affichage immédiat
    void run(() => api.put('/admin/faqs/reorder', { ids: ids.map(Number) }))
  }

  const categories = Array.from(new Set(items.map((i) => i.category)))

  return (
    <div className="mt-6">
      {error && <p className="mb-3 rounded-xl bg-rose-50 px-4 py-2.5 text-sm text-rose-700" role="alert">{error}</p>}

      {editing ? (
        <div className="rounded-2xl border border-slate-100 bg-white p-5">
          <p className="text-sm font-semibold text-slate-800">{editing.id ? 'Modifier la question' : 'Ajouter une question'}</p>
          <input list="faq-cats" value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value })} placeholder="Catégorie (ex. Paiement)" aria-label="Catégorie" className={`${inputCls} mt-3`} />
          <datalist id="faq-cats">{categories.map((c) => <option key={c} value={c} />)}</datalist>
          <input value={editing.question} maxLength={255} onChange={(e) => setEditing({ ...editing, question: e.target.value })} placeholder="Question" aria-label="Question" className={`${inputCls} mt-2`} />
          <textarea value={editing.answer} maxLength={3000} onChange={(e) => setEditing({ ...editing, answer: e.target.value })} placeholder="Réponse" aria-label="Réponse" rows={4} className={`${inputCls} mt-2 resize-none`} />
          <div className="mt-3 flex gap-2">
            <Button size="sm" onClick={() => void save()} disabled={!editing.question.trim() || !editing.answer.trim()}>Enregistrer</Button>
            <Button size="sm" variant="secondary" onClick={() => setEditing(null)}>Annuler</Button>
          </div>
        </div>
      ) : (
        <Button size="sm" icon={<i className="bi bi-plus-lg" />} onClick={() => setEditing({ id: null, category: categories[0] ?? 'Général', question: '', answer: '' })}>
          Ajouter une question
        </Button>
      )}

      <div className="mt-4 space-y-2">
        {loading && <p className="py-6 text-center text-sm text-slate-400">Chargement…</p>}
        {items.map((f, i) => (
          <div key={f.id} className={`flex items-start gap-3 rounded-2xl border border-slate-100 bg-white p-4 ${f.isPublished ? '' : 'opacity-60'}`}>
            <div className="flex flex-col">
              <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="h-5 w-6 text-slate-400 hover:text-slate-800 disabled:opacity-20" aria-label="Monter"><i className="bi bi-chevron-up" aria-hidden /></button>
              <button type="button" onClick={() => move(i, 1)} disabled={i === items.length - 1} className="h-5 w-6 text-slate-400 hover:text-slate-800 disabled:opacity-20" aria-label="Descendre"><i className="bi bi-chevron-down" aria-hidden /></button>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold uppercase tracking-wide text-indigo-500">{f.category}{!f.isPublished && ' · masquée'}</p>
              <p className="text-sm font-semibold text-slate-800">{f.question}</p>
              <p className="mt-1 line-clamp-2 text-xs text-slate-500">{f.answer}</p>
            </div>
            <div className="flex shrink-0 gap-1">
              <button type="button" onClick={() => void run(() => api.put(`/admin/faqs/${f.id}`, { question: f.question, answer: f.answer, category: f.category, is_published: !f.isPublished }))} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-50 hover:text-slate-700" aria-label={f.isPublished ? 'Masquer' : 'Publier'} title={f.isPublished ? 'Masquer' : 'Publier'}>
                <i className={`bi ${f.isPublished ? 'bi-eye' : 'bi-eye-slash'}`} aria-hidden />
              </button>
              <button type="button" onClick={() => setEditing({ id: f.id, category: f.category, question: f.question, answer: f.answer })} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-indigo-50 hover:text-indigo-600" aria-label="Modifier"><i className="bi bi-pencil" aria-hidden /></button>
              <button type="button" onClick={() => { if (window.confirm('Supprimer cette question ?')) void run(() => api.delete(`/admin/faqs/${f.id}`)) }} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-500" aria-label="Supprimer"><i className="bi bi-trash3" aria-hidden /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function AdminContent() {
  const [tab, setTab] = useState<'notification' | 'faq'>('notification')
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Notifications & FAQ</h1>
      <p className="mt-1 text-sm text-slate-500">Contenus diffusés aux utilisateurs.</p>
      <div className="mt-5 flex gap-1 border-b border-slate-100">
        {(['notification', 'faq'] as const).map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)} className={`border-b-2 px-3 py-2.5 text-sm font-semibold transition ${tab === t ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
            {t === 'notification' ? 'Diffuser une notification' : 'FAQ'}
          </button>
        ))}
      </div>
      {tab === 'notification' ? <NotificationsTab /> : <FaqTab />}
    </div>
  )
}
