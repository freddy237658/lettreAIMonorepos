import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import type { PaperStyle, Template, Tone } from '@/types'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import { useLetters, DEFAULT_STYLE } from '@/context/LetterContext'
import { useCatalog } from '@/context/CatalogContext'
import { generateLetter, transformText, type TransformTask } from '@/services/ai'
import { ApiError, errorMessage } from '@/services/api'
import { downloadLetterPdf, previewLetterPdf } from '@/services/pdf'
import { FormField } from '@/components/ui/FormField'
import { Steps } from '@/components/ui/Steps'
import { Button } from '@/components/ui/Button'
import { Spinner, Badge } from '@/components/ui/Primitives'

const TONES: Tone[] = ['professionnel', 'formel', 'cordial', 'administratif', 'academique', 'simple']

export default function CreateLetter() {
  const { templateId } = useParams()
  const navigate = useNavigate()
  const { user, hasPremium, isAdmin, refresh } = useAuth()
  const { createLetter, updateLetter } = useLetters()
  const { loadTemplate } = useCatalog()
  const { m, f, language } = useLanguage()
  const t = m.letterCreation.create
  const tones = m.lettersPages.tones
  const lang = language.code === 'en' ? 'en' : 'fr'

  // undefined = chargement, null = introuvable. Le détail (avec les champs du formulaire) vient de l'API.
  const [template, setTemplate] = useState<Template | null | undefined>(undefined)
  useEffect(() => {
    if (!templateId) return
    let cancelled = false
    loadTemplate(templateId).then((tpl) => !cancelled && setTemplate(tpl))
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templateId])

  const [step, setStep] = useState<'form' | 'generating' | 'result'>('form')
  const [data, setData] = useState<Record<string, string>>(() => ({
    nom: user ? `${user.firstName} ${user.lastName}`.trim() : '',
    email: user?.email ?? '',
    telephone: user?.phone ?? '',
    ville: user?.city ?? '',
    profession: user?.profession ?? '',
  }))
  const [tone, setTone] = useState<Tone>('professionnel')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [content, setContent] = useState('')
  const [style, setStyle] = useState<PaperStyle>({ ...DEFAULT_STYLE, fontFamily: user?.preferences?.defaultFont ?? 'sans' })
  const [savedLetterId, setSavedLetterId] = useState<string | null>(null)
  const [aiStepIndex, setAiStepIndex] = useState(0)
  const [creditError, setCreditError] = useState(false)
  const [apiError, setApiError] = useState('')
  const [busy, setBusy] = useState('')
  const [info, setInfo] = useState('')

  const progress = useMemo(() => (step === 'form' ? 1 : step === 'generating' ? 2 : 3), [step])

  if (template === undefined) {
    return <div className="mx-auto max-w-lg py-16 text-center text-sm text-slate-400">{t.loadingTemplate}</div>
  }

  if (!template) {
    return (
      <div className="mx-auto max-w-lg py-16 text-center text-sm text-slate-500">
        {t.notFound}{' '}
        <Link to="/modeles" className="font-semibold text-indigo-600 hover:underline">
          {t.backToTemplates}
        </Link>
      </div>
    )
  }

  function validate() {
    const next: Record<string, string> = {}
    for (const field of template!.fields) {
      if (field.required && !data[field.name]?.trim()) next[field.name] = t.required
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  /** Traduit une erreur API en message + états d'écran (crédits épuisés, modèle premium…). */
  function handleApiError(e: unknown) {
    if (e instanceof ApiError && e.isInsufficientCredits) {
      setCreditError(true)
      return
    }
    if (e instanceof ApiError && e.isValidation) {
      // Erreurs par champ : le serveur renvoie des clés du type « data.poste »
      const fieldErrors: Record<string, string> = {}
      for (const [key, errs] of Object.entries(e.errors)) fieldErrors[key.replace(/^data\./, '')] = errs[0]
      setErrors((prev) => ({ ...prev, ...fieldErrors }))
    }
    setApiError(errorMessage(e))
  }

  async function handleGenerate() {
    if (!validate()) return
    setCreditError(false)
    setApiError('')
    setStep('generating')
    setAiStepIndex(0)

    const tickA = setTimeout(() => setAiStepIndex(1), 700)
    const tickB = setTimeout(() => setAiStepIndex(2), 2200)

    try {
      // 1) le serveur appelle l'IA et débite les crédits ; 2) on enregistre la lettre.
      const ai = await generateLetter(template!.id, data, tone, lang)
      setContent(ai.content)
      try {
        const letter = await createLetter({ templateId: template!.id, title: template!.name, data, tone, content: ai.content, style })
        setSavedLetterId(letter.id)
      } catch (e) {
        setApiError(f(t.saveFailed, { error: errorMessage(e) }))
      }
      await refresh() // met à jour le solde de crédits affiché
      setStep('result')
    } catch (e) {
      handleApiError(e)
      setStep('form')
    } finally {
      clearTimeout(tickA)
      clearTimeout(tickB)
    }
  }

  const TASKS: Record<string, { task: TransformTask; tone?: Tone }> = {
    corriger: { task: 'correct' },
    reformuler: { task: 'rewrite' },
    professionnaliser: { task: 'rewrite', tone: 'professionnel' },
    raccourcir: { task: 'shorten' },
    developper: { task: 'expand' },
  }

  async function handleRewrite(action: keyof typeof TASKS) {
    setApiError('')
    setInfo('')
    setCreditError(false)
    setBusy(action)
    try {
      const { task, tone: forcedTone } = TASKS[action]
      const res = await transformText(task, content, forcedTone ?? tone, lang, savedLetterId ?? undefined)
      setContent(res.content)
      await refresh()
    } catch (e) {
      handleApiError(e)
    } finally {
      setBusy('')
    }
  }

  /** Enregistre le texte + la mise en forme choisis, puis exécute l'action (aperçu ou téléchargement). */
  async function saveThen(label: string, after: (id: string) => Promise<void>) {
    if (!savedLetterId) return
    setApiError('')
    setInfo('')
    setBusy(label)
    try {
      await updateLetter(savedLetterId, { content, style })
      await after(savedLetterId)
    } catch (e) {
      handleApiError(e)
    } finally {
      setBusy('')
    }
  }

  async function handleSave() {
    await saveThen('save', async () => setInfo(t.saved))
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <Link to={`/modeles/${template.id}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-indigo-600">
        <i className="bi bi-arrow-left" aria-hidden /> {t.backToTemplate}
      </Link>

      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900">{template.name}</h1>
          <p className="text-sm text-slate-500">{t.subtitle}</p>
        </div>
        <Steps steps={t.steps} current={progress} />
      </div>

      {/* STEP 1 — FORM */}
      {step === 'form' && (
        <div className="mt-8 rounded-2xl border border-slate-100 bg-white p-6">
          <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
            {template.fields.map((field) => (
              <FormField
                key={field.name}
                field={field}
                value={data[field.name] ?? ''}
                onChange={(v) => setData((d) => ({ ...d, [field.name]: v }))}
                error={errors[field.name]}
              />
            ))}
          </div>

          <div className="mt-7">
            <p className="mb-2 text-sm font-medium text-slate-700">{t.toneLabel}</p>
            <div className="flex flex-wrap gap-2">
              {TONES.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTone(id)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                    tone === id ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 text-slate-600 hover:border-indigo-300'
                  }`}
                >
                  {tones[id]}
                </button>
              ))}
            </div>
          </div>

          {creditError && (
            <p className="mt-5 rounded-xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-700">
              {t.noCredits}{' '}
              <Link to="/tarifs" className="underline">
                {t.upgrade}
              </Link>
              .
            </p>
          )}
          {apiError && <p className="mt-5 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">{apiError}</p>}

          <div className="mt-7 flex items-center justify-between">
            <p className="text-xs text-slate-400">
              {!hasPremium ? t.costOne : isAdmin ? t.adminUnlimited : t.planUnlimited}
            </p>
            <Button size="lg" onClick={handleGenerate} icon={<i className="bi bi-stars" />}>
              {t.generate}
            </Button>
          </div>
        </div>
      )}

      {/* STEP 2 — GENERATING */}
      {step === 'generating' && (
        <div className="mt-8 flex flex-col items-center rounded-2xl border border-slate-100 bg-[#181433] px-6 py-16 text-center text-white">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10">
            <i className="bi bi-robot text-3xl text-indigo-300" aria-hidden />
          </span>
          <h2 className="mt-5 text-lg font-bold">{t.generating}</h2>
          <p className="mt-1 max-w-sm text-sm text-slate-400">
            {t.generatingText}
          </p>
          <div className="mt-6 h-1.5 w-64 overflow-hidden rounded-full bg-white/10">
            <div className="h-full w-1/2 animate-pulse rounded-full bg-gradient-to-r from-indigo-500 to-violet-500" />
          </div>
          <ul className="mt-6 space-y-2 text-left text-sm">
            {t.aiSteps.map((label, i) => (
              <li key={i} className="flex items-center gap-2">
                {i < aiStepIndex ? (
                  <i className="bi bi-check-circle-fill text-emerald-400" aria-hidden />
                ) : i === aiStepIndex ? (
                  <Spinner className="h-4 w-4 text-indigo-300" />
                ) : (
                  <span className="h-4 w-4 rounded-full border border-white/20" />
                )}
                <span className={i <= aiStepIndex ? 'text-white' : 'text-slate-500'}>{label}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* STEP 3 — RESULT / EDITOR */}
      {step === 'result' && (
        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_280px]">
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <Badge tone="emerald">
                <i className="bi bi-check-circle-fill" aria-hidden /> {t.ready}
              </Badge>
              <div className="flex flex-wrap gap-2 print:hidden">
                {(['corriger', 'reformuler', 'professionnaliser', 'raccourcir', 'developper'] as const).map((action) => (
                  <button
                    key={action}
                    type="button"
                    disabled={!!busy}
                    onClick={() => handleRewrite(action)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium capitalize text-slate-600 hover:border-indigo-300 hover:text-indigo-700"
                  >
                    {busy === action ? '…' : t.actions[action]}
                  </button>
                ))}
              </div>
            </div>

            {creditError && (
              <p className="mb-3 rounded-xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-700 print:hidden">
                {t.creditsShort}{' '}
                <Link to="/tarifs" className="underline">
                  {t.seePlans}
                </Link>
              </p>
            )}
            {apiError && <p className="mb-3 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600 print:hidden">{apiError}</p>}
            {info && <p className="mb-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700 print:hidden">{info}</p>}

            <div
              className="rounded-2xl bg-white p-8 paper-shadow sm:p-12 print:shadow-none print:paper-shadow-none"
              style={{
                fontFamily: style.fontFamily === 'serif' ? 'Georgia, serif' : undefined,
                fontSize: style.fontSize,
                lineHeight: style.lineHeight,
                padding: style.margin === 'narrow' ? '1.5rem' : style.margin === 'wide' ? '3.5rem' : '2.5rem',
              }}
            >
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={16}
                className="w-full resize-none whitespace-pre-wrap border-0 text-slate-800 focus:outline-none"
                style={{ fontFamily: 'inherit', fontSize: 'inherit', lineHeight: 'inherit' }}
              />
            </div>

            <div className="mt-5 flex flex-wrap gap-3 print:hidden">
              <Button
                icon={<i className="bi bi-file-earmark-pdf-fill" />}
                disabled={!savedLetterId || !!busy}
                onClick={() => saveThen('pdf', (id) => downloadLetterPdf(id, template.name))}
              >
                {busy === 'pdf' ? t.pdfGenerating : t.downloadPdf}
              </Button>
              <Button
                variant="outline"
                icon={<i className="bi bi-eye-fill" />}
                disabled={!savedLetterId || !!busy}
                onClick={() => saveThen('preview', (id) => previewLetterPdf(id))}
              >
                {t.previewPdf}
              </Button>
              <Button variant="outline" icon={<i className="bi bi-save-fill" />} disabled={!savedLetterId || !!busy} onClick={handleSave}>
                {t.save}
              </Button>
              {savedLetterId && (
                <Button
                  variant="outline"
                  icon={<i className="bi bi-clock-history" />}
                  onClick={() => navigate('/app/mes-lettres')}
                >
                  {t.myLetters}
                </Button>
              )}
              <Button
                variant="ghost"
                icon={<i className="bi bi-arrow-repeat" />}
                onClick={() => {
                  setStep('form')
                }}
              >
                {t.editInfo}
              </Button>
            </div>
          </div>

          {/* Style panel */}
          <div className="h-fit rounded-2xl border border-slate-100 bg-white p-5 print:hidden">
            <h3 className="text-sm font-semibold text-slate-900">{t.formatting}</h3>

            <div className="mt-4">
              <p className="mb-1.5 text-xs font-medium text-slate-500">{t.font}</p>
              <div className="flex gap-2">
                {(['sans', 'serif'] as const).map((font) => (
                  <button
                    key={font}
                    type="button"
                    onClick={() => setStyle((s) => ({ ...s, fontFamily: font }))}
                    className={`flex-1 rounded-lg border py-1.5 text-xs font-medium capitalize transition ${
                      style.fontFamily === font ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    {font === 'sans' ? t.sans : t.serif}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4">
              <p className="mb-1.5 text-xs font-medium text-slate-500">{f(t.fontSize, { n: style.fontSize })}</p>
              <input
                type="range"
                min={12}
                max={20}
                value={style.fontSize}
                onChange={(e) => setStyle((s) => ({ ...s, fontSize: Number(e.target.value) }))}
                className="w-full accent-indigo-600"
              />
            </div>

            <div className="mt-4">
              <p className="mb-1.5 text-xs font-medium text-slate-500">{f(t.lineHeight, { n: style.lineHeight.toFixed(1) })}</p>
              <input
                type="range"
                min={1.2}
                max={2}
                step={0.1}
                value={style.lineHeight}
                onChange={(e) => setStyle((s) => ({ ...s, lineHeight: Number(e.target.value) }))}
                className="w-full accent-indigo-600"
              />
            </div>

            <div className="mt-4">
              <p className="mb-1.5 text-xs font-medium text-slate-500">{t.margins}</p>
              <div className="flex gap-2">
                {(['narrow', 'normal', 'wide'] as const).map((mg) => (
                  <button
                    key={mg}
                    type="button"
                    onClick={() => setStyle((s) => ({ ...s, margin: mg }))}
                    className={`flex-1 rounded-lg border py-1.5 text-xs font-medium capitalize transition ${
                      style.margin === mg ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    {t[mg]}
                  </button>
                ))}
              </div>
            </div>

            <label className="mt-4 flex items-center justify-between text-xs font-medium text-slate-500">
              {t.signature}
              <input
                type="checkbox"
                checked={style.signature}
                onChange={(e) => setStyle((s) => ({ ...s, signature: e.target.checked }))}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-400"
              />
            </label>
          </div>
        </div>
      )}
    </div>
  )
}
