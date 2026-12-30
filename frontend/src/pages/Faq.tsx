import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchFaqs, type FaqItem } from '@/services/faq'
import { Badge } from '@/components/ui/Primitives'

export default function Faq() {
  const [items, setItems] = useState<FaqItem[] | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const [category, setCategory] = useState<string>('all')
  const [q, setQ] = useState('')

  useEffect(() => {
    void fetchFaqs().then(setItems)
  }, [])

  const categories = useMemo(() => Array.from(new Set((items ?? []).map((i) => i.category))), [items])
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return (items ?? []).filter((i) => (category === 'all' || i.category === category) && (!needle || `${i.question} ${i.answer}`.toLowerCase().includes(needle)))
  }, [items, category, q])

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div className="text-center">
        <Badge tone="indigo">Centre d'aide</Badge>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">Questions fréquentes</h1>
        <p className="mt-2 text-sm text-slate-500">Trouvez rapidement les réponses à vos questions.</p>
      </div>

      <div className="relative mt-8">
        <i className="bi bi-search absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher une question…" aria-label="Rechercher dans la FAQ" className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100" />
      </div>

      {categories.length > 1 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {['all', ...categories].map((c) => (
            <button key={c} type="button" onClick={() => setCategory(c)} aria-pressed={category === c} className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${category === c ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-300'}`}>
              {c === 'all' ? 'Toutes' : c}
            </button>
          ))}
        </div>
      )}

      <div className="mt-6 space-y-2">
        {items === null && <p className="py-8 text-center text-sm text-slate-400">Chargement…</p>}
        {items !== null && shown.length === 0 && <p className="py-8 text-center text-sm text-slate-400">Aucune question ne correspond à votre recherche.</p>}
        {shown.map((item) => (
          <div key={item.id} className="overflow-hidden rounded-2xl border border-slate-100 bg-white">
            <button type="button" onClick={() => setOpen(open === item.id ? null : item.id)} aria-expanded={open === item.id} className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left">
              <span className="text-sm font-semibold text-slate-800">{item.question}</span>
              <i className={`bi bi-chevron-down text-slate-400 transition ${open === item.id ? 'rotate-180' : ''}`} aria-hidden />
            </button>
            {open === item.id && <p className="whitespace-pre-line px-5 pb-4 text-sm leading-relaxed text-slate-500">{item.answer}</p>}
          </div>
        ))}
      </div>

      <div className="mt-10 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-8 text-center text-white">
        <p className="text-sm font-semibold">Vous ne trouvez pas de réponse ?</p>
        <p className="mt-1 text-xs text-indigo-100">Notre équipe support vous répond sous 24h.</p>
        <a href="mailto:support@lettreai.com" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-indigo-700">
          <i className="bi bi-envelope-fill" aria-hidden /> Contacter le support
        </a>
        <p className="mt-3 text-[11px] text-indigo-200">
          ou <Link to="/modeles" className="underline">parcourez les modèles</Link>
        </p>
      </div>
    </div>
  )
}
