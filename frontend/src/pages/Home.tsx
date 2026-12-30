import { Link } from 'react-router-dom'
import { LinkButton } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Primitives'
import { HeroIllustration } from '@/components/landing/HeroIllustration'
import { CategoriesShowcase } from '@/components/landing/CategoriesShowcase'
import { useCatalog } from '@/context/CatalogContext'
import { useMessages } from '@/context/LanguageContext'
import { ReviewScene, StepArt, WriterScene } from '@/components/illustrations/Illustrations'

/*
 * Les TEXTES de cette page sont dans src/i18n (fr.ts / en.ts) : home.hero, home.how, home.why…
 * Ici on ne garde que ce qui ne change pas d'une langue à l'autre : icônes, couleurs, liens.
 * Chaque tableau ci-dessous est lu dans le même ordre que son équivalent dans le dictionnaire.
 */
const FEATURE_ICONS = ['bi-lightning-charge-fill', 'bi-shield-lock-fill', 'bi-file-earmark-text-fill', 'bi-stars']

const WHY_STYLE = [
  { icon: 'bi-clock-history', badge: 'bi-lightning-charge-fill', accent: 'from-indigo-500 to-violet-500', badgeTone: 'text-indigo-600' },
  { icon: 'bi-shield-check', badge: 'bi-lock-fill', accent: 'from-emerald-500 to-teal-600', badgeTone: 'text-emerald-600' },
  { icon: 'bi-phone', badge: 'bi-laptop', accent: 'from-sky-500 to-indigo-600', badgeTone: 'text-sky-600' },
  { icon: 'bi-award', badge: 'bi-file-earmark-text-fill', accent: 'from-amber-500 to-orange-500', badgeTone: 'text-amber-600' },
]


const ADVANCED_STYLE = [
  { icon: 'bi-robot', accent: 'from-indigo-600 to-violet-600' },
  { icon: 'bi-magic', accent: 'from-sky-500 to-indigo-600' },
  { icon: 'bi-file-earmark-pdf-fill', accent: 'from-emerald-500 to-teal-600' },
]

export default function Home() {
  const { categories: CATEGORIES } = useCatalog()
  const m = useMessages()
  const h = m.home

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -top-24 right-0 h-96 w-96 rounded-full bg-gradient-to-br from-indigo-200/50 to-violet-200/50 blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:py-20">
          <div>
            <Badge tone="violet">
              <i className="bi bi-stars" aria-hidden /> {h.hero.badge}
            </Badge>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.1] tracking-tight text-slate-900 sm:text-5xl">
              {h.hero.titleA}{' '}
              <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
                {h.hero.titleHighlight}
              </span>{' '}
              {h.hero.titleB}
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-slate-500">{h.hero.text}</p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <LinkButton to="/inscription" size="lg" icon={<i className="bi bi-magic" />}>
                {h.hero.ctaPrimary}
              </LinkButton>
              <LinkButton to="/modeles" size="lg" variant="outline" icon={<i className="bi bi-grid-3x3-gap" />}>
                {h.hero.ctaSecondary}
              </LinkButton>
            </div>

            {/* 2 colonnes : chaque avantage garde une largeur lisible (4 colonnes étaient trop étroites) */}
            <div className="mt-10 grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
              {h.hero.features.map((f, i) => (
                <div key={f.title} className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                    <i className={`bi ${FEATURE_ICONS[i]}`} aria-hidden />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{f.title}</p>
                    <p className="text-xs leading-relaxed text-slate-500">{f.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Illustration principale */}
          <HeroIllustration />
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <Badge tone="indigo">
              <i className="bi bi-collection-fill" aria-hidden /> {h.categories.badge}
            </Badge>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{h.categories.title}</h2>
            <p className="mt-2 max-w-xl text-sm text-slate-500">{h.categories.text}</p>
          </div>
          <Link to="/categories" className="text-sm font-semibold text-indigo-600 hover:underline">
            {h.categories.all}
          </Link>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {CATEGORIES.map((cat) => {
            // Noms/descriptions des catégories de base traduits ; une catégorie créée plus tard garde le texte saisi par l'admin.
            const tr = (m.catalog.categories as Record<string, { name: string; description: string } | undefined>)[cat.id]
            return (
              <Link
                key={cat.id}
                to={`/categories/${cat.id}`}
                className={`group rounded-2xl border bg-gradient-to-b p-5 transition hover:-translate-y-0.5 hover:shadow-md ${cat.card}`}
              >
                <div className={`mb-4 flex h-11 w-11 items-center justify-center rounded-xl ${cat.iconBox}`}>
                  <i className={`bi ${cat.icon} text-lg`} aria-hidden />
                </div>
                <h3 className="text-sm font-bold text-slate-900">{tr?.name ?? cat.name}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{tr?.description ?? cat.description}</p>
                <p className={`mt-4 text-xs font-semibold ${cat.accent}`}>
                  {h.categories.explore} <span className="transition group-hover:translate-x-0.5">→</span>
                </p>
              </Link>
            )
          })}
        </div>
      </section>

      {/* Comment ça marche ? */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="text-center">
          <Badge tone="violet">
            <i className="bi bi-signpost-split-fill" aria-hidden /> {h.how.badge}
          </Badge>
          <h2 className="mx-auto mt-3 max-w-xl text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {h.how.title}
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-slate-500">{h.how.text}</p>
        </div>

        <div className="relative mt-12">
          <div
            className="pointer-events-none absolute left-[12%] right-[12%] top-10 hidden h-0.5 rounded bg-gradient-to-r from-indigo-100 via-indigo-200 to-indigo-100 lg:block"
            aria-hidden
          />
          <ol className="relative grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {h.how.steps.map((step, index) => (
              <li key={step.title} className="flex flex-col items-center text-center">
                <div className="relative">
                  <StepArt step={(index + 1) as 1 | 2 | 3 | 4} className="h-24 w-24" />
                  <span className="absolute -right-1 -top-1 flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-indigo-600 to-violet-600 text-xs font-bold text-white ring-4 ring-[#f7f7fb]">
                    {index + 1}
                  </span>
                </div>
                <h3 className="mt-5 text-sm font-bold text-slate-900">{step.title}</h3>
                <p className="mt-1.5 max-w-[15rem] text-xs leading-relaxed text-slate-500">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Illustrations : qui utilise LettreAI, et ce que l'on obtient */}
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <WriterScene className="w-full" />
          <div>
            <Badge tone="violet">
              <i className="bi bi-stars" aria-hidden /> {h.scenes.forEveryoneBadge}
            </Badge>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {h.scenes.forEveryoneTitle}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-500">{h.scenes.forEveryoneText}</p>
          </div>
        </div>
        <div className="mt-14 grid items-center gap-10 lg:grid-cols-2">
          <div className="order-2 lg:order-1">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{h.scenes.cleanTitle}</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-500">{h.scenes.cleanText}</p>
          </div>
          <ReviewScene className="order-1 w-full lg:order-2" />
        </div>
      </section>

      {/* Explorez nos modèles */}
      <CategoriesShowcase />

      {/* Why choose */}
      <section className="border-y border-slate-100 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6">
          <Badge tone="indigo">{h.why.badge}</Badge>
          <h2 className="mx-auto mt-3 max-w-xl text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {h.why.title}
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-slate-500">{h.why.text}</p>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {h.why.items.map((item, i) => {
              const w = WHY_STYLE[i]
              return (
                <div
                  key={item.title}
                  className="group flex flex-col items-center rounded-2xl border border-slate-100 bg-white p-6 text-center transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className={`relative mb-5 flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br ${w.accent} text-white shadow-sm`}>
                    <span className="absolute -left-3 -top-3 h-10 w-10 rounded-full bg-white/20 blur-md" aria-hidden />
                    <span className="absolute -right-2 -top-2 h-6 w-6 rounded-full bg-white/25" aria-hidden />
                    <i className={`bi ${w.icon} relative text-4xl`} aria-hidden />
                    <span className={`absolute -bottom-3 -right-3 flex h-9 w-9 items-center justify-center rounded-xl bg-white text-base shadow ring-1 ring-slate-100 ${w.badgeTone}`}>
                      <i className={`bi ${w.badge}`} aria-hidden />
                    </span>
                  </div>
                  <p className="text-sm font-bold text-slate-900">{item.title}</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{item.text}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Fonctionnalités avancées — uniquement des fonctions qui existent réellement */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="text-center">
          <Badge tone="indigo">
            <i className="bi bi-gem" aria-hidden /> {h.advanced.badge}
          </Badge>
          <h2 className="mx-auto mt-3 max-w-2xl text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {h.advanced.title}
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-slate-500">{h.advanced.text}</p>
        </div>

        <div className="mt-10 grid gap-5 lg:grid-cols-3">
          {h.advanced.items.map((feature, i) => {
            const st = ADVANCED_STYLE[i]
            return (
              <div
                key={feature.title}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className={`relative flex h-40 items-center justify-center overflow-hidden bg-gradient-to-br ${st.accent}`}>
                  <div className="absolute -left-6 -top-6 h-24 w-24 rounded-full bg-white/10 blur-xl" aria-hidden />
                  <div className="absolute -bottom-8 -right-4 h-24 w-24 rounded-full bg-white/10" aria-hidden />
                  <span className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-white/15 text-white ring-1 ring-white/30 backdrop-blur">
                    <i className={`bi ${st.icon} text-3xl`} aria-hidden />
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="text-base font-bold text-slate-900">{feature.title}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-500">{feature.text}</p>
                  <ul className="mt-4 space-y-1.5">
                    {feature.points.map((point) => (
                      <li key={point} className="flex items-center gap-2 text-xs font-medium text-slate-600">
                        <i className="bi bi-check-circle-fill text-emerald-500" aria-hidden /> {point}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="flex flex-col items-center gap-6 rounded-3xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-14 text-center sm:px-12">
          <h2 className="max-w-xl text-2xl font-extrabold tracking-tight text-white sm:text-3xl">{h.cta.title}</h2>
          <p className="max-w-md text-sm text-indigo-100">{h.cta.text}</p>
          <LinkButton to="/inscription" variant="secondary" size="lg" className="!bg-white !text-indigo-700">
            {h.cta.button}
          </LinkButton>
        </div>
      </section>
    </div>
  )
}
