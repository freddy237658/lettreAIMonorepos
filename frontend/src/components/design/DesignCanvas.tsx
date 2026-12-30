/**
 * DesignCanvas — dessine un design de modèle (lecture seule), à n'importe quelle taille.
 *
 * ASTUCE : le conteneur déclare `container-type: inline-size`. Toutes les longueurs internes sont
 * exprimées en `cqw` (1cqw = 1 % de la largeur du conteneur). Un millimètre de feuille A4 vaut
 * donc 100/210 cqw : le dessin garde ses proportions que la vignette fasse 100 px ou 600 px,
 * sans aucun calcul en JavaScript. Les polices suivent la même règle (1 pt = 0,3528 mm).
 */
import type { CSSProperties } from 'react'
import { PAGE_H, PAGE_W, fillTokens, visualRadius, type DesignDoc, type DesignElement } from '@/types/design'
import { fontStack, isCatalogFont } from '@/data/fonts'
import { Glyph } from './Glyph'

/** millimètres → unité CSS proportionnelle à la largeur du conteneur */
export const mm = (v: number) => `${((v / PAGE_W) * 100).toFixed(4)}cqw`
export const pt = (v: number) => mm(v * 0.3528)

export function elementStyle(el: DesignElement, doc: DesignDoc): CSSProperties {
  const sw = el.stroke && el.stroke !== 'none' ? (el.strokeWidth ?? 0) : 0
  const style: CSSProperties = {
    position: 'absolute',
    left: mm(el.x),
    top: mm(el.y),
    width: mm(el.w),
    height: mm(el.h),
    opacity: el.opacity,
    boxSizing: 'border-box',
  }

  if (el.type === 'rect' || el.type === 'ellipse' || el.type === 'line') {
    if (el.fill && el.fill !== 'none') style.backgroundColor = el.fill
    if (sw > 0) style.border = `${mm(sw)} solid ${el.stroke}`
    const r = el.type === 'line' ? 0 : visualRadius(el)
    if (r > 0) style.borderRadius = mm(r)
  }

  if (el.type === 'text') {
    const family = isCatalogFont(el.fontFamily)
      ? fontStack(el.fontFamily as string)
      : el.fontFamily === 'serif' || (el.fontFamily !== 'sans' && doc.fontFamily === 'serif')
        ? 'Georgia, "DejaVu Serif", serif'
        : 'inherit'
    Object.assign(style, {
      fontFamily: family,
      fontSize: pt(el.fontSize ?? 12),
      lineHeight: el.lineHeight ?? 1.3,
      color: el.color ?? '#1f2937',
      textAlign: el.align ?? 'left',
      fontWeight: el.bold ? 700 : 400,
      fontStyle: el.italic ? 'italic' : 'normal',
      textTransform: el.uppercase ? 'uppercase' : 'none',
      textDecoration: el.underline ? 'underline' : 'none',
      letterSpacing: el.letterSpacing ? pt(el.letterSpacing) : undefined,
      whiteSpace: 'pre-wrap',
      overflow: 'hidden',
      wordBreak: 'break-word',
    } satisfies CSSProperties)
  }

  if (el.type === 'photo') {
    const r = el.mask === 'circle' ? Math.min(el.w, el.h) / 2 : el.mask === 'rounded' ? Math.min(el.radius ?? 0, Math.min(el.w, el.h) / 2) : 0
    style.borderRadius = mm(r)
    style.overflow = 'hidden'
    if (el.stroke && el.stroke !== 'none' && (el.strokeWidth ?? 0) > 0) style.border = `${mm(el.strokeWidth ?? 0)} solid ${el.stroke}`
  }

  if (el.type === 'image' && (el.radius ?? 0) > 0) {
    style.borderRadius = mm(el.radius ?? 0)
    style.overflow = 'hidden'
  }

  return style
}

/** Silhouette affichée à la place de la photo / de la signature de l'utilisateur dans les aperçus. */
function Placeholder({ kind }: { kind: 'photo' | 'signature' }) {
  if (kind === 'photo') {
    return (
      <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" style={{ display: 'block', width: '100%', height: '100%' }} aria-hidden>
        <rect width="100" height="100" fill="#cbd5e1" />
        <circle cx="50" cy="38" r="17" fill="#f1f5f9" />
        <path d="M14 100 C14 70 32 58 50 58 C68 58 86 70 86 100 Z" fill="#f1f5f9" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 100 40" preserveAspectRatio="xMidYMid meet" style={{ display: 'block', width: '100%', height: '100%' }} aria-hidden>
      <path d="M6 28 C14 6 22 6 24 18 C26 30 32 30 38 14 C42 4 46 24 54 22 C62 20 70 10 78 22 C84 30 90 26 94 20" fill="none" stroke="#1e3a8a" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  )
}

export function ElementView({ el, doc, tokens }: { el: DesignElement; doc: DesignDoc; tokens?: Record<string, string> }) {
  if (el.hidden) return null
  const style = elementStyle(el, doc)
  if (el.type === 'shape' || el.type === 'icon') {
    return (
      <div style={style}>
        <Glyph id={el.glyph ?? ''} fill={el.fill ?? '#4f46e5'} flipX={el.flipX} flipY={el.flipY} />
      </div>
    )
  }
  if (el.type === 'photo' || el.type === 'signature') {
    return (
      <div style={style}>
        <Placeholder kind={el.type} />
      </div>
    )
  }
  if (el.type === 'text') return <div style={style}>{fillTokens(el.text ?? '', tokens)}</div>
  if (el.type === 'image') {
    return <div style={style}>{el.url ? <img src={el.url} alt="" draggable={false} style={{ width: '100%', height: '100%', display: 'block' }} /> : null}</div>
  }
  return <div style={style} />
}

const SAMPLE_BODY = [
  'Madame, Monsieur,',
  "Je me permets de vous adresser ma candidature pour le poste proposé au sein de votre entreprise. Mon parcours et ma motivation correspondent, je crois, aux attentes de ce poste.",
  "Au cours de mes expériences précédentes, j'ai développé de solides compétences que je serais heureux de mettre à votre service.",
  'Je reste à votre disposition pour un entretien et vous prie d’agréer, Madame, Monsieur, mes salutations distinguées.',
]

interface Props {
  design: DesignDoc
  /** Affiche un exemple de lettre dans la zone de texte (désactivé pour les très petites vignettes). */
  showBody?: boolean
  tokens?: Record<string, string>
  className?: string
}

export function DesignCanvas({ design, showBody = true, tokens, className = '' }: Props) {
  const { margin } = design.page
  return (
    <div
      className={`relative overflow-hidden bg-white ${className}`}
      style={{ containerType: 'inline-size', aspectRatio: `${PAGE_W} / ${PAGE_H}`, backgroundColor: design.page.background, fontFamily: isCatalogFont(design.bodyFont) ? fontStack(design.bodyFont as string) : design.fontFamily === 'serif' ? 'Georgia, serif' : undefined }}
    >
      {design.elements.map((el) => (
        <ElementView key={el.id} el={el} doc={design} tokens={tokens} />
      ))}

      {showBody && (
        <div
          aria-hidden
          style={{
            position: 'absolute',
            left: mm(margin.left),
            top: mm(margin.top),
            width: mm(PAGE_W - margin.left - margin.right),
            height: mm(PAGE_H - margin.top - margin.bottom),
            overflow: 'hidden',
            fontSize: pt(10.5),
            lineHeight: 1.5,
            color: '#374151',
          }}
        >
          <div style={{ textAlign: 'right', marginBottom: mm(5) }}>Douala, le 12 mars 2026</div>
          <div style={{ marginBottom: mm(5) }}>
            <strong>Objet :</strong> Candidature au poste de développeur
          </div>
          {SAMPLE_BODY.map((p, i) => (
            <p key={i} style={{ margin: `0 0 ${mm(4)}` }}>
              {p}
            </p>
          ))}
        </div>
      )}
    </div>
  )
}
