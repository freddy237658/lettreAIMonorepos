import { Link } from 'react-router-dom'
import { useLanguage } from '@/context/LanguageContext'

const CATEGORY_LINKS = [
  { to: '/categories/emploi', id: 'emploi' },
  { to: '/categories/scolaire', id: 'scolaire' },
  { to: '/categories/administratif', id: 'administratif' },
  { to: '/categories/personnel', id: 'personnel' },
] as const

export function Footer() {
  const { m, f } = useLanguage()
  const columns = [
    {
      title: m.footer.product,
      links: [
        { to: '/modeles', label: m.nav.templates },
        { to: '/categories', label: m.nav.categories },
        { to: '/tarifs', label: m.nav.pricing },
        { to: '/faq', label: m.nav.faq },
      ],
    },
    {
      title: m.footer.categories,
      links: CATEGORY_LINKS.map((c) => ({ to: c.to, label: m.catalog.categories[c.id].name })),
    },
    {
      title: m.footer.account,
      links: [
        { to: '/connexion', label: m.nav.login },
        { to: '/inscription', label: m.nav.signUp },
        { to: '/app/mon-compte', label: m.footer.myAccount },
      ],
    },
  ]

  return (
    <footer className="border-t border-slate-100 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link to="/" className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white">
                <i className="bi bi-envelope-paper-fill text-lg" aria-hidden />
              </span>
              <span className="text-lg font-extrabold tracking-tight text-slate-900">
                Lettre<span className="text-indigo-600">AI</span>
              </span>
            </Link>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-slate-500">{m.footer.tagline}</p>
          </div>

          {columns.map((col) => (
            <div key={col.title}>
              <h3 className="text-sm font-semibold text-slate-900">{col.title}</h3>
              <ul className="mt-3 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.to}>
                    <Link to={l.to} className="text-sm text-slate-500 transition hover:text-indigo-700">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-100 pt-6 sm:flex-row">
          <p className="text-xs text-slate-400">{f(m.footer.rights, { year: new Date().getFullYear() })}</p>
          <div className="flex items-center gap-4">
            <Link to="/admin/connexion" className="text-xs text-slate-400 hover:text-indigo-600">
              {m.footer.admin}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
