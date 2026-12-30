import { Link } from 'react-router-dom'
import type { ShowcaseCard } from '@/data/showcase'
import { useMessages } from '@/context/LanguageContext'
import { LetterPreview } from './LetterPreview'

export function CategoryCard({ card, className = '' }: { card: ShowcaseCard; className?: string }) {
  const text = useMessages().showcase.cards[card.id]

  return (
    <article
      // min-h (et non une hauteur fixe) : si le texte est plus long (ex. en anglais) la carte grandit
      // au lieu de laisser l'image recouvrir le texte.
      className={`group relative flex min-h-[380px] flex-col overflow-hidden rounded-2xl border border-slate-900/5 p-6 sm:p-7 ${card.bg} transition duration-200 hover:-translate-y-1 hover:shadow-xl hover:shadow-indigo-900/10 ${className}`}
    >
      <div
        className="pointer-events-none absolute -right-12 -top-14 h-44 w-44 rounded-full bg-white/50 blur-2xl"
        aria-hidden
      />
      <div className="relative flex items-start justify-between gap-4">
        <div className="max-w-sm">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${card.chip}`}
          >
            <i className={`bi ${card.icon} text-[10px]`} aria-hidden />
            {text.tag}
          </span>
          <h3 className="mt-3 text-lg font-extrabold leading-snug text-slate-900 sm:text-xl">{text.title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{text.description}</p>
          <Link
            to={card.to}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-indigo-700 shadow-sm ring-1 ring-slate-900/5 transition hover:-translate-y-0.5 hover:shadow-md"
          >
            {text.cta}
            <i className="bi bi-arrow-right transition group-hover:translate-x-0.5" aria-hidden />
          </Link>
        </div>
        <span
          className={`hidden h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-lg sm:flex ${card.chip}`}
        >
          <i className={`bi ${card.icon}`} aria-hidden />
        </span>
      </div>
      {/* Visuel : toujours SOUS le texte (mt-auto le pousse en bas de la carte), jamais par-dessus. */}
      <div className="relative mt-6 flex flex-1 items-end justify-center pt-2">
        {card.image ? (
          <img
            src={card.image}
            alt={text.alt}
            loading="lazy"
            className="max-h-[160px] max-w-full shrink-0 rounded-lg object-contain drop-shadow-md"
          />
        ) : (
          <LetterPreview variant={card.preview} />
        )}
      </div>
    </article>
  )
}
