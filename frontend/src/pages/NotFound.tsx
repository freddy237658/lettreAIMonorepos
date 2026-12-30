import { LinkButton } from '@/components/ui/Button'
import { useMessages } from '@/context/LanguageContext'

export default function NotFound() {
  const t = useMessages().notFound
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-4 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-2xl text-indigo-500">
        <i className="bi bi-signpost-2-fill" aria-hidden />
      </span>
      <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-slate-900">{t.title}</h1>
      <p className="mt-2 text-sm text-slate-500">{t.text}</p>
      <LinkButton to="/" className="mt-6">
        {t.back}
      </LinkButton>
    </div>
  )
}
