/**
 * ToolDrawer — la bibliothèque d'outils à gauche de l'éditeur (comme Canva) :
 * Éléments · Formes · Icônes · Texte · Modèles. Un clic ajoute l'élément au centre de la feuille.
 */
import { useMemo, useState } from 'react'
import { GLYPHS, Glyph } from './Glyph'
import { FONTS, fontStack } from '@/data/fonts'
import type { DesignElement, ElementType } from '@/types/design'

type Tab = 'elements' | 'shapes' | 'icons' | 'text' | 'presets'
const TABS: { id: Tab; icon: string; label: string }[] = [
  { id: 'elements', icon: 'bi-grid', label: 'Éléments' },
  { id: 'shapes', icon: 'bi-triangle', label: 'Formes' },
  { id: 'icons', icon: 'bi-emoji-smile', label: 'Icônes' },
  { id: 'text', icon: 'bi-fonts', label: 'Texte' },
  { id: 'presets', icon: 'bi-layout-text-window', label: 'Modèles' },
]

interface Props {
  onAdd: (type: ElementType, patch?: Partial<DesignElement>) => void
  onPickImage: () => void
  onOpenPresets: () => void
}

/** Modèles de texte prêts à l'emploi (taille, police, couleur déjà choisies). */
const TEXT_PRESETS: { label: string; sample: string; patch: Partial<DesignElement>; style: React.CSSProperties }[] = [
  { label: 'Titre', sample: 'Ajouter un titre', patch: { text: 'Votre titre', fontSize: 26, bold: true, w: 120, h: 14, fontFamily: 'playfair', color: '#1e293b' }, style: { fontFamily: fontStack('playfair'), fontWeight: 700, fontSize: 20 } },
  { label: 'Sous-titre', sample: 'Ajouter un sous-titre', patch: { text: 'Sous-titre', fontSize: 15, w: 110, h: 9, fontFamily: 'montserrat', color: '#475569', uppercase: true, letterSpacing: 2 }, style: { fontFamily: fontStack('montserrat'), fontSize: 13, letterSpacing: 2, textTransform: 'uppercase' } },
  { label: 'Corps', sample: 'Ajouter un paragraphe de texte', patch: { text: 'Votre texte ici.', fontSize: 11, w: 90, h: 20, fontFamily: 'lato', color: '#334155' }, style: { fontFamily: fontStack('lato'), fontSize: 13 } },
  { label: 'Nom', sample: '{{nom}}', patch: { text: '{{nom}}', fontSize: 24, bold: true, w: 110, h: 12, fontFamily: 'montserrat', color: '#1e293b' }, style: { fontFamily: fontStack('montserrat'), fontWeight: 700, fontSize: 18 } },
  { label: 'Profession', sample: '{{profession}}', patch: { text: '{{profession}}', fontSize: 11, w: 100, h: 7, fontFamily: 'lato', color: '#64748b', uppercase: true, letterSpacing: 2 }, style: { fontFamily: fontStack('lato'), fontSize: 12, letterSpacing: 2, textTransform: 'uppercase' } },
  { label: 'Coordonnées', sample: '{{contacts}}', patch: { text: '{{contacts}}', fontSize: 9, w: 70, h: 26, fontFamily: 'lato', color: '#475569', lineHeight: 1.6 }, style: { fontFamily: fontStack('lato'), fontSize: 12 } },
  { label: 'Manuscrit', sample: 'Cordialement', patch: { text: '{{nom}}', fontSize: 24, w: 90, h: 14, fontFamily: 'greatvibes', color: '#1e3a8a' }, style: { fontFamily: fontStack('greatvibes'), fontSize: 22 } },
  { label: 'Citation', sample: '« Une belle phrase »', patch: { text: '« Une belle phrase »', fontSize: 14, italic: true, w: 100, h: 12, fontFamily: 'lora', color: '#475569', align: 'center' }, style: { fontFamily: fontStack('lora'), fontStyle: 'italic', fontSize: 14 } },
]

const ELEMENTS: { label: string; icon?: string; type: ElementType; patch?: Partial<DesignElement>; glyph?: { fill: string; round?: boolean } }[] = [
  { label: 'Rectangle', type: 'rect', patch: {}, icon: 'bi-square-fill' },
  { label: 'Rectangle arrondi', type: 'rect', patch: { radius: 6, w: 70, h: 30 }, icon: 'bi-app' },
  { label: 'Cadre', type: 'rect', patch: { fill: 'none', stroke: '#7c3aed', strokeWidth: 0.8, radius: 6, w: 100, h: 60 }, icon: 'bi-bounding-box' },
  { label: 'Cercle', type: 'ellipse', patch: {}, icon: 'bi-circle-fill' },
  { label: 'Contour rond', type: 'ellipse', patch: { fill: 'none', stroke: '#7c3aed', strokeWidth: 0.8, w: 40, h: 40 }, icon: 'bi-circle' },
  { label: 'Ligne fine', type: 'line', patch: { h: 0.3, w: 100 }, icon: 'bi-dash-lg' },
  { label: 'Ligne épaisse', type: 'line', patch: { h: 1.6, w: 60 }, icon: 'bi-dash-lg' },
  { label: 'Photo ronde', type: 'photo', patch: { mask: 'circle' }, icon: 'bi-person-circle' },
  { label: 'Photo arrondie', type: 'photo', patch: { mask: 'rounded', radius: 6, w: 34, h: 42 }, icon: 'bi-person-square' },
  { label: 'Photo carrée', type: 'photo', patch: { mask: 'square', w: 34, h: 42 }, icon: 'bi-person-badge' },
  { label: 'Signature', type: 'signature', icon: 'bi-pen' },
]

/** Les bandeaux et vagues sont posés en pleine largeur, en haut ou en bas de la feuille ; les autres formes au centre. */
const BANNERS = new Set(['wave-top', 'wave-bottom', 'wave-s', 'wave-s-bottom', 'swoosh', 'swoosh-br'])
const BOTTOM = new Set(['wave-bottom', 'wave-s-bottom', 'swoosh-br'])
const shapePatch = (id: string): Partial<DesignElement> => (BANNERS.has(id) ? { glyph: id, x: 0, y: BOTTOM.has(id) ? 257 : 0, w: 210, h: 40 } : { glyph: id })

const Tile = ({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) => (
  <button type="button" onClick={onClick} title={label} className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-700">
    {children}
  </button>
)

export function ToolDrawer({ onAdd, onPickImage, onOpenPresets }: Props) {
  const [tab, setTab] = useState<Tab>('elements')
  const [q, setQ] = useState('')

  const shapes = useMemo(() => Object.entries(GLYPHS).filter(([, g]) => g.kind === 'shape'), [])
  const shapeGroups = useMemo(() => Array.from(new Set(shapes.map(([, g]) => g.group))), [shapes])
  const icons = useMemo(() => Object.entries(GLYPHS).filter(([, g]) => g.kind === 'icon' && (!q || g.label.toLowerCase().includes(q.toLowerCase()))), [q])

  return (
    <div className="flex min-h-0 flex-col lg:w-[292px]">
      <div className="flex border-b border-slate-100 bg-white">
        {TABS.map((t) => (
          <button key={t.id} type="button" onClick={() => setTab(t.id)} aria-pressed={tab === t.id} className={`flex flex-1 flex-col items-center gap-0.5 border-b-2 px-1 py-2 text-[10px] font-semibold ${tab === t.id ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
            <i className={`bi ${t.icon} text-base`} aria-hidden />
            {t.label}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3 lg:max-h-[calc(100vh-10rem)]">
        {tab === 'elements' && (
          <div className="grid grid-cols-3 gap-2">
            {ELEMENTS.map((e) => (
              <Tile key={e.label} label={e.label} onClick={() => onAdd(e.type, e.patch)}>
                <i className={`bi ${e.icon} text-xl`} aria-hidden />
                <span className="text-center text-[10px] font-semibold leading-tight">{e.label}</span>
              </Tile>
            ))}
            <Tile label="Importer une image" onClick={onPickImage}>
              <i className="bi bi-image text-xl" aria-hidden />
              <span className="text-center text-[10px] font-semibold leading-tight">Importer une image</span>
            </Tile>
          </div>
        )}

        {tab === 'shapes' &&
          shapeGroups.map((group) => (
            <div key={group} className="mb-4">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">{group}</p>
              <div className="grid grid-cols-4 gap-2">
                {shapes
                  .filter(([, g]) => g.group === group)
                  .map(([id, g]) => (
                    <Tile key={id} label={g.label} onClick={() => onAdd('shape', shapePatch(id))}>
                      <span className="block h-9 w-9 text-indigo-500"><Glyph id={id} fill="currentColor" /></span>
                    </Tile>
                  ))}
              </div>
            </div>
          ))}

        {tab === 'icons' && (
          <>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher une icône…" className="mb-3 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-indigo-400 focus:outline-none" aria-label="Rechercher une icône" />
            <div className="grid grid-cols-4 gap-2">
              {icons.map(([id, g]) => (
                <Tile key={id} label={g.label} onClick={() => onAdd('icon', { glyph: id })}>
                  <span className="block h-6 w-6"><Glyph id={id} fill="currentColor" /></span>
                </Tile>
              ))}
            </div>
            {icons.length === 0 && <p className="text-xs text-slate-400">Aucune icône pour « {q} ».</p>}
          </>
        )}

        {tab === 'text' && (
          <div className="space-y-2">
            {TEXT_PRESETS.map((t) => (
              <button key={t.label} type="button" onClick={() => onAdd('text', t.patch)} className="block w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left text-slate-800 transition hover:border-indigo-400 hover:bg-indigo-50" title={t.label}>
                <span style={t.style}>{t.sample}</span>
                <span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-wide text-slate-400">{t.label}</span>
              </button>
            ))}
            <p className="pt-1 text-[11px] leading-relaxed text-slate-400">
              {FONTS.length} polices disponibles : sélectionnez un texte puis choisissez-en une dans le panneau de droite.
            </p>
          </div>
        )}

        {tab === 'presets' && (
          <div className="space-y-3 text-xs text-slate-500">
            <p>Partez d’une mise en page complète (en-tête, couleurs, polices) puis retouchez-la.</p>
            <button type="button" onClick={onOpenPresets} className="w-full rounded-xl bg-violet-600 py-2.5 text-sm font-bold text-white hover:bg-violet-700">
              <i className="bi bi-grid-1x2 mr-1.5" aria-hidden />
              Parcourir les modèles
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
