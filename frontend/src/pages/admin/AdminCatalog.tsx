/**
 * AdminCatalog — gestion du catalogue (API : /admin/categories, /admin/templates, /admin/templates/{slug}/fields).
 * Après chaque modification, on recharge le catalogue public pour que tout le site soit à jour.
 */
import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import type { FieldType, Template, TemplateField } from '@/types'
import { mapTemplate, useCatalog, type ApiTemplate } from '@/context/CatalogContext'
import { hasCanvas } from '@/types/design'
import { DesignCanvas } from '@/components/design/DesignCanvas'
import { api, errorMessage, unwrap } from '@/services/api'
import { Badge } from '@/components/ui/Primitives'
import { Button } from '@/components/ui/Button'

const FIELD_TYPES: FieldType[] = ['text', 'textarea', 'email', 'tel', 'date', 'select']

export default function AdminCatalog() {
  const { categories, reload: reloadPublic, loading } = useCatalog()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  // L'admin voit TOUS les modèles (brouillons compris) : on ne passe pas par le catalogue public.
  const [templates, setTemplates] = useState<Template[]>([])
  const loadAdminTemplates = useCallback(async () => {
    const list = unwrap<ApiTemplate[]>(await api.get('/admin/templates'))
    setTemplates(list.map(mapTemplate))
  }, [])
  const loadTemplate = useCallback(async (slug: string): Promise<Template | null> => {
    try {
      return mapTemplate(unwrap<ApiTemplate>(await api.get(`/admin/templates/${slug}`)))
    } catch {
      return null
    }
  }, [])
  /** Recharge la liste admin ET le catalogue public (pour que tout le site reste à jour). */
  const reload = useCallback(async () => {
    await Promise.all([loadAdminTemplates(), reloadPublic()])
  }, [loadAdminTemplates, reloadPublic])

  const [tab, setTab] = useState<'categories' | 'modeles'>('modeles')
  const [editingId, setEditingId] = useState<string | null>(params.get('modele'))
  const [editing, setEditing] = useState<Template | null>(null)
  const [fields, setFields] = useState<TemplateField[]>([])
  const [newCatName, setNewCatName] = useState('')
  const [newTpl, setNewTpl] = useState({ name: '', category: '' })
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  async function act(fn: () => Promise<void>, ok?: string) {
    setMsg(null)
    try {
      await fn()
      if (ok) setMsg({ ok: true, text: ok })
    } catch (e) {
      setMsg({ ok: false, text: errorMessage(e) })
    }
  }

  useEffect(() => {
    loadAdminTemplates().catch((e) => setMsg({ ok: false, text: errorMessage(e) }))
  }, [loadAdminTemplates])

  // Charge les champs du modèle sélectionné (le détail contient le schéma complet)
  useEffect(() => {
    if (!editingId) {
      setEditing(null)
      return
    }
    loadTemplate(editingId).then((t) => {
      setEditing(t)
      setFields(t?.fields ?? [])
    })
  }, [editingId, loadTemplate])

  const refreshAll = async (keepEditing = true) => {
    await reload()
    if (!keepEditing) {
      setEditingId(null)
      if (params.has('modele')) setParams({}, { replace: true })
    }
  }

  const addCategory = () =>
    act(async () => {
      if (!newCatName.trim()) return
      await api.post('/admin/categories', { name: newCatName.trim(), icon: 'bi-folder-fill', description: 'Nouvelle catégorie — description à compléter.' })
      setNewCatName('')
      await refreshAll()
    }, 'Catégorie créée.')

  const removeCategory = (slug: string) =>
    act(async () => {
      if (!window.confirm('Supprimer cette catégorie ?')) return
      await api.delete(`/admin/categories/${slug}`)
      await refreshAll()
    }, 'Catégorie supprimée.')

  const patchTemplate = (slug: string, body: Record<string, unknown>) =>
    act(async () => {
      await api.put(`/admin/templates/${slug}`, body)
      await refreshAll()
    })

  const removeTemplate = (slug: string) =>
    act(async () => {
      if (!window.confirm('Supprimer ce modèle ? (impossible s’il a déjà servi à créer des lettres)')) return
      await api.delete(`/admin/templates/${slug}`)
      if (editingId === slug) setEditingId(null)
      await refreshAll()
    }, 'Modèle supprimé.')

  // Création : le modèle naît en BROUILLON puis on ouvre directement l'éditeur visuel.
  const addTemplate = () =>
    act(async () => {
      if (!newTpl.name.trim() || !newTpl.category) throw new Error('Indiquez un nom et une catégorie.')
      const created = unwrap<ApiTemplate>(await api.post('/admin/templates', { name: newTpl.name.trim(), category: newTpl.category }))
      setNewTpl({ name: '', category: newTpl.category })
      await reload()
      navigate(`/admin/modeles/${created.id}/editeur?nouveau=1`)
    })

  const duplicateTemplate = (slug: string) =>
    act(async () => {
      await api.post(`/admin/templates/${slug}/duplicate`)
      await reload()
    }, 'Modèle dupliqué (en brouillon).')

  const setPublished = (slug: string, publish: boolean) =>
    act(async () => {
      await api.post(`/admin/templates/${slug}/${publish ? 'publish' : 'unpublish'}`)
      await reload()
    }, publish ? 'Modèle publié : il est visible dans le catalogue.' : 'Modèle retiré du catalogue (brouillon).')

  const toggleCategoryPremium = (slug: string, value: boolean) =>
    act(async () => {
      await api.put(`/admin/categories/${slug}`, { default_premium: value })
      await reloadPublic()
    }, value ? 'Les nouveaux modèles de cette catégorie seront Premium par défaut.' : 'Les nouveaux modèles de cette catégorie seront gratuits par défaut.')

  const fieldPayload = (f: TemplateField, position: number) => ({
    name: f.name,
    label: f.label,
    type: f.type,
    required: !!f.required,
    half_width: !!f.half,
    placeholder: f.placeholder ?? null,
    options: f.options ?? null,
    position,
  })

  const saveField = (index: number) =>
    act(async () => {
      if (!editing) return
      const f = fields[index]
      if (f.id) await api.put(`/admin/templates/${editing.id}/fields/${f.id}`, fieldPayload(f, index))
      else await api.post(`/admin/templates/${editing.id}/fields`, fieldPayload(f, index))
      await reload()
      const fresh = await loadTemplate(editing.id)
      setFields(fresh?.fields ?? [])
    }, 'Champ enregistré.')

  const removeField = (index: number) =>
    act(async () => {
      if (!editing) return
      const f = fields[index]
      if (f.id) await api.delete(`/admin/templates/${editing.id}/fields/${f.id}`)
      setFields((prev) => prev.filter((_, i) => i !== index))
      await reload()
    }, 'Champ supprimé.')

  const updateField = (i: number, patch: Partial<TemplateField>) => setFields((prev) => prev.map((f, idx) => (idx === i ? { ...f, ...patch } : f)))
  const addField = () => setFields((prev) => [...prev, { name: `champ_${prev.length + 1}`, label: 'Nouveau champ', type: 'text', required: false }])

  const input = 'rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100'

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Catégories & modèles</h1>
      <p className="mt-1 text-sm text-slate-500">Gérez le catalogue sans toucher au code React — chaque modèle possède son propre schéma de champs.</p>
      {msg && <p className={`mt-4 rounded-xl px-4 py-3 text-sm font-medium ${msg.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600'}`}>{msg.text}</p>}

      <div className="mt-5 flex gap-1 border-b border-slate-100">
        {(['modeles', 'categories'] as const).map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)} className={`border-b-2 px-3 py-2.5 text-sm font-semibold transition ${tab === t ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
            {t === 'modeles' ? 'Modèles' : 'Catégories'}
          </button>
        ))}
      </div>

      {loading && <p className="mt-4 text-sm text-slate-400">Chargement…</p>}

      {tab === 'categories' && (
        <div className="mt-6">
          <div className="flex flex-col gap-2 sm:flex-row">
            <input value={newCatName} onChange={(e) => setNewCatName(e.target.value)} placeholder="Nom de la nouvelle catégorie…" className={`flex-1 ${input}`} />
            <Button icon={<i className="bi bi-plus-lg" />} onClick={addCategory}>
              Ajouter
            </Button>
          </div>

          <div className="mt-4 space-y-2">
            {categories.map((c) => (
              <div key={c.id} className="flex items-center justify-between rounded-2xl border border-slate-100 bg-white px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${c.iconBox}`}>
                    <i className={`bi ${c.icon}`} aria-hidden />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{c.name}</p>
                    <p className="text-xs text-slate-400">{templates.filter((t) => t.categoryId === c.id).length} modèles</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <button type="button" onClick={() => toggleCategoryPremium(c.id, !c.defaultPremium)} title="Les nouveaux modèles de cette catégorie seront Premium (payants) par défaut" aria-pressed={!!c.defaultPremium}>
                    <Badge tone={c.defaultPremium ? 'violet' : 'slate'}>{c.defaultPremium ? 'Payante par défaut' : 'Gratuite par défaut'}</Badge>
                  </button>
                  <button type="button" onClick={() => removeCategory(c.id)} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-500" aria-label="Supprimer">
                    <i className="bi bi-trash3" aria-hidden />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'modeles' && (
        <>
          <div className="mt-6 flex flex-col gap-2 rounded-2xl border border-slate-100 bg-white p-4 lg:flex-row">
            <input value={newTpl.name} onChange={(e) => setNewTpl((n) => ({ ...n, name: e.target.value }))} placeholder="Nom du nouveau modèle…" className={`flex-1 ${input}`} />
            <select value={newTpl.category} onChange={(e) => setNewTpl((n) => ({ ...n, category: e.target.value }))} className={input}>
              <option value="">Catégorie…</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <Button icon={<i className="bi bi-brush" />} onClick={addTemplate}>
              Créer et ouvrir l’éditeur
            </Button>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
            <div className="overflow-x-auto rounded-2xl border border-slate-100 bg-white">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                    <th className="px-4 py-3 font-semibold">Modèle</th>
                    <th className="px-4 py-3 font-semibold">Catégorie</th>
                    <th className="px-4 py-3 font-semibold">Statut</th>
                    <th className="px-4 py-3 font-semibold">Premium</th>
                    <th className="px-4 py-3 font-semibold">Populaire</th>
                    <th className="px-4 py-3 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {templates.map((t) => (
                    <tr key={t.id} className={`border-b border-slate-50 last:border-0 ${editingId === t.id ? 'bg-indigo-50/40' : ''}`}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {hasCanvas(t.design) ? (
                            <div className="w-9 shrink-0 overflow-hidden rounded border border-slate-200">
                              <DesignCanvas design={t.design} showBody={false} />
                            </div>
                          ) : (
                            <div className="flex h-[51px] w-9 shrink-0 items-center justify-center rounded border border-dashed border-slate-200 text-slate-300" title="Pas encore de design">
                              <i className="bi bi-file-earmark" aria-hidden />
                            </div>
                          )}
                          <button type="button" onClick={() => setEditingId(t.id)} className="font-medium text-slate-800 hover:text-indigo-700">
                            {t.name}
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-500">{categories.find((c) => c.id === t.categoryId)?.name ?? '—'}</td>
                      <td className="px-4 py-3">
                        <button type="button" onClick={() => setPublished(t.id, t.status !== 'published')} title={t.status === 'published' ? 'Cliquer pour dépublier' : 'Cliquer pour publier'}>
                          <Badge tone={t.status === 'published' ? 'emerald' : 'amber'}>{t.status === 'published' ? 'Publié' : 'Brouillon'}</Badge>
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <button type="button" onClick={() => patchTemplate(t.id, { is_premium: !t.isPremium })}>
                          <Badge tone={t.isPremium ? 'violet' : 'slate'}>{t.isPremium ? 'Premium' : 'Gratuit'}</Badge>
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <button type="button" onClick={() => patchTemplate(t.id, { is_popular: !t.popular })}>
                          <Badge tone={t.popular ? 'amber' : 'slate'}>{t.popular ? 'Oui' : 'Non'}</Badge>
                        </button>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <Link to={`/admin/modeles/${t.id}/editeur`} className="mr-1 inline-flex h-8 items-center gap-1.5 rounded-lg bg-indigo-50 px-2.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100">
                          <i className="bi bi-brush" aria-hidden /> Design
                        </Link>
                        <button type="button" onClick={() => duplicateTemplate(t.id)} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Dupliquer" title="Dupliquer">
                          <i className="bi bi-copy" aria-hidden />
                        </button>
                        <button type="button" onClick={() => removeTemplate(t.id)} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-500" aria-label="Supprimer">
                          <i className="bi bi-trash3" aria-hidden />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {templates.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-400">
                        Aucun modèle pour l’instant. Créez-en un ci-dessus : l’éditeur visuel s’ouvre aussitôt.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Éditeur du schéma de champs */}
            <div className="h-fit rounded-2xl border border-slate-100 bg-white p-5">
              {!editing ? (
                <p className="text-sm text-slate-400">Sélectionnez un modèle pour éditer son schéma de champs dynamiques.</p>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900">{editing.name}</h3>
                    <button type="button" onClick={() => setEditingId(null)} className="text-slate-400 hover:text-slate-700" aria-label="Fermer">
                      <i className="bi bi-x-lg" aria-hidden />
                    </button>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    Champs du formulaire (table <code>template_fields</code>). Nom technique : minuscules, chiffres et _ uniquement.
                  </p>

                  <div className="mt-4 space-y-3">
                    {fields.map((f, i) => (
                      <div key={f.id ?? `new-${i}`} className="rounded-xl border border-slate-100 p-3">
                        <div className="grid grid-cols-2 gap-2">
                          <input value={f.name} onChange={(e) => updateField(i, { name: e.target.value })} placeholder="nom_technique" className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-indigo-400 focus:outline-none" />
                          <input value={f.label} onChange={(e) => updateField(i, { label: e.target.value })} placeholder="Libellé affiché" className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-indigo-400 focus:outline-none" />
                        </div>
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                          <select value={f.type} onChange={(e) => updateField(i, { type: e.target.value as FieldType })} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:outline-none">
                            {FIELD_TYPES.map((ft) => (
                              <option key={ft} value={ft}>
                                {ft}
                              </option>
                            ))}
                          </select>
                          <label className="flex items-center gap-1.5 text-xs text-slate-500">
                            <input type="checkbox" checked={!!f.required} onChange={(e) => updateField(i, { required: e.target.checked })} className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600" />
                            Requis
                          </label>
                          <div className="flex gap-1">
                            <button type="button" onClick={() => saveField(i)} className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-100">
                              Enregistrer
                            </button>
                            <button type="button" onClick={() => removeField(i)} className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-500" aria-label="Supprimer le champ">
                              <i className="bi bi-trash3 text-xs" aria-hidden />
                            </button>
                          </div>
                        </div>
                        {f.type === 'select' && (
                          <input
                            value={(f.options ?? []).join(', ')}
                            onChange={(e) => updateField(i, { options: e.target.value.split(',').map((o) => o.trim()).filter(Boolean) })}
                            placeholder="Options séparées par des virgules"
                            className="mt-2 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-indigo-400 focus:outline-none"
                          />
                        )}
                      </div>
                    ))}
                  </div>

                  <button type="button" onClick={addField} className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-200 py-2.5 text-xs font-semibold text-slate-500 hover:border-indigo-300 hover:text-indigo-700">
                    <i className="bi bi-plus-lg" aria-hidden /> Ajouter un champ
                  </button>
                </>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
