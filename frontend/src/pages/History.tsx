import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLetters } from '@/context/LetterContext'
import { useCatalog } from '@/context/CatalogContext'
import { useLanguage } from '@/context/LanguageContext'
import { downloadLetterPdf } from '@/services/pdf'
import { errorMessage } from '@/services/api'
import { EmptyLetters } from '@/components/illustrations/Illustrations'
import { Badge, EmptyState } from '@/components/ui/Primitives'
import { LinkButton } from '@/components/ui/Button'

type Filter = 'toutes' | 'gratuites' | 'premium'

export default function History() {
  const { letters, lettersLoading, deleteLetter, duplicateLetter } = useLetters()
  const { getTemplate } = useCatalog()
  const { m, locale } = useLanguage()
  const t = m.lettersPages.history
  const [filter, setFilter] = useState<Filter>('toutes')
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)

  /** Exécute une action sur une lettre en affichant l'erreur éventuelle. */
  async function run(id: string, action: () => Promise<unknown>) {
    setError('')
    setBusyId(id)
    try {
      await action()
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusyId(null)
    }
  }

  const filtered = letters.filter((l) => {
    if (filter === 'toutes') return true
    const template = getTemplate(l.templateId)
    return filter === 'premium' ? template?.isPremium : !template?.isPremium
  })

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">{t.title}</h1>
          <p className="mt-1 text-sm text-slate-500">{t.text}</p>
        </div>
        <LinkButton to="/modeles" icon={<i className="bi bi-plus-lg" />}>
          {t.new}
        </LinkButton>
      </div>

      <div className="mt-5 flex gap-2">
        {(['toutes', 'gratuites', 'premium'] as Filter[]).map((fl) => (
          <button
            key={fl}
            type="button"
            onClick={() => setFilter(fl)}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
              filter === fl ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 bg-white text-slate-600'
            }`}
          >
            {t.filters[fl]}
          </button>
        ))}
      </div>

      {error && <p className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">{error}</p>}

      <div className="mt-5 space-y-2">
        {lettersLoading && letters.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-400">{t.loading}</p>
        ) : filtered.length === 0 ? (
          <EmptyState
            illustration={<EmptyLetters className="h-32 w-44" />}
            title={t.emptyTitle}
            text={t.emptyText}
            action={<LinkButton to="/modeles">{t.browse}</LinkButton>}
          />
        ) : (
          filtered.map((l) => {
            const template = getTemplate(l.templateId)
            return (
              <div key={l.id} className="flex flex-col gap-3 rounded-2xl border border-slate-100 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                <Link to={`/app/lettres/${l.id}`} className="flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                    <i className="bi bi-file-earmark-text-fill" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800">{l.title}</p>
                    <p className="text-xs text-slate-400">
                      {new Date(l.createdAt).toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric' })} · {new Date(l.createdAt).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </Link>

                <div className="flex items-center gap-2">
                  {template?.isPremium ? <Badge tone="violet">{t.premium}</Badge> : <Badge tone="emerald">{t.free}</Badge>}
                  <span className="text-xs font-semibold text-slate-400">PDF</span>
                  <button
                    type="button"
                    disabled={busyId === l.id}
                    onClick={() => run(l.id, () => duplicateLetter(l.id))}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-indigo-600"
                    aria-label={t.duplicate}
                  >
                    <i className="bi bi-files" aria-hidden />
                  </button>
                  <button
                    type="button"
                    disabled={busyId === l.id}
                    onClick={() => run(l.id, () => downloadLetterPdf(l.id, l.title))}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-indigo-600"
                    aria-label={t.download}
                  >
                    <i className="bi bi-download" aria-hidden />
                  </button>
                  <button
                    type="button"
                    disabled={busyId === l.id}
                    onClick={() => {
                      if (window.confirm(t.confirmDelete)) run(l.id, () => deleteLetter(l.id))
                    }}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-500"
                    aria-label={t.delete}
                  >
                    <i className="bi bi-trash3" aria-hidden />
                  </button>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
