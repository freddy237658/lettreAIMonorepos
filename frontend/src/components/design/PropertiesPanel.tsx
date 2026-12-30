import { useRef } from 'react'
import { DESIGN_TOKENS, PAGE_H, PAGE_W, elementLabel, type DesignDoc, type DesignElement } from '@/types/design'
import { FontPicker } from './FontPicker'
import { Glyph, GLYPHS } from './Glyph'
import { ColorField, NumField, Row, Section, ToggleBtn, selectCls } from './fields'

interface Props {
  doc: DesignDoc
  selected: DesignElement | null
  onPage: (patch: (d: DesignDoc) => DesignDoc, key?: string) => void
  onElement: (patch: Partial<DesignElement>, key?: string) => void
  onReplaceImage: () => void
}

/** Panneau de droite : réglages de la page (rien de sélectionné) ou de l'élément sélectionné. */
export function PropertiesPanel({ doc, selected: el, onPage, onElement, onReplaceImage }: Props) {
  const textRef = useRef<HTMLTextAreaElement>(null)
  // Couleurs déjà utilisées dans le modèle : proposées en un clic pour rester cohérent.
  const docColors = Array.from(new Set(doc.elements.flatMap((e) => [e.fill, e.color, e.stroke]).filter((c): c is string => !!c && c.startsWith('#'))))

  if (!el) {
    const m = doc.page.margin
    const setMargin = (k: keyof typeof m, v: number) => onPage((d) => ({ ...d, page: { ...d.page, margin: { ...d.page.margin, [k]: v } } }), 'margin-' + k)
    return (
      <>
        <Section title="Page">
          <ColorField suggestions={docColors} label="Couleur de fond" value={doc.page.background} onChange={(v) => onPage((d) => ({ ...d, page: { ...d.page, background: v } }), 'bg')} />
          <FontPicker
            label="Police du texte de la lettre"
            value={doc.bodyFont ?? doc.fontFamily}
            inheritLabel="Standard (sans empattement)"
            onChange={(k) => onPage((d) => (k === 'inherit' ? { ...d, bodyFont: undefined, fontFamily: 'sans' } : k === 'sans' || k === 'serif' ? { ...d, bodyFont: undefined, fontFamily: k } : { ...d, bodyFont: k }))}
          />
          <p className="text-[11px] leading-relaxed text-slate-400">Appliquée au corps de la lettre ; chaque texte du modèle peut avoir sa propre police.</p>
        </Section>
        <Section title="Zone de texte (marges en mm)">
          <Row>
            <NumField label="Haut (page 1)" value={m.top} min={8} max={120} onChange={(v) => setMargin('top', v)} />
            <NumField label="Bas" value={m.bottom} min={8} max={100} onChange={(v) => setMargin('bottom', v)} />
            <NumField label="Gauche" value={m.left} min={8} max={110} onChange={(v) => setMargin('left', v)} />
            <NumField label="Droite" value={m.right} min={8} max={110} onChange={(v) => setMargin('right', v)} />
          </Row>
          <p className="text-[11px] leading-relaxed text-slate-400">
            Le texte de l’utilisateur s’écoule dans le cadre en pointillés. La marge du haut ne vaut que pour la 1<sup>re</sup> page : les suivantes démarrent plus haut (22 mm).
          </p>
        </Section>
        <Section title="Astuce">
          <p className="text-[11px] leading-relaxed text-slate-500">Cliquez un élément pour le modifier, glissez-le pour le déplacer, tirez les poignées pour le redimensionner. Flèches = 1 mm (Maj = 5 mm), Suppr = effacer, Ctrl+Z = annuler.</p>
        </Section>
      </>
    )
  }

  const set = (patch: Partial<DesignElement>, key?: string) => onElement(patch, key)
  const isShape = el.type === 'rect' || el.type === 'ellipse' || el.type === 'line'
  const isGlyph = el.type === 'shape' || el.type === 'icon'

  const insertToken = (token: string) => {
    const ta = textRef.current
    const text = el.text ?? ''
    if (!ta) return set({ text: text + token })
    const s = ta.selectionStart ?? text.length
    const e = ta.selectionEnd ?? text.length
    set({ text: text.slice(0, s) + token + text.slice(e) })
  }

  return (
    <>
      <Section title={el.type === 'shape' || el.type === 'icon' ? `${elementLabel(el.type)} · ${GLYPHS[el.glyph ?? '']?.label ?? ''}` : elementLabel(el.type)}>
        <label className="block">
          <span className="mb-1 block text-[11px] font-medium text-slate-500">Nom du calque</span>
          <input value={el.name ?? ''} placeholder={elementLabel(el.type)} onChange={(e) => set({ name: e.target.value }, 'name')} className={selectCls} />
        </label>
      </Section>

      <Section title="Calque">
        <div className="flex gap-2">
          <button type="button" onClick={() => set({ locked: !el.locked })} aria-pressed={!!el.locked} className={`flex-1 rounded-lg border py-1.5 text-xs font-semibold ${el.locked ? 'border-amber-300 bg-amber-50 text-amber-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
            <i className={`bi ${el.locked ? 'bi-lock-fill' : 'bi-unlock'} mr-1`} aria-hidden />
            {el.locked ? 'Verrouillé' : 'Verrouiller'}
          </button>
          <button type="button" onClick={() => set({ hidden: !el.hidden })} aria-pressed={!!el.hidden} className={`flex-1 rounded-lg border py-1.5 text-xs font-semibold ${el.hidden ? 'border-slate-400 bg-slate-100 text-slate-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
            <i className={`bi ${el.hidden ? 'bi-eye-slash-fill' : 'bi-eye'} mr-1`} aria-hidden />
            {el.hidden ? 'Masqué' : 'Masquer'}
          </button>
        </div>
      </Section>

      <Section title="Position et taille (mm)">
        <Row>
          <NumField label="X" value={el.x} min={-50} max={PAGE_W} step={0.5} onChange={(v) => set({ x: v }, 'x')} />
          <NumField label="Y" value={el.y} min={-50} max={PAGE_H} step={0.5} onChange={(v) => set({ y: v }, 'y')} />
          <NumField label="Largeur" value={el.w} min={0.2} max={PAGE_W} step={0.5} onChange={(v) => set({ w: v }, 'w')} />
          <NumField label={el.type === 'line' ? 'Épaisseur' : 'Hauteur'} value={el.h} min={0.2} max={PAGE_H} step={el.type === 'line' ? 0.1 : 0.5} onChange={(v) => set({ h: v }, 'h')} />
        </Row>
        <label className="block">
          <span className="mb-1 block text-[11px] font-medium text-slate-500">Opacité : {Math.round(el.opacity * 100)} %</span>
          <input type="range" min={0} max={1} step={0.05} value={el.opacity} onChange={(e) => set({ opacity: parseFloat(e.target.value) }, 'opacity')} className="w-full accent-indigo-600" />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] font-medium text-slate-500">Présence</span>
          <select value={el.repeat} onChange={(e) => set({ repeat: e.target.value as 'first' | 'all' })} className={selectCls}>
            <option value="first">1re page seulement (en-tête)</option>
            <option value="all">Toutes les pages (pied de page, bande)</option>
          </select>
        </label>
      </Section>

      {isShape && (
        <Section title="Apparence">
          <ColorField suggestions={docColors} label="Remplissage" value={el.fill ?? '#4f46e5'} allowNone={el.type !== 'line'} onChange={(v) => set({ fill: v }, 'fill')} />
          {el.type !== 'line' && (
            <>
              <ColorField suggestions={docColors} label="Contour" value={el.stroke ?? 'none'} allowNone onChange={(v) => set({ stroke: v, strokeWidth: v !== 'none' && !el.strokeWidth ? 0.6 : el.strokeWidth }, 'stroke')} />
              {el.stroke && el.stroke !== 'none' && <NumField label="Épaisseur du contour (mm)" value={el.strokeWidth ?? 0} min={0} max={10} step={0.1} onChange={(v) => set({ strokeWidth: v }, 'sw')} />}
            </>
          )}
          {el.type === 'rect' && <NumField label="Arrondi des coins (mm)" value={el.radius ?? 0} min={0} max={100} step={0.5} onChange={(v) => set({ radius: v }, 'radius')} />}
        </Section>
      )}

      {isGlyph && (
        <Section title="Apparence">
          <ColorField suggestions={docColors} label="Couleur" value={el.fill ?? '#4f46e5'} onChange={(v) => set({ fill: v }, 'fill')} />
          <div className="flex items-center gap-1.5">
            <ToggleBtn title="Retourner horizontalement" active={!!el.flipX} onClick={() => set({ flipX: !el.flipX })}>
              <i className="bi bi-symmetry-vertical" aria-hidden />
            </ToggleBtn>
            <ToggleBtn title="Retourner verticalement" active={!!el.flipY} onClick={() => set({ flipY: !el.flipY })}>
              <i className="bi bi-symmetry-horizontal" aria-hidden />
            </ToggleBtn>
            <span className="ml-auto block h-9 w-9 rounded-lg border border-slate-100 p-1.5">
              <Glyph id={el.glyph ?? ''} fill={el.fill ?? '#4f46e5'} flipX={el.flipX} flipY={el.flipY} />
            </span>
          </div>
          {el.type === 'icon' && <p className="text-[11px] text-slate-400">Les icônes gardent leurs proportions dans la boîte.</p>}
        </Section>
      )}

      {el.type === 'photo' && (
        <Section title="Photo de profil">
          <div className="flex gap-1.5">
            {([['circle', 'Ronde', 'bi-circle'], ['rounded', 'Arrondie', 'bi-app'], ['square', 'Carrée', 'bi-square']] as const).map(([m, l, ic]) => (
              <button key={m} type="button" onClick={() => set({ mask: m })} aria-pressed={(el.mask ?? 'circle') === m} className={`flex-1 rounded-lg border py-1.5 text-[11px] font-semibold ${(el.mask ?? 'circle') === m ? 'border-indigo-300 bg-indigo-50 text-indigo-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
                <i className={`bi ${ic} mr-1`} aria-hidden />
                {l}
              </button>
            ))}
          </div>
          {el.mask === 'rounded' && <NumField label="Arrondi des coins (mm)" value={el.radius ?? 6} min={0} max={100} step={0.5} onChange={(v) => set({ radius: v }, 'radius')} />}
          <ColorField suggestions={docColors} label="Contour" value={el.stroke ?? 'none'} allowNone onChange={(v) => set({ stroke: v, strokeWidth: v !== 'none' && !el.strokeWidth ? 1 : el.strokeWidth }, 'stroke')} />
          {el.stroke && el.stroke !== 'none' && <NumField label="Épaisseur du contour (mm)" value={el.strokeWidth ?? 0} min={0} max={10} step={0.1} onChange={(v) => set({ strokeWidth: v }, 'sw')} />}
          <p className="text-[11px] leading-relaxed text-slate-400">Le PDF affiche la photo du profil de l’utilisateur, rognée à cette forme. Sans photo de profil, rien n’est affiché.</p>
        </Section>
      )}

      {el.type === 'signature' && (
        <Section title="Signature">
          <p className="text-[11px] leading-relaxed text-slate-400">Affiche la signature enregistrée par l’utilisateur, ajustée dans cette boîte sans déformation. Elle remplace la signature placée en bas du texte.</p>
        </Section>
      )}

      {el.type === 'image' && (
        <Section title="Image">
          <NumField label="Arrondi des coins (mm)" value={el.radius ?? 0} min={0} max={100} step={0.5} onChange={(v) => set({ radius: v }, 'radius')} />
          <button type="button" onClick={onReplaceImage} className="w-full rounded-lg border border-slate-200 py-2 text-xs font-semibold text-slate-600 hover:border-indigo-300 hover:text-indigo-700">
            <i className="bi bi-arrow-repeat mr-1.5" aria-hidden />
            Remplacer l’image
          </button>
          <p className="text-[11px] text-slate-400">PNG ou JPEG, 2 Mo maximum.</p>
        </Section>
      )}

      {el.type === 'text' && (
        <Section title="Texte">
          <textarea ref={textRef} rows={4} value={el.text ?? ''} onChange={(e) => set({ text: e.target.value }, 'text')} className={`${selectCls} resize-y`} aria-label="Contenu du texte" />
          <div>
            <span className="mb-1 block text-[11px] font-medium text-slate-500">Insérer une info de l’utilisateur</span>
            <div className="flex flex-wrap gap-1">
              {DESIGN_TOKENS.map((t) => (
                <button key={t.token} type="button" onClick={() => insertToken(t.token)} className="rounded-md bg-indigo-50 px-1.5 py-1 text-[10px] font-semibold text-indigo-700 hover:bg-indigo-100">
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          <Row>
            <NumField label="Taille (pt)" value={el.fontSize ?? 12} min={5} max={80} step={0.5} onChange={(v) => set({ fontSize: v }, 'fs')} />
            <NumField label="Interligne" value={el.lineHeight ?? 1.3} min={0.9} max={2.5} step={0.05} onChange={(v) => set({ lineHeight: v }, 'lh')} />
          </Row>
          <NumField label="Espacement des lettres (pt)" value={el.letterSpacing ?? 0} min={0} max={10} step={0.5} onChange={(v) => set({ letterSpacing: v }, 'ls')} />
          <ColorField suggestions={docColors} label="Couleur" value={el.color ?? '#1f2937'} onChange={(v) => set({ color: v }, 'color')} />
          <div className="flex flex-wrap items-center gap-1.5">
            <ToggleBtn title="Gras" active={!!el.bold} onClick={() => set({ bold: !el.bold })}>
              <i className="bi bi-type-bold" aria-hidden />
            </ToggleBtn>
            <ToggleBtn title="Italique" active={!!el.italic} onClick={() => set({ italic: !el.italic })}>
              <i className="bi bi-type-italic" aria-hidden />
            </ToggleBtn>
            <ToggleBtn title="Souligné" active={!!el.underline} onClick={() => set({ underline: !el.underline })}>
              <i className="bi bi-type-underline" aria-hidden />
            </ToggleBtn>
            <ToggleBtn title="MAJUSCULES" active={!!el.uppercase} onClick={() => set({ uppercase: !el.uppercase })}>
              <i className="bi bi-fonts" aria-hidden />
            </ToggleBtn>
            <span className="mx-1 h-5 w-px bg-slate-200" />
            {(['left', 'center', 'right'] as const).map((a) => (
              <ToggleBtn key={a} title={`Aligné ${a === 'left' ? 'à gauche' : a === 'right' ? 'à droite' : 'au centre'}`} active={(el.align ?? 'left') === a} onClick={() => set({ align: a })}>
                <i className={`bi bi-text-${a}`} aria-hidden />
              </ToggleBtn>
            ))}
          </div>
          <FontPicker label="Police" value={el.fontFamily ?? 'inherit'} inheritLabel="Celle de la page" onChange={(k) => set({ fontFamily: k })} />
        </Section>
      )}
    </>
  )
}
