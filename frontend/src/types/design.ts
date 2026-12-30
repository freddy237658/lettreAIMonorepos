/**
 * Format du « document de design » d'un modèle de lettre.
 * C'est EXACTEMENT le JSON que le backend nettoie (DesignSanitizer.php) et que le PDF dessine.
 * Toutes les longueurs sont en millimètres, sur une feuille A4 (210 × 297).
 */

export const PAGE_W = 210
export const PAGE_H = 297

export type ElementType = 'rect' | 'ellipse' | 'line' | 'text' | 'image' | 'shape' | 'icon' | 'photo' | 'signature'
export type PhotoMask = 'circle' | 'rounded' | 'square'

export interface DesignElement {
  id: string
  type: ElementType
  name?: string
  x: number
  y: number
  w: number
  h: number
  opacity: number
  /** 'first' = seulement la 1re page (en-tête) ; 'all' = répété sur chaque page (pied de page, bande latérale). */
  repeat: 'first' | 'all'
  /** Calque masqué (ni à l'écran ni dans le PDF). */
  hidden?: boolean
  /** Calque verrouillé : ne peut plus être déplacé par erreur dans l'éditeur. */
  locked?: boolean

  // rect / ellipse / line
  fill?: string // '#rrggbb' ou 'none'
  stroke?: string
  strokeWidth?: number
  radius?: number

  // text
  text?: string
  fontSize?: number // en points
  bold?: boolean
  italic?: boolean
  uppercase?: boolean
  letterSpacing?: number
  lineHeight?: number
  align?: 'left' | 'center' | 'right'
  color?: string
  underline?: boolean
  /** 'inherit' | 'sans' | 'serif' | clé du catalogue de polices (data/fonts.ts) */
  fontFamily?: string

  // shape / icon : `glyph` = identifiant du catalogue (data/glyphs.json), couleur = `fill`
  glyph?: string
  flipX?: boolean
  flipY?: boolean

  // photo (photo de profil de l'utilisateur) : `mask`, `radius` (mm, si arrondi), `stroke`/`strokeWidth`
  mask?: PhotoMask

  // image : `src` est le chemin stocké (template-assets/xxx.png), `url` est ajouté par l'API pour l'affichage
  src?: string
  url?: string
}

export interface DesignDoc {
  version: 1
  fontFamily: 'sans' | 'serif'
  /** Police du corps de la lettre (clé du catalogue), sinon sans/serif ci-dessus. */
  bodyFont?: string
  primaryColor: string
  accentColor: string
  page: {
    background: string
    /** Début de la zone de texte. `top` ne vaut que pour la 1re page (les suivantes commencent à 22 mm max). */
    margin: { top: number; right: number; bottom: number; left: number }
  }
  elements: DesignElement[]
}

export type TemplateStatus = 'draft' | 'published'

/** Jetons que l'admin peut taper dans un texte ; remplacés par les infos saisies par l'utilisateur. */
export const DESIGN_TOKENS: { token: string; label: string }[] = [
  { token: '{{nom}}', label: 'Nom' },
  { token: '{{profession}}', label: 'Profession' },
  { token: '{{contacts}}', label: 'Coordonnées (4 lignes)' },
  { token: '{{adresse}}', label: 'Adresse' },
  { token: '{{ville}}', label: 'Ville' },
  { token: '{{telephone}}', label: 'Téléphone' },
  { token: '{{email}}', label: 'E-mail' },
]

/** Données fictives pour les aperçus (catalogue, éditeur). */
export const SAMPLE_TOKENS: Record<string, string> = {
  nom: 'Jean Dupont',
  profession: 'Développeur web',
  adresse: '12 rue des Fleurs',
  ville: 'Douala',
  telephone: '+237 6 00 00 00 00',
  email: 'jean.dupont@email.com',
  contacts: '12 rue des Fleurs\nDouala\n+237 6 00 00 00 00\njean.dupont@email.com',
}

export function fillTokens(text: string, tokens: Record<string, string> = SAMPLE_TOKENS): string {
  return text.replace(/\{\{\s*([a-z_]+)\s*\}\}/gi, (m, key: string) => tokens[key.toLowerCase()] ?? m)
}

export function hasCanvas(design?: DesignDoc | null): design is DesignDoc {
  return !!design && Array.isArray(design.elements) && design.elements.length > 0
}

export function emptyDesign(): DesignDoc {
  return {
    version: 1,
    fontFamily: 'sans',
    primaryColor: '#4f46e5',
    accentColor: '#7c3aed',
    page: { background: '#ffffff', margin: { top: 22, right: 22, bottom: 22, left: 22 } },
    elements: [],
  }
}

export function uid(): string {
  return 'e' + Math.random().toString(36).slice(2, 9)
}

const DEFAULTS: Record<ElementType, Partial<DesignElement>> = {
  rect: { w: 60, h: 30, fill: '#4f46e5', stroke: 'none', strokeWidth: 0, radius: 0 },
  ellipse: { w: 30, h: 30, fill: '#7c3aed', stroke: 'none', strokeWidth: 0 },
  line: { w: 60, h: 0.8, fill: '#4f46e5' },
  text: { w: 80, h: 12, text: 'Votre texte', fontSize: 14, color: '#1f2937', align: 'left', lineHeight: 1.3, fontFamily: 'inherit', bold: false, italic: false, uppercase: false, letterSpacing: 0 },
  image: { w: 30, h: 30, radius: 0 },
  shape: { w: 40, h: 40, fill: '#7c3aed', glyph: 'triangle' },
  icon: { w: 6, h: 6, fill: '#4f46e5', glyph: 'i-telephone-fill' },
  photo: { w: 36, h: 36, mask: 'circle', radius: 6, stroke: 'none', strokeWidth: 0 },
  signature: { w: 50, h: 18 },
}

const LABELS: Record<ElementType, string> = { rect: 'Rectangle', ellipse: 'Cercle', line: 'Ligne', text: 'Texte', image: 'Image', shape: 'Forme', icon: 'Icône', photo: 'Photo de profil', signature: 'Signature' }
export const elementLabel = (t: ElementType) => LABELS[t]

export function newElement(type: ElementType, patch: Partial<DesignElement> = {}): DesignElement {
  const base: DesignElement = { id: uid(), type, x: 20, y: 20, w: 40, h: 20, opacity: 1, repeat: 'first', ...DEFAULTS[type] }
  return { ...base, ...patch }
}

/** Les rectangles/cercles/lignes se dessinent pareil ; ce « rayon visuel » est partagé avec le PDF (ellipse = coins totalement arrondis). */
export function visualRadius(el: DesignElement): number {
  if (el.type === 'ellipse') return Math.min(el.w, el.h) / 2
  return Math.min(el.radius ?? 0, Math.min(el.w, el.h) / 2)
}

export function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T
}
