import { Link } from 'react-router-dom'
import { useLetters } from '@/context/LetterContext'
import { useCatalog } from '@/context/CatalogContext'
import { useLanguage } from '@/context/LanguageContext'
import { Badge, EmptyState } from '@/components/ui/Primitives'
import { LinkButton } from '@/components/ui/Button'
import { EmptyLetters } from '@/components/illustrations/Illustrations'

export default function Favorites() {
  const { favorites, toggleFavorite } = useLetters()
  const { templates: all, getCategory } = useCatalog()
  const { m } = useLanguage()
  const t = m.appPages.favorites
  const catTr = m.catalog.categories as Record<string, { name: string }>
  const templates = all.filter((tpl) => favorites.includes(tpl.id))

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">{t.title}</h1>
      <p className="mt-1 text-sm text-slate-500">{t.text}</p>

      {templates.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            illustration={<EmptyLetters className="h-32 w-44" />}
            title={t.emptyTitle}
            text={t.emptyText}
            action={<LinkButton to="/modeles">{t.browse}</LinkButton>}
          />
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {templates.map((tpl) => {
            const cat = getCategory(tpl.categoryId)
            return (
              <div key={tpl.id} className="rounded-2xl border border-slate-100 bg-white p-4">
                <div className="flex items-center justify-between">
                  <span className={`text-[11px] font-semibold ${cat?.accent}`}>{cat ? (catTr[cat.id]?.name ?? cat.name) : ''}</span>
                  {tpl.isPremium ? <Badge tone="violet">{t.premium}</Badge> : <Badge tone="emerald">{t.free}</Badge>}
                </div>
                <Link to={`/modeles/${tpl.id}`}>
                  <h3 className="mt-1.5 text-sm font-bold text-slate-900 hover:text-indigo-700">{tpl.name}</h3>
                </Link>
                <p className="mt-1 line-clamp-2 text-xs text-slate-500">{tpl.description}</p>
                <div className="mt-4 flex items-center gap-2">
                  <Link
                    to={`/modeles/${tpl.id}`}
                    className="flex-1 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 py-2 text-center text-xs font-semibold text-white hover:brightness-110"
                  >
                    {t.use}
                  </Link>
                  <button
                    type="button"
                    onClick={() => toggleFavorite(tpl.id).catch(() => {})}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-500"
                    aria-label={t.remove}
                  >
                    <i className="bi bi-heart-fill" aria-hidden />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
