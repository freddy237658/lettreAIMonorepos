/**
 * AdminTemplateEditor — éditeur visuel de modèles de lettre (façon Canva).
 *
 * Principe : un modèle = une feuille A4 + des éléments libres (formes, lignes, textes, images)
 * + une « zone de texte » où s'écoulera la lettre de l'utilisateur. Le design est un simple JSON
 * (types/design.ts) enregistré par l'API, nettoyé côté serveur, et dessiné par le PDF à l'identique.
 *
 * Fonctionnement des interactions (sans bibliothèque externe) :
 *  - le dessin (DesignCanvas) est en lecture seule ;
 *  - au-dessus, une couche « overlay » place une boîte transparente par élément ; c'est elle qui
 *    reçoit les clics, le glisser-déposer et les poignées de redimensionnement ;
 *  - pendant un glissement on modifie le design « en direct » SANS historique ; à la fin du geste
 *    on enregistre l'état de départ dans l'historique (un seul Ctrl+Z annule tout le geste).
 */
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { api, errorMessage, unwrap, ApiError } from '@/services/api'
import { mapTemplate, type ApiTemplate } from '@/context/CatalogContext'
import { Badge } from '@/components/ui/Primitives'
import { Button } from '@/components/ui/Button'
import { DesignCanvas } from '@/components/design/DesignCanvas'
import { PropertiesPanel } from '@/components/design/PropertiesPanel'
import { PresetsModal } from '@/components/design/PresetsModal'
import { ToolDrawer } from '@/components/design/ToolDrawer'
import { GLYPHS } from '@/components/design/Glyph'
import { PAGE_H, PAGE_W, clone, elementLabel, emptyDesign, newElement, uid, type DesignDoc, type DesignElement, type ElementType } from '@/types/design'
import type { DesignPreset } from '@/data/designPresets'

type Handle = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'
const HANDLES: { h: Handle; style: React.CSSProperties; cursor: string }[] = [
  { h: 'nw', style: { left: -5, top: -5 }, cursor: 'nwse-resize' },
  { h: 'n', style: { left: '50%', top: -5, marginLeft: -5 }, cursor: 'ns-resize' },
  { h: 'ne', style: { right: -5, top: -5 }, cursor: 'nesw-resize' },
  { h: 'e', style: { right: -5, top: '50%', marginTop: -5 }, cursor: 'ew-resize' },
  { h: 'se', style: { right: -5, bottom: -5 }, cursor: 'nwse-resize' },
  { h: 's', style: { left: '50%', bottom: -5, marginLeft: -5 }, cursor: 'ns-resize' },
  { h: 'sw', style: { left: -5, bottom: -5 }, cursor: 'nesw-resize' },
  { h: 'w', style: { left: -5, top: '50%', marginTop: -5 }, cursor: 'ew-resize' },
]

interface DragState {
  id: string
  mode: 'move' | Handle
  startX: number
  startY: number
  orig: DesignElement
  /** Éléments déplacés ensemble (sélection multiple) : leur état au début du geste. */
  group: DesignElement[]
  snapshot: DesignDoc
  moved: boolean
}

const SNAP = 1.5 // mm : distance d'aimantation vers les repères
const MAX_HISTORY = 100
const round = (n: number) => Math.round(n * 10) / 10

/** Fusionne un design venant de l'API (éventuellement ancien/incomplet) avec les valeurs par défaut. */
function normalizeDesign(d: DesignDoc | null | undefined): DesignDoc {
  const base = emptyDesign()
  if (!d) return base
  return { ...base, ...d, page: { ...base.page, ...(d.page ?? {}), margin: { ...base.page.margin, ...(d.page?.margin ?? {}) } }, elements: Array.isArray(d.elements) ? d.elements : [] }
}

export default function AdminTemplateEditor() {
  const { slug = '' } = useParams()
  const navigate = useNavigate()
  const [search] = useSearchParams()

  // ---------- état du modèle ----------
  const [meta, setMeta] = useState<{ name: string; categoryName: string; categoryId: string; isPremium: boolean; status: 'draft' | 'published'; fieldsCount: number } | null>(null)
  const [doc, setDoc] = useState<DesignDoc>(emptyDesign())
  const [savedJson, setSavedJson] = useState('')
  const [loadError, setLoadError] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ ok: boolean; text: string; list?: string[] } | null>(null)

  // ---------- état de l'éditeur ----------
  // Sélection multiple : Maj + clic ajoute/retire un élément. `selectedId` = dernier élément choisi.
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const selectedId = selectedIds.length ? selectedIds[selectedIds.length - 1] : null
  const setSelectedId = (id: string | null) => setSelectedIds(id ? [id] : [])
  const [showGrid, setShowGrid] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [showBody, setShowBody] = useState(true)
  const [previewMode, setPreviewMode] = useState(false)
  const [presetsOpen, setPresetsOpen] = useState(false)
  const [guides, setGuides] = useState<{ x?: number; y?: number }>({})

  // ---------- historique (annuler / rétablir) ----------
  const docRef = useRef(doc)
  docRef.current = doc
  const past = useRef<DesignDoc[]>([])
  const future = useRef<DesignDoc[]>([])
  const [, force] = useState(0)
  const lastKey = useRef<{ key: string; at: number } | null>(null)

  const pushPast = useCallback((snapshot: DesignDoc) => {
    past.current.push(snapshot)
    if (past.current.length > MAX_HISTORY) past.current.shift()
    future.current = []
    force((n) => n + 1)
  }, [])

  /** Modification « normale » : enregistre l'état précédent. `key` regroupe les frappes successives d'un même champ. */
  const commit = useCallback(
    (next: DesignDoc, key?: string) => {
      const now = Date.now()
      const coalesce = key && lastKey.current && lastKey.current.key === key && now - lastKey.current.at < 900
      if (!coalesce) pushPast(docRef.current)
      lastKey.current = key ? { key, at: now } : null
      setDoc(next)
    },
    [pushPast],
  )

  const undo = useCallback(() => {
    const prev = past.current.pop()
    if (!prev) return
    future.current.push(docRef.current)
    lastKey.current = null
    setDoc(prev)
    force((n) => n + 1)
  }, [])

  const redo = useCallback(() => {
    const next = future.current.pop()
    if (!next) return
    past.current.push(docRef.current)
    lastKey.current = null
    setDoc(next)
    force((n) => n + 1)
  }, [])

  // ---------- chargement ----------
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      setLoading(true)
      try {
        const raw = unwrap<ApiTemplate>(await api.get(`/admin/templates/${slug}`))
        if (cancelled) return
        const t = mapTemplate(raw)
        const d = normalizeDesign(raw.design)
        setMeta({ name: t.name, categoryName: '', categoryId: t.categoryId, isPremium: t.isPremium, status: raw.status === 'published' ? 'published' : 'draft', fieldsCount: t.fields.length })
        setDoc(d)
        setSavedJson(JSON.stringify(d))
        past.current = []
        future.current = []
        // Nouveau modèle (ou design vide) : on propose directement les modèles de départ.
        if (search.get('nouveau') === '1' || d.elements.length === 0) setPresetsOpen(true)
      } catch (e) {
        if (!cancelled) setLoadError(errorMessage(e))
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug])

  const dirty = useMemo(() => !loading && JSON.stringify(doc) !== savedJson, [doc, savedJson, loading])

  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  // ---------- actions sur les éléments ----------
  const selected = selectedIds.length === 1 ? (doc.elements.find((e) => e.id === selectedId) ?? null) : null

  const updateElement = useCallback(
    (id: string, patch: Partial<DesignElement>, key?: string) => {
      commit({ ...docRef.current, elements: docRef.current.elements.map((e) => (e.id === id ? { ...e, ...patch } : e)) }, key ? `${id}:${key}` : undefined)
    },
    [commit],
  )

  const addElement = useCallback(
    (type: ElementType, patch: Partial<DesignElement> = {}) => {
      const el = newElement(type, patch)
      // On place le nouvel élément au centre de la feuille (en le décalant s'il y en a déjà plusieurs),
      // sauf si l'outil impose une position (bandeaux pleine largeur).
      const n = docRef.current.elements.length % 6
      if (patch.x === undefined) el.x = round((PAGE_W - el.w) / 2 + n * 4)
      if (patch.y === undefined) el.y = round(70 + n * 6)
      commit({ ...docRef.current, elements: [...docRef.current.elements, el] })
      setSelectedId(el.id)
      return el
    },
    [commit],
  )

  const removeSelected = useCallback(() => {
    if (!selectedIds.length) return
    commit({ ...docRef.current, elements: docRef.current.elements.filter((e) => !selectedIds.includes(e.id)) })
    setSelectedIds([])
  }, [commit, selectedIds])

  const duplicateSelected = useCallback(() => {
    const originals = docRef.current.elements.filter((e) => selectedIds.includes(e.id))
    if (!originals.length) return
    const copies = originals.map((el) => ({ ...clone(el), id: uid(), x: round(el.x + 5), y: round(el.y + 5), locked: false }))
    commit({ ...docRef.current, elements: [...docRef.current.elements, ...copies] })
    setSelectedIds(copies.map((c) => c.id))
  }, [commit, selectedIds])

  /** Modifie plusieurs éléments d'un coup (une seule entrée d'historique). */
  const updateMany = useCallback(
    (ids: string[], fn: (e: DesignElement) => Partial<DesignElement>, key?: string) => {
      commit({ ...docRef.current, elements: docRef.current.elements.map((e) => (ids.includes(e.id) ? { ...e, ...fn(e) } : e)) }, key)
    },
    [commit],
  )

  /** Aligne la sélection : sur la feuille s'il n'y a qu'un élément, sinon sur le cadre qui englobe la sélection. */
  const align = useCallback(
    (how: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom') => {
      const els = docRef.current.elements.filter((e) => selectedIds.includes(e.id) && !e.locked)
      if (!els.length) return
      const box = els.length === 1
        ? { x0: 0, y0: 0, x1: PAGE_W, y1: PAGE_H }
        : { x0: Math.min(...els.map((e) => e.x)), y0: Math.min(...els.map((e) => e.y)), x1: Math.max(...els.map((e) => e.x + e.w)), y1: Math.max(...els.map((e) => e.y + e.h)) }
      updateMany(els.map((e) => e.id), (e) => {
        if (how === 'left') return { x: round(box.x0) }
        if (how === 'center') return { x: round((box.x0 + box.x1) / 2 - e.w / 2) }
        if (how === 'right') return { x: round(box.x1 - e.w) }
        if (how === 'top') return { y: round(box.y0) }
        if (how === 'middle') return { y: round((box.y0 + box.y1) / 2 - e.h / 2) }
        return { y: round(box.y1 - e.h) }
      })
    },
    [selectedIds, updateMany],
  )

  /** Change l'ordre d'empilement (le dernier élément du tableau est dessiné au-dessus). */
  const moveLayer = useCallback(
    (id: string, dir: -1 | 1) => {
      const list = [...docRef.current.elements]
      const i = list.findIndex((e) => e.id === id)
      const j = i + dir
      if (i < 0 || j < 0 || j >= list.length) return
      ;[list[i], list[j]] = [list[j], list[i]]
      commit({ ...docRef.current, elements: list })
    },
    [commit],
  )

  // ---------- images ----------
  const fileRef = useRef<HTMLInputElement>(null)
  const replaceTarget = useRef<string | null>(null)

  async function onFile(file: File | undefined) {
    if (!file) return
    setNotice(null)
    try {
      const form = new FormData()
      form.append('image', file)
      const res = unwrap<{ src: string; url: string }>(await api.post('/admin/design-assets', form))
      // Dimensions réelles pour conserver les proportions de l'image.
      const ratio = await new Promise<number>((resolve) => {
        const img = new Image()
        img.onload = () => resolve(img.naturalHeight / Math.max(img.naturalWidth, 1))
        img.onerror = () => resolve(1)
        img.src = res.url
      })
      if (replaceTarget.current) {
        updateElement(replaceTarget.current, { src: res.src, url: res.url })
      } else {
        const w = 40
        addElement('image', { src: res.src, url: res.url, w, h: round(Math.min(w * ratio, 120)) })
      }
    } catch (e) {
      setNotice({ ok: false, text: errorMessage(e) })
    } finally {
      replaceTarget.current = null
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const pickImage = (replaceId?: string) => {
    replaceTarget.current = replaceId ?? null
    fileRef.current?.click()
  }

  // ---------- glisser / redimensionner ----------
  const surfaceRef = useRef<HTMLDivElement>(null)
  const drag = useRef<DragState | null>(null)

  function startDrag(e: RPointerEvent, el: DesignElement, mode: DragState['mode']) {
    if (previewMode) return
    e.stopPropagation()
    e.preventDefault()
    // Maj + clic : ajoute/retire de la sélection, sans déplacer.
    if (e.shiftKey && mode === 'move') {
      setSelectedIds((ids) => (ids.includes(el.id) ? ids.filter((i) => i !== el.id) : [...ids, el.id]))
      return
    }
    // Clic sur un élément déjà dans une sélection multiple : on garde la sélection pour déplacer le groupe.
    const keep = mode === 'move' && selectedIds.length > 1 && selectedIds.includes(el.id)
    if (!keep) setSelectedId(el.id)
    if (el.locked) return // verrouillé : sélectionnable, mais ni déplaçable ni redimensionnable
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    const ids = keep ? selectedIds : [el.id]
    const group = docRef.current.elements.filter((x) => ids.includes(x.id) && !x.locked).map((x) => ({ ...x }))
    drag.current = { id: el.id, mode, startX: e.clientX, startY: e.clientY, orig: { ...el }, group, snapshot: docRef.current, moved: false }
  }

  function onPointerMove(e: RPointerEvent) {
    const d = drag.current
    const surface = surfaceRef.current
    if (!d || !surface) return
    const k = PAGE_W / surface.getBoundingClientRect().width // mm par pixel écran
    const dx = (e.clientX - d.startX) * k
    const dy = (e.clientY - d.startY) * k
    if (!d.moved && Math.abs(dx) + Math.abs(dy) < 0.4) return
    d.moved = true

    const o = d.orig
    let { x, y, w, h } = o
    const m = docRef.current.page.margin
    const xs = [0, PAGE_W / 2, PAGE_W, m.left, PAGE_W - m.right]
    const ys = [0, PAGE_H / 2, PAGE_H, m.top, PAGE_H - m.bottom]
    const g: { x?: number; y?: number } = {}

    // Aimante une valeur sur le repère le plus proche (si assez près), et mémorise le repère pour l'afficher.
    const snap = (vals: number[], targets: number[], axis: 'x' | 'y'): number => {
      for (const v of vals) for (const t of targets) if (Math.abs(v - t) < SNAP) { g[axis] = t; return t - v }
      return 0
    }

    if (d.mode === 'move') {
      x = o.x + dx
      y = o.y + dy
      x += snap([x, x + w / 2, x + w], xs, 'x')
      y += snap([y, y + h / 2, y + h], ys, 'y')
    } else {
      const hd = d.mode
      if (hd.includes('e')) w = o.w + dx
      if (hd.includes('s')) h = o.h + dy
      if (hd.includes('w')) { x = o.x + dx; w = o.w - dx }
      if (hd.includes('n')) { y = o.y + dy; h = o.h - dy }
      // Une ligne garde son épaisseur sauf si on tire explicitement vers le haut/bas.
      const MIN = o.type === 'line' ? 0.2 : 2
      if (w < MIN) { if (hd.includes('w')) x -= MIN - w; w = MIN }
      if (h < MIN) { if (hd.includes('n')) y -= MIN - h; h = MIN }
      if (e.shiftKey && o.type !== 'line') {
        // Maj = proportions conservées (on suit la plus grande variation)
        const ratio = o.w / o.h
        if (Math.abs(w - o.w) >= Math.abs(h - o.h) * ratio) h = w / ratio
        else w = h * ratio
      }
    }

    setGuides(g)
    if (d.mode === 'move' && d.group.length > 1) {
      // Groupe : tous les éléments suivent le même décalage que l'élément saisi.
      const ox = x - o.x
      const oy = y - o.y
      const origin = new Map(d.group.map((el) => [el.id, el]))
      setDoc({ ...docRef.current, elements: docRef.current.elements.map((el) => { const g0 = origin.get(el.id); return g0 ? { ...el, x: round(g0.x + ox), y: round(g0.y + oy) } : el }) })
      return
    }
    setDoc({ ...docRef.current, elements: docRef.current.elements.map((el) => (el.id === d.id ? { ...el, x: round(x), y: round(y), w: round(w), h: round(h) } : el)) })
  }

  function endDrag() {
    const d = drag.current
    drag.current = null
    setGuides({})
    if (d?.moved) {
      pushPast(d.snapshot)
      lastKey.current = null
    }
  }

  // ---------- clavier ----------
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      const mod = e.ctrlKey || e.metaKey
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        e.shiftKey ? redo() : undo()
      } else if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault()
        redo()
      } else if (mod && e.key.toLowerCase() === 'd') {
        e.preventDefault()
        duplicateSelected()
      } else if (mod && e.key.toLowerCase() === 'a') {
        e.preventDefault()
        setSelectedIds(docRef.current.elements.map((x) => x.id))
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedIds.length) {
          e.preventDefault()
          removeSelected()
        }
      } else if (e.key === 'Escape') {
        setSelectedIds([])
      } else if (selectedIds.length && e.key.startsWith('Arrow')) {
        e.preventDefault()
        const step = e.shiftKey ? 5 : 1
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0
        updateMany(selectedIds.filter((id) => !docRef.current.elements.find((x) => x.id === id)?.locked), (el) => ({ x: round(el.x + dx), y: round(el.y + dy) }), 'nudge')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [undo, redo, duplicateSelected, removeSelected, updateMany, selectedIds])

  // ---------- serveur ----------
  async function save(silent = false): Promise<boolean> {
    setBusy(true)
    if (!silent) setNotice(null)
    try {
      const res = unwrap<ApiTemplate>(await api.put(`/admin/templates/${slug}/design`, { design: doc }))
      // Le serveur renvoie la version NETTOYÉE (+ les URLs d'images) : c'est exactement ce qui sera dans le PDF.
      const saved = normalizeDesign(res.design)
      setDoc(saved)
      setSavedJson(JSON.stringify(saved))
      if (!silent) setNotice({ ok: true, text: 'Design enregistré.' })
      return true
    } catch (e) {
      setNotice({ ok: false, text: errorMessage(e) })
      return false
    } finally {
      setBusy(false)
    }
  }

  /** Enregistre un réglage du modèle. Mise à jour « optimiste » : l'écran change tout de suite, et revient en arrière si le serveur refuse. */
  async function patchMeta(body: Record<string, unknown>, optimistic?: () => void, rollback?: () => void) {
    optimistic?.()
    try {
      await api.put(`/admin/templates/${slug}`, body)
    } catch (e) {
      rollback?.()
      setNotice({ ok: false, text: errorMessage(e) })
    }
  }

  async function publish() {
    if (dirty && !(await save(true))) return
    setBusy(true)
    setNotice(null)
    try {
      await api.post(`/admin/templates/${slug}/publish`)
      setMeta((m) => (m ? { ...m, status: 'published' } : m))
      setNotice({ ok: true, text: 'Modèle publié : les utilisateurs peuvent maintenant le choisir dans le catalogue.' })
    } catch (e) {
      if (e instanceof ApiError && e.status === 422) {
        const list = (e.errors?.publish as string[] | undefined) ?? []
        setNotice({ ok: false, text: e.message, list })
        setMeta((m) => (m ? { ...m, fieldsCount: list.some((l) => l.includes('champ')) ? 0 : m.fieldsCount } : m))
      } else setNotice({ ok: false, text: errorMessage(e) })
    } finally {
      setBusy(false)
    }
  }

  async function unpublish() {
    setBusy(true)
    try {
      await api.post(`/admin/templates/${slug}/unpublish`)
      setMeta((m) => (m ? { ...m, status: 'draft' } : m))
      setNotice({ ok: true, text: 'Modèle retiré du catalogue (repassé en brouillon).' })
    } catch (e) {
      setNotice({ ok: false, text: errorMessage(e) })
    } finally {
      setBusy(false)
    }
  }

  function applyPreset(p: DesignPreset) {
    // clone() : on ne modifie jamais l'objet partagé du preset ; uid() : chaque élément reçoit un id neuf.
    const d = clone(p.design)
    d.elements = d.elements.map((e) => ({ ...e, id: uid() }))
    commit(d)
    setSelectedId(null)
    setPresetsOpen(false)
  }

  // ---------- rendu ----------
  if (loading) return <p className="py-20 text-center text-sm text-slate-400">Chargement de l’éditeur…</p>
  if (loadError || !meta) {
    return (
      <div className="mx-auto max-w-md py-20 text-center">
        <p className="text-sm text-rose-600">{loadError || 'Modèle introuvable.'}</p>
        <Link to="/admin/catalogue" className="mt-4 inline-block text-sm font-semibold text-indigo-600">
          ← Retour au catalogue
        </Link>
      </div>
    )
  }

  const canvasWidth = Math.round(540 * zoom)
  const published = meta.status === 'published'
  const ordered = [...doc.elements].reverse() // calque du dessus en premier dans la liste

  return (
    <div className="-mx-4 -my-6 flex flex-col sm:-mx-6" style={{ minHeight: 'calc(100vh - 4rem)' }}>
      {/* ---- Barre du haut ---- */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white px-4 py-2.5">
        <Link to="/admin/catalogue" className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100" aria-label="Retour au catalogue">
          <i className="bi bi-arrow-left" aria-hidden />
        </Link>
        <input
          value={meta.name}
          onChange={(e) => setMeta({ ...meta, name: e.target.value })}
          onBlur={() => meta.name.trim() && patchMeta({ name: meta.name.trim() })}
          className="min-w-0 flex-1 rounded-lg border border-transparent px-2 py-1.5 text-base font-bold text-slate-900 hover:border-slate-200 focus:border-indigo-400 focus:outline-none sm:max-w-xs"
          aria-label="Nom du modèle"
        />
        <Badge tone={published ? 'emerald' : 'amber'}>{published ? 'Publié' : 'Brouillon'}</Badge>
        {dirty && <span className="text-xs font-medium text-amber-600">Modifications non enregistrées</span>}

        <label className="ml-auto flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-600">
          <input type="checkbox" checked={meta.isPremium} onChange={(e) => patchMeta({ is_premium: e.target.checked }, () => setMeta({ ...meta, isPremium: e.target.checked }), () => setMeta({ ...meta, isPremium: !e.target.checked }))} className="h-4 w-4 rounded border-slate-300 text-violet-600" />
          Premium (payant)
        </label>

        <div className="flex items-center gap-1">
          <button type="button" onClick={undo} disabled={!past.current.length} className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-30" title="Annuler (Ctrl+Z)" aria-label="Annuler">
            <i className="bi bi-arrow-counterclockwise" aria-hidden />
          </button>
          <button type="button" onClick={redo} disabled={!future.current.length} className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-30" title="Rétablir (Ctrl+Y)" aria-label="Rétablir">
            <i className="bi bi-arrow-clockwise" aria-hidden />
          </button>
        </div>

        <Button variant="outline" size="sm" icon={<i className="bi bi-save" />} onClick={() => save()} disabled={busy || !dirty}>
          Enregistrer
        </Button>
        {published ? (
          <Button variant="secondary" size="sm" icon={<i className="bi bi-eye-slash" />} onClick={unpublish} disabled={busy}>
            Dépublier
          </Button>
        ) : (
          <Button size="sm" icon={<i className="bi bi-rocket-takeoff" />} onClick={publish} disabled={busy}>
            Publier
          </Button>
        )}
        {published && dirty && (
          <span className="basis-full text-right text-[11px] text-amber-600">Ce modèle est publié : enregistrer met à jour le catalogue immédiatement.</span>
        )}
      </div>

      {notice && (
        <div className={`mx-4 mt-3 rounded-xl px-4 py-3 text-sm ${notice.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`} role="status">
          <p className="font-medium">{notice.text}</p>
          {notice.list && notice.list.length > 0 && (
            <ul className="mt-1 list-disc pl-5 text-xs">
              {notice.list.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          )}
          {notice.list?.some((l) => l.includes('champ')) && (
            <Link to={`/admin/catalogue?modele=${slug}`} className="mt-2 inline-block text-xs font-bold underline">
              Ajouter les champs du formulaire →
            </Link>
          )}
        </div>
      )}

      <div className="grid flex-1 gap-0 lg:grid-cols-[292px_1fr_320px]">
        {/* ---- Bibliothèque d'outils ---- */}
        <div className="border-b border-slate-200 bg-white lg:border-b-0 lg:border-r">
          <ToolDrawer onAdd={addElement} onPickImage={() => pickImage()} onOpenPresets={() => setPresetsOpen(true)} />
          <input ref={fileRef} type="file" accept="image/png,image/jpeg" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
        </div>

        {/* ---- Feuille ---- */}
        <div className="min-w-0 overflow-auto bg-[#e9eaf0] p-6" onPointerDown={() => setSelectedId(null)}>
          <div className="mb-3 flex flex-wrap items-center justify-center gap-3 text-xs text-slate-500">
            <label className="flex items-center gap-1.5">
              Zoom
              <select value={zoom} onChange={(e) => setZoom(parseFloat(e.target.value))} className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs">
                {[0.6, 0.8, 1, 1.25, 1.5].map((z) => (
                  <option key={z} value={z}>
                    {Math.round(z * 100)} %
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={showBody} onChange={(e) => setShowBody(e.target.checked)} className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600" />
              Texte d’exemple
            </label>
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={showGrid} onChange={(e) => setShowGrid(e.target.checked)} className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600" />
              Grille
            </label>
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={previewMode} onChange={(e) => { setPreviewMode(e.target.checked); setSelectedId(null) }} className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600" />
              Aperçu (sans cadres)
            </label>
          </div>

          {selectedIds.length > 0 && !previewMode && (
            <div className="mx-auto mb-3 flex w-fit flex-wrap items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-2 py-1.5 shadow-sm" onPointerDown={(e) => e.stopPropagation()} role="toolbar" aria-label="Alignement">
              <span className="px-1.5 text-[11px] font-semibold text-slate-500">{selectedIds.length > 1 ? `${selectedIds.length} éléments` : 'Aligner sur la feuille'}</span>
              {([['left', 'bi-align-start', 'À gauche'], ['center', 'bi-align-center', 'Centrer horizontalement'], ['right', 'bi-align-end', 'À droite'], ['top', 'bi-align-top', 'En haut'], ['middle', 'bi-align-middle', 'Centrer verticalement'], ['bottom', 'bi-align-bottom', 'En bas']] as const).map(([how, icon, title]) => (
                <button key={how} type="button" title={title} aria-label={title} onClick={() => align(how)} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-indigo-50 hover:text-indigo-700">
                  <i className={`bi ${icon}`} aria-hidden />
                </button>
              ))}
              <span className="mx-1 h-5 w-px bg-slate-200" />
              <button type="button" title="Mettre devant" aria-label="Mettre devant" onClick={() => selectedIds.forEach((id) => moveLayer(id, 1))} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-indigo-50 hover:text-indigo-700">
                <i className="bi bi-layer-forward" aria-hidden />
              </button>
              <button type="button" title="Mettre derrière" aria-label="Mettre derrière" onClick={() => selectedIds.forEach((id) => moveLayer(id, -1))} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-indigo-50 hover:text-indigo-700">
                <i className="bi bi-layer-backward" aria-hidden />
              </button>
              <button type="button" title="Dupliquer (Ctrl+D)" aria-label="Dupliquer" onClick={duplicateSelected} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-indigo-50 hover:text-indigo-700">
                <i className="bi bi-copy" aria-hidden />
              </button>
              <button type="button" title="Supprimer" aria-label="Supprimer" onClick={removeSelected} className="flex h-8 w-8 items-center justify-center rounded-lg text-rose-500 hover:bg-rose-50">
                <i className="bi bi-trash3" aria-hidden />
              </button>
            </div>
          )}

          <div className="mx-auto" style={{ width: canvasWidth }} onPointerDown={(e) => e.stopPropagation()}>
            <div ref={surfaceRef} className="relative paper-shadow" onPointerMove={onPointerMove} onPointerUp={endDrag} onPointerCancel={endDrag} onPointerDown={() => setSelectedId(null)}>
              <DesignCanvas design={doc} showBody={showBody} />

              {!previewMode && (
                <div className="pointer-events-none absolute inset-0">
                  {/* cadre en pointillés = zone de texte de la lettre */}
                  <div
                    className="absolute border border-dashed border-indigo-300/80"
                    style={{ left: `${(doc.page.margin.left / PAGE_W) * 100}%`, top: `${(doc.page.margin.top / PAGE_H) * 100}%`, right: `${(doc.page.margin.right / PAGE_W) * 100}%`, bottom: `${(doc.page.margin.bottom / PAGE_H) * 100}%` }}
                  />
                  {showGrid && <div className="absolute inset-0" style={{ backgroundImage: 'linear-gradient(to right, rgba(99,102,241,.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(99,102,241,.14) 1px, transparent 1px)', backgroundSize: `${(10 / PAGE_W) * 100}% ${(10 / PAGE_H) * 100}%` }} />}
                  {guides.x !== undefined && <div className="absolute inset-y-0 w-px bg-fuchsia-500" style={{ left: `${(guides.x / PAGE_W) * 100}%` }} />}
                  {guides.y !== undefined && <div className="absolute inset-x-0 h-px bg-fuchsia-500" style={{ top: `${(guides.y / PAGE_H) * 100}%` }} />}

                  {doc.elements.filter((el) => !el.hidden).map((el) => {
                    const sel = selectedIds.includes(el.id)
                    const single = selectedIds.length === 1
                    return (
                      <div
                        key={el.id}
                        className={`pointer-events-auto absolute touch-none ${sel ? 'outline outline-2 outline-indigo-500' : 'hover:outline hover:outline-1 hover:outline-indigo-300'}`}
                        style={{ left: `${(el.x / PAGE_W) * 100}%`, top: `${(el.y / PAGE_H) * 100}%`, width: `${(el.w / PAGE_W) * 100}%`, height: `${(el.h / PAGE_H) * 100}%`, cursor: el.locked ? 'not-allowed' : 'move', minWidth: 4, minHeight: 4 }}
                        onPointerDown={(e) => startDrag(e, el, 'move')}
                        title={el.name || elementLabel(el.type)}
                      >
                        {sel && single && !el.locked &&
                          HANDLES.map(({ h, style, cursor }) => (
                            <span key={h} className="absolute h-2.5 w-2.5 rounded-sm border border-indigo-500 bg-white" style={{ ...style, cursor }} onPointerDown={(e) => startDrag(e, el, h)} />
                          ))}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
            <p className="mt-2 text-center text-[11px] text-slate-400">Feuille A4 · {PAGE_W} × {PAGE_H} mm · cadre pointillé = zone où s’écoule le texte de la lettre</p>
          </div>
        </div>

        {/* ---- Propriétés + calques ---- */}
        <aside className="overflow-y-auto border-t border-slate-200 bg-white lg:max-h-[calc(100vh-8rem)] lg:border-l lg:border-t-0">
          <PropertiesPanel
            doc={doc}
            selected={selected}
            onPage={(fn, key) => commit(fn(docRef.current), key ? `page:${key}` : undefined)}
            onElement={(patch, key) => selected && updateElement(selected.id, patch, key)}
            onReplaceImage={() => selected && pickImage(selected.id)}
          />

          {selectedIds.length > 1 && (
            <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
              <p className="font-semibold text-slate-700">{selectedIds.length} éléments sélectionnés</p>
              <p className="mt-1">Glissez-les ensemble, alignez-les avec la barre au-dessus de la feuille, ou cliquez un seul élément pour modifier ses réglages.</p>
            </div>
          )}

          {selected && (
            <div className="flex gap-2 border-t border-slate-100 px-4 py-3">
              <button type="button" onClick={duplicateSelected} className="flex-1 rounded-lg border border-slate-200 py-2 text-xs font-semibold text-slate-600 hover:border-indigo-300 hover:text-indigo-700">
                <i className="bi bi-copy mr-1" aria-hidden /> Dupliquer
              </button>
              <button type="button" onClick={removeSelected} className="flex-1 rounded-lg bg-rose-50 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-100">
                <i className="bi bi-trash3 mr-1" aria-hidden /> Supprimer
              </button>
            </div>
          )}

          <div className="border-t border-slate-100 px-4 py-3.5">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">Calques ({doc.elements.length})</p>
            {ordered.length === 0 && <p className="text-xs text-slate-400">Aucun élément. Ajoutez-en depuis la barre d’outils ou choisissez un modèle de départ.</p>}
            <ul className="space-y-1">
              {ordered.map((el) => (
                <li key={el.id} className={`flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs ${selectedIds.includes(el.id) ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50'} ${el.hidden ? 'opacity-50' : ''}`}>
                  <button type="button" onClick={(e) => setSelectedIds((ids) => (e.shiftKey ? (ids.includes(el.id) ? ids.filter((i) => i !== el.id) : [...ids, el.id]) : [el.id]))} className="min-w-0 flex-1 truncate text-left font-medium">
                    {el.name || (el.type === 'text' ? (el.text ?? '').split('\n')[0].slice(0, 24) || 'Texte' : el.type === 'shape' || el.type === 'icon' ? (GLYPHS[el.glyph ?? '']?.label ?? elementLabel(el.type)) : elementLabel(el.type))}
                  </button>
                  <button type="button" onClick={() => updateElement(el.id, { hidden: !el.hidden })} className="px-1 text-slate-400 hover:text-slate-800" title={el.hidden ? 'Afficher' : 'Masquer'} aria-label={el.hidden ? 'Afficher le calque' : 'Masquer le calque'}>
                    <i className={`bi ${el.hidden ? 'bi-eye-slash' : 'bi-eye'}`} aria-hidden />
                  </button>
                  <button type="button" onClick={() => updateElement(el.id, { locked: !el.locked })} className={`px-1 hover:text-slate-800 ${el.locked ? 'text-amber-600' : 'text-slate-400'}`} title={el.locked ? 'Déverrouiller' : 'Verrouiller'} aria-label={el.locked ? 'Déverrouiller le calque' : 'Verrouiller le calque'}>
                    <i className={`bi ${el.locked ? 'bi-lock-fill' : 'bi-unlock'}`} aria-hidden />
                  </button>
                  <button type="button" onClick={() => moveLayer(el.id, 1)} className="px-1 text-slate-400 hover:text-slate-800" title="Mettre devant" aria-label="Mettre devant">
                    <i className="bi bi-chevron-up" aria-hidden />
                  </button>
                  <button type="button" onClick={() => moveLayer(el.id, -1)} className="px-1 text-slate-400 hover:text-slate-800" title="Mettre derrière" aria-label="Mettre derrière">
                    <i className="bi bi-chevron-down" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="border-t border-slate-100 px-4 py-3.5 text-xs text-slate-500">
            <p className="font-semibold text-slate-700">Formulaire de ce modèle</p>
            <p className="mt-1">
              {meta.fieldsCount} champ{meta.fieldsCount > 1 ? 's' : ''} à remplir par l’utilisateur.{' '}
              <button type="button" onClick={() => navigate(`/admin/catalogue?modele=${slug}`)} className="font-semibold text-indigo-600 underline">
                Modifier les champs
              </button>
            </p>
          </div>
        </aside>
      </div>

      <PresetsModal open={presetsOpen} onClose={() => setPresetsOpen(false)} onPick={applyPreset} hasContent={doc.elements.length > 0} />
    </div>
  )
}

