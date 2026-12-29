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
    const family = el.fontFamily === 'serif' || (el.fontFamily !== 'sans' && doc.fontFamily === 'serif') ? 'Georgia, "DejaVu Serif", serif' : 'inherit'
    Object.assign(style, {
      fontFamily: family,
      fontSize: pt(el.fontSize ?? 12),
      lineHeight: el.lineHeight ?? 1.3,
      color: el.color ?? '#1f2937',
      textAlign: el.align ?? 'left',
      fontWeight: el.bold ? 700 : 400,
      fontStyle: el.italic ? 'italic' : 'normal',
      textTransform: el.uppercase ? 'uppercase' : 'none',
      letterSpacing: el.letterSpacing ? pt(el.letterSpacing) : undefined,
      whiteSpace: 'pre-wrap',
      overflow: 'hidden',
      wordBreak: 'break-word',
    } satisfies CSSProperties)
  }

  if (el.type === 'image' && (el.radius ?? 0) > 0) {
    style.borderRadius = mm(el.radius ?? 0)
    style.overflow = 'hidden'
  }

  return style
}

export function ElementView({ el, doc, tokens }: { el: DesignElement; doc: DesignDoc; tokens?: Record<string, string> }) {
  const style = elementStyle(el, doc)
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
      style={{ containerType: 'inline-size', aspectRatio: `${PAGE_W} / ${PAGE_H}`, backgroundColor: design.page.background, fontFamily: design.fontFamily === 'serif' ? 'Georgia, serif' : undefined }}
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
