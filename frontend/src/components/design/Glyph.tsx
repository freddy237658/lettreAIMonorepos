/**
 * Glyph — dessine une forme ou une icône du catalogue (data/glyphs.json) en SVG.
 * Le MÊME catalogue sert au PDF (backend/resources/design/glyphs.json) : l'aperçu est donc identique.
 */
import glyphsJson from '@/data/glyphs.json'

export interface GlyphDef {
  label: string
  group: string
  kind: 'shape' | 'icon'
  viewBox: string
  fit: 'stretch' | 'contain'
  rule: 'evenodd' | 'nonzero'
  d: string
}

export const GLYPHS = glyphsJson as unknown as Record<string, GlyphDef>

export function Glyph({ id, fill, flipX, flipY, className }: { id: string; fill: string; flipX?: boolean; flipY?: boolean; className?: string }) {
  const g = GLYPHS[id]
  if (!g) return null
  const [, , vw, vh] = g.viewBox.split(' ').map(Number)
  const transform = flipX || flipY ? `translate(${flipX ? vw : 0} ${flipY ? vh : 0}) scale(${flipX ? -1 : 1} ${flipY ? -1 : 1})` : undefined
  return (
    <svg viewBox={g.viewBox} preserveAspectRatio={g.fit === 'contain' ? 'xMidYMid meet' : 'none'} className={className} style={{ display: 'block', width: '100%', height: '100%' }} aria-hidden>
      <path d={g.d} fill={fill} fillRule={g.rule} transform={transform} />
    </svg>
  )
}
