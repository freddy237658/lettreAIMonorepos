import { Link, useNavigate, useParams } from 'react-router-dom'
import { useCatalog } from '@/context/CatalogContext'
import { TemplateThumb } from '@/components/design/TemplateThumb'
import { Badge } from '@/components/ui/Primitives'
import { Button, LinkButton } from '@/components/ui/Button'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import { useLetters } from '@/context/LetterContext'

export default function TemplateDetail() {
  const { templateId } = useParams()
  const { getTemplate, getCategory, loading } = useCatalog()
  const template = getTemplate(templateId)
  const navigate = useNavigate()
  const { isAuthenticated, hasPremium } = useAuth()
  const { toggleFavorite, isFavorite } = useLetters()
  const { m, f } = useLanguage()
  const t = m.appPages.templateDetail
  const catTr = m.catalog.categories as Record<string, { name: string }>

  if (!template && loading) {
    return <div className="mx-auto max-w-2xl px-4 py-20 text-center text-sm text-slate-400">{t.loading}</div>
  }

  if (!template) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <p className="text-sm text-slate-500">{t.notFound}</p>
        <LinkButton to="/modeles" className="mt-4 inline-flex" variant="outline">
          {t.back}
        </LinkButton>
      </div>
    )
  }

  const category = getCategory(template.categoryId)
  const locked = template.isPremium && !hasPremium
  const fav = isFavorite(template.id)

  function handleUse() {
    if (!isAuthenticated) {
      navigate('/connexion', { state: { from: `/modeles/${template!.id}` } })
      return
    }
    if (locked) {
      navigate('/tarifs')
      return
    }
    navigate(`/app/creer/${template!.id}`)
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <Link to="/modeles" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-indigo-600">
        <i className="bi bi-arrow-left" aria-hidden /> {t.back}
      </Link>

      <div className="mt-6 grid gap-10 lg:grid-cols-2 lg:items-start">
        <div className="flex items-center justify-center rounded-3xl bg-gradient-to-b from-slate-50 to-white p-10">
          <div className="w-72 max-w-full">
            <TemplateThumb template={template} />
          </div>
        </div>

        <div>
          <span className={`text-xs font-semibold ${category?.accent}`}>{category ? (catTr[category.id]?.name ?? category.name) : ''}</span>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{template.name}</h1>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {template.isPremium ? <Badge tone="violet">{t.premium}</Badge> : <Badge tone="emerald">{t.free}</Badge>}
            {template.popular && <Badge tone="amber">{t.popular}</Badge>}
            <span className="inline-flex items-center gap-1 text-xs text-amber-500">
              <i className="bi bi-star-fill" aria-hidden /> {template.rating ? template.rating.toFixed(1) : '—'}{' '}
              <span className="text-slate-400">{f(t.reviews, { n: template.ratingCount ?? 0 })}</span>
            </span>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-slate-600">{template.description}</p>

          <ul className="mt-5 space-y-2 text-sm text-slate-600">
            <li className="flex items-center gap-2">
              <i className="bi bi-check-circle-fill text-emerald-500" aria-hidden /> {t.f1}
            </li>
            <li className="flex items-center gap-2">
              <i className="bi bi-check-circle-fill text-emerald-500" aria-hidden /> {t.f2}
            </li>
            <li className="flex items-center gap-2">
              <i className="bi bi-check-circle-fill text-emerald-500" aria-hidden /> {t.f3}
            </li>
          </ul>

          <div className="mt-7 flex items-center gap-3">
            <Button size="lg" onClick={handleUse} icon={locked ? <i className="bi bi-lock-fill" /> : <i className="bi bi-magic" />}>
              {locked ? t.unlock : t.use}
            </Button>
            <button
              type="button"
              onClick={() => (isAuthenticated ? toggleFavorite(template.id).catch(() => {}) : navigate('/connexion'))}
              className={`flex h-11 w-11 items-center justify-center rounded-xl border transition ${
                fav ? 'border-rose-200 bg-rose-50 text-rose-500' : 'border-slate-200 text-slate-400 hover:text-rose-500'
              }`}
              aria-label={fav ? t.removeFavorite : t.addFavorite}
            >
              <i className={`bi ${fav ? 'bi-heart-fill' : 'bi-heart'}`} aria-hidden />
            </button>
          </div>

          {locked && (
            <p className="mt-3 text-xs text-slate-400">
              {t.lockedText}{' '}
              <Link to="/tarifs" className="font-semibold text-indigo-600 hover:underline">
                {t.seeOffers}
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
