/**
 * CatalogContext — catégories et modèles de lettres, lus depuis l'API (public, sans connexion).
 *
 * L'API fournit : id (slug), nom, icône, description, modèles, champs du formulaire.
 * Le style visuel des cartes (couleurs Tailwind) reste défini dans data/categories.ts :
 * on FUSIONNE les deux ; une catégorie créée par l'admin reçoit un style neutre par défaut.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Category, PaperLayout, Template, TemplateField } from '@/types'
import { CATEGORIES as STYLES } from '@/data/categories'
import type { DesignDoc, TemplateStatus } from '@/types/design'
import { api, errorMessage, unwrap } from '@/services/api'

interface ApiCategory {
  id: string
  name: string
  icon: string
  description: string | null
  templatesCount?: number
  defaultPremium?: boolean
}

export interface ApiTemplate {
  id: string
  name: string
  description: string | null
  categoryId: string
  layout: PaperLayout
  isPremium: boolean
  isPopular: boolean
  rating?: number
  ratingCount?: number
  fields?: TemplateField[]
  design?: DesignDoc | null
  status?: TemplateStatus
}

const DEFAULT_STYLE = {
  examples: [] as string[],
  card: 'from-slate-50 to-white border-slate-100',
  iconBox: 'bg-slate-100 text-slate-600',
  accent: 'text-slate-600',
}

export function mapCategory(c: ApiCategory): Category {
  const style = STYLES.find((s) => s.id === c.id)
  return {
    ...DEFAULT_STYLE,
    ...(style ? { examples: style.examples, card: style.card, iconBox: style.iconBox, accent: style.accent } : {}),
    id: c.id,
    name: c.name,
    icon: c.icon || 'bi-folder-fill',
    description: c.description ?? '',
    defaultPremium: !!c.defaultPremium,
  }
}

export function mapTemplate(t: ApiTemplate): Template {
  return {
    id: t.id,
    name: t.name,
    categoryId: t.categoryId,
    description: t.description ?? '',
    isPremium: !!t.isPremium,
    popular: !!t.isPopular,
    addedAt: '',
    layout: t.layout ?? 'classic',
    fields: (t.fields ?? []).map((f) => ({ ...f, required: !!f.required, half: !!f.half, options: f.options ?? undefined, placeholder: f.placeholder ?? undefined })),
    rating: t.rating,
    ratingCount: t.ratingCount,
    design: t.design ?? null,
    status: t.status,
  }
}

interface CatalogValue {
  categories: Category[]
  templates: Template[]
  loading: boolean
  error: string
  reload: () => Promise<void>
  getTemplate: (slug?: string) => Template | undefined
  getCategory: (slug?: string) => Category | undefined
  /** Charge le détail d'un modèle (avec ses champs) — nécessaire pour le formulaire de création. */
  loadTemplate: (slug: string) => Promise<Template | null>
}

const CatalogContext = createContext<CatalogValue | null>(null)

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [categories, setCategories] = useState<Category[]>([])
  const [templates, setTemplates] = useState<Template[]>([])
  const [details, setDetails] = useState<Record<string, Template>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const reload = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [cats, tpls] = await Promise.all([
        api.get<unknown>('/categories').then((r) => unwrap<ApiCategory[]>(r)),
        api.get<unknown>('/templates').then((r) => unwrap<ApiTemplate[]>(r)),
      ])
      setCategories(cats.map(mapCategory))
      setTemplates(tpls.map(mapTemplate))
      setDetails({})
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    reload()
  }, [reload])

  const getTemplate = useCallback((slug?: string) => (slug ? (details[slug] ?? templates.find((t) => t.id === slug)) : undefined), [details, templates])
  const getCategory = useCallback((slug?: string) => categories.find((c) => c.id === slug), [categories])

  const loadTemplate = useCallback(
    async (slug: string) => {
      if (details[slug]) return details[slug]
      try {
        const t = mapTemplate(unwrap<ApiTemplate>(await api.get(`/templates/${slug}`)))
        setDetails((d) => ({ ...d, [slug]: t }))
        return t
      } catch {
        return null
      }
    },
    [details],
  )

  const value = useMemo(
    () => ({ categories, templates, loading, error, reload, getTemplate, getCategory, loadTemplate }),
    [categories, templates, loading, error, reload, getTemplate, getCategory, loadTemplate],
  )
  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
}

export function useCatalog() {
  const ctx = useContext(CatalogContext)
  if (!ctx) throw new Error('useCatalog must be used within CatalogProvider')
  return ctx
}
