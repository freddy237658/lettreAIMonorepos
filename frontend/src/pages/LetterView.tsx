/**
 * LetterView — détail d'une lettre : édition du texte, versions, PDF, duplication, suppression.
 * Toutes les données viennent de l'API (GET /letters/{id} renvoie aussi les versions).
 */
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import type { Letter } from '@/types'
import { useLetters } from '@/context/LetterContext'
import { useCatalog } from '@/context/CatalogContext'
import { useLanguage } from '@/context/LanguageContext'
import { ApiError, errorMessage } from '@/services/api'
import { downloadLetterPdf, previewLetterPdf } from '@/services/pdf'
import { Badge, Spinner } from '@/components/ui/Primitives'
import { Button } from '@/components/ui/Button'

export default function LetterView() {
  const { letterId } = useParams()
  const navigate = useNavigate()
  const { fetchLetter, updateLetter, deleteLetter, duplicateLetter } = useLetters()
  const { getTemplate } = useCatalog()
  const { m, f, locale } = useLanguage()
  const t = m.lettersPages.letterView
  const tones = m.lettersPages.tones as Record<string, string>

  const [letter, setLetter] = useState<Letter | null>(null)
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  useEffect(() => {
    if (!letterId) return
    setLoading(true)
    fetchLetter(letterId)
      .then((l) => {
        setLetter(l)
        setContent(l.content)
      })
      .catch((e) => {
        if (e instanceof ApiError && (e.status === 404 || e.status === 403)) setNotFound(true)
        else setError(errorMessage(e))
      })
      .finally(() => setLoading(false))
  }, [letterId, fetchLetter])

  if (loading) {
    return (
      <div className="flex justify-center py-20 text-indigo-500">
        <Spinner />
      </div>
    )
  }

  if (notFound || !letter) {
    return (
      <div className="mx-auto max-w-lg py-16 text-center text-sm text-slate-500">
        {error || t.notFound}{' '}
        <Link to="/app/mes-lettres" className="font-semibold text-indigo-600 hover:underline">
          {t.back}
        </Link>
      </div>
    )
  }

  const current = letter
  const saved = content === current.content
  const template = getTemplate(current.templateId)

  async function run(label: string, action: () => Promise<void>) {
    setError('')
    setInfo('')
    setBusy(label)
    try {
      await action()
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy('')
    }
  }

  /** Enregistre le texte (crée une nouvelle version côté serveur si le contenu a changé). */
  async function save() {
    const updated = await updateLetter(current.id, { content })
    // on recharge pour récupérer la liste de versions à jour
    const fresh = await fetchLetter(updated.id)
    setLetter(fresh)
    setContent(fresh.content)
    setInfo(t.savedInfo)
  }

  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/app/mes-lettres" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-indigo-600">
        <i className="bi bi-arrow-left" aria-hidden /> {t.back}
      </Link>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900">{current.title}</h1>
          <p className="text-xs text-slate-400">
            {f(t.createdOn, { date: new Date(current.createdAt).toLocaleDateString(locale), tone: tones[current.tone] ?? current.tone })}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {template?.isPremium ? <Badge tone="violet">{t.premium}</Badge> : <Badge tone="emerald">{t.free}</Badge>}
          {!saved && <Badge tone="amber">{t.unsaved}</Badge>}
        </div>
      </div>

      {error && <p className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">{error}</p>}
      {info && <p className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">{info}</p>}

      <div className="mt-6 rounded-2xl bg-white p-8 paper-shadow sm:p-10">
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={18}
          className="w-full resize-none whitespace-pre-wrap border-0 text-[15px] leading-relaxed text-slate-800 focus:outline-none"
        />
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <Button icon={<i className="bi bi-save-fill" />} onClick={() => run('save', save)} disabled={saved || !!busy}>
          {busy === 'save' ? t.saving : t.save}
        </Button>
        <Button
          variant="outline"
          icon={<i className="bi bi-eye-fill" />}
          disabled={!!busy}
          onClick={() => run('preview', async () => { if (!saved) await save(); await previewLetterPdf(current.id) })}
        >
          {t.preview}
        </Button>
        <Button
          variant="outline"
          icon={<i className="bi bi-file-earmark-pdf-fill" />}
          disabled={!!busy}
          onClick={() => run('pdf', async () => { if (!saved) await save(); await downloadLetterPdf(current.id, current.title) })}
        >
          {busy === 'pdf' ? t.generating : t.download}
        </Button>
        <Button
          variant="outline"
          icon={<i className="bi bi-files" />}
          disabled={!!busy}
          onClick={() => run('dup', async () => { const copy = await duplicateLetter(current.id); navigate(`/app/lettres/${copy.id}`) })}
        >
          {t.duplicate}
        </Button>
        <Button
          variant="danger"
          icon={<i className="bi bi-trash3" />}
          disabled={!!busy}
          onClick={() => {
            if (window.confirm(t.confirmDelete)) run('del', async () => { await deleteLetter(current.id); navigate('/app/mes-lettres') })
          }}
        >
          {t.delete}
        </Button>
      </div>

      {/* Historique des versions (créées par le serveur à chaque modification du texte) */}
      {current.versions.length > 0 && (
        <div className="mt-8 rounded-2xl border border-slate-100 bg-white p-5">
          <h2 className="text-sm font-semibold text-slate-900">{t.versions}</h2>
          <ul className="mt-3 divide-y divide-slate-50">
            {[...current.versions]
              .sort((a, b) => b.number - a.number)
              .map((v) => (
                <li key={v.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div>
                    <p className="text-sm font-medium text-slate-700">
                      {f(t.version, { n: v.number, label: v.label })}
                    </p>
                    <p className="text-xs text-slate-400">{new Date(v.createdAt).toLocaleString(locale)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setContent(v.content)
                      setInfo(t.restored)
                    }}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:border-indigo-300 hover:text-indigo-700"
                  >
                    {t.restore}
                  </button>
                </li>
              ))}
          </ul>
        </div>
      )}
    </div>
  )
}
