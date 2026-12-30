/**
 * Modèles de départ « avancés » : formes SVG, icônes, photo de profil, signature et polices du catalogue.
 * Même format que les autres presets (DesignDoc) : l'aperçu à l'écran et le PDF sont identiques.
 */
import { emptyDesign, newElement, type DesignDoc, type DesignElement } from '@/types/design'
import type { DesignPreset } from './designPresets'

const T = (patch: Partial<DesignElement>) => newElement('text', { h: 8, ...patch })
const R = (patch: Partial<DesignElement>) => newElement('rect', patch)

const L = (patch: Partial<DesignElement>) => newElement('line', patch)
const S = (glyph: string, patch: Partial<DesignElement>) => newElement('shape', { glyph, ...patch })
const I = (glyph: string, patch: Partial<DesignElement>) => newElement('icon', { glyph, w: 5, h: 5, ...patch })
const P = (patch: Partial<DesignElement>) => newElement('photo', patch)

function doc(partial: Partial<DesignDoc> & { elements: DesignElement[] }): DesignDoc {
  const base = emptyDesign()
  return { ...base, ...partial, page: { ...base.page, ...(partial.page ?? {}) } }
}

/** Une ligne « icône + texte » (adresse, téléphone, e-mail…). */
const contactRow = (icon: string, token: string, x: number, y: number, w: number, color: string, iconColor: string, extra: Partial<DesignElement> = {}): DesignElement[] => [
  I(icon, { x, y: y + 0.6, fill: iconColor, ...extra }),
  T({ x: x + 8, y, w, h: 6.5, text: token, fontSize: 9, color, fontFamily: 'lato', ...extra }),
]

export const PRO_PRESETS: DesignPreset[] = [
  {
    id: 'vague-violette',
    name: 'Vague violette',
    description: 'En-tête en vague, nom en blanc, coordonnées à droite.',
    design: doc({
      page: { background: '#ffffff', margin: { top: 62, right: 22, bottom: 26, left: 22 } },
      elements: [
        S('wave-top', { x: 0, y: 0, w: 210, h: 50, fill: '#7c3aed' }),
        S('wave-top', { x: 0, y: 0, w: 210, h: 44, fill: '#a78bfa', opacity: 0.55 }),
        T({ x: 22, y: 13, w: 110, h: 12, text: '{{nom}}', fontSize: 26, bold: true, color: '#ffffff', fontFamily: 'poppins' }),
        T({ x: 22, y: 27, w: 110, h: 7, text: '{{profession}}', fontSize: 11, color: '#ede9fe', fontFamily: 'poppins', uppercase: true, letterSpacing: 2 }),
        T({ x: 132, y: 12, w: 56, h: 24, text: '{{contacts}}', fontSize: 8, color: '#ffffff', align: 'right', lineHeight: 1.55, fontFamily: 'lato' }),
        S('wave-bottom', { x: 0, y: 285, w: 210, h: 12, fill: '#ede9fe', repeat: 'all' }),
      ],
    }),
  },
  {
    id: 'blobs-violets',
    name: 'Formes organiques',
    description: 'Grandes taches violettes translucides dans les coins.',
    design: doc({
      page: { background: '#ffffff', margin: { top: 60, right: 24, bottom: 26, left: 24 } },
      elements: [
        S('blob-1', { x: -30, y: -34, w: 120, h: 110, fill: '#c4b5fd', opacity: 0.55 }),
        S('blob-2', { x: -14, y: -26, w: 76, h: 68, fill: '#8b5cf6', opacity: 0.85 }),
        S('blob-2', { x: 150, y: 262, w: 90, h: 80, fill: '#c4b5fd', opacity: 0.5, repeat: 'all' }),
        T({ x: 70, y: 20, w: 120, h: 12, text: '{{nom}}', fontSize: 24, bold: true, color: '#4c1d95', fontFamily: 'raleway', align: 'right' }),
        T({ x: 70, y: 33, w: 120, h: 7, text: '{{profession}}', fontSize: 10.5, color: '#7c3aed', fontFamily: 'raleway', align: 'right', uppercase: true, letterSpacing: 2 }),
        T({ x: 70, y: 43, w: 120, h: 6, text: '{{telephone}}  ·  {{email}}', fontSize: 8.5, color: '#6b7280', fontFamily: 'lato', align: 'right' }),
      ],
    }),
  },
  {
    id: 'photo-rose-marine',
    name: 'Photo — rose et marine',
    description: 'Bandeau en deux couleurs avec photo ronde au centre.',
    design: doc({
      page: { background: '#ffffff', margin: { top: 98, right: 24, bottom: 24, left: 24 } },
      elements: [
        R({ x: 0, y: 0, w: 105, h: 46, fill: '#fbcfe8' }),
        R({ x: 105, y: 0, w: 105, h: 46, fill: '#1e2a52' }),
        P({ x: 82, y: 22, w: 46, h: 46, mask: 'circle', stroke: '#ffffff', strokeWidth: 1.6 }),
        T({ x: 24, y: 72, w: 162, h: 11, text: '{{nom}}', fontSize: 22, bold: true, color: '#1e2a52', fontFamily: 'montserrat', align: 'center' }),
        T({ x: 24, y: 83, w: 162, h: 6, text: '{{profession}}', fontSize: 9.5, color: '#be185d', fontFamily: 'montserrat', align: 'center', uppercase: true, letterSpacing: 3 }),
      ],
    }),
  },
  {
    id: 'ivoire-centre',
    name: 'Ivoire — centré',
    description: 'Fond crème, nom centré en capitales, filets fins.',
    design: doc({
      page: { background: '#fbf7ee', margin: { top: 58, right: 26, bottom: 26, left: 26 } },
      elements: [
        T({ x: 26, y: 16, w: 158, h: 13, text: '{{nom}}', fontSize: 28, color: '#2f2a1f', fontFamily: 'cormorant', align: 'center', bold: true, uppercase: true, letterSpacing: 4 }),
        L({ x: 26, y: 33, w: 158, h: 0.25, fill: '#b8a67a' }),
        T({ x: 26, y: 36, w: 158, h: 6, text: '{{profession}}', fontSize: 10, color: '#7a6a45', fontFamily: 'cormorant', align: 'center', italic: true, letterSpacing: 1 }),
        L({ x: 26, y: 45, w: 158, h: 0.25, fill: '#b8a67a' }),
        T({ x: 26, y: 48, w: 158, h: 5, text: '{{telephone}}   ·   {{email}}   ·   {{ville}}', fontSize: 8, color: '#7a6a45', fontFamily: 'lato', align: 'center', letterSpacing: 0.5 }),
      ],
    }),
  },
  {
    id: 'cadre-violet',
    name: 'Cadre arrondi violet',
    description: 'Cadre coloré aux coins arrondis sur toutes les pages.',
    design: doc({
      page: { background: '#6d28d9', margin: { top: 56, right: 28, bottom: 28, left: 28 } },
      elements: [
        R({ x: 9, y: 9, w: 192, h: 279, fill: '#ffffff', radius: 8, repeat: 'all' }),
        T({ x: 28, y: 20, w: 154, h: 12, text: '{{nom}}', fontSize: 24, bold: true, color: '#5b21b6', fontFamily: 'nunito' }),
        T({ x: 28, y: 33, w: 154, h: 6, text: '{{profession}}', fontSize: 10, color: '#7c3aed', fontFamily: 'nunito', uppercase: true, letterSpacing: 2 }),
        L({ x: 28, y: 43, w: 154, h: 0.3, fill: '#ddd6fe' }),
      ],
    }),
  },
  {
    id: 'triangles-diagonaux',
    name: 'Triangles diagonaux',
    description: 'Coins en triangle marine et turquoise, nom centré.',
    design: doc({
      page: { background: '#ffffff', margin: { top: 62, right: 24, bottom: 24, left: 24 } },
      elements: [
        S('triangle-corner', { x: 0, y: 0, w: 70, h: 50, fill: '#1e3a8a' }),
        S('triangle-corner', { x: 0, y: 0, w: 48, h: 34, fill: '#38bdf8' }),
        S('triangle-corner-r', { x: 140, y: 0, w: 70, h: 50, fill: '#0f766e' }),
        S('triangle-corner-r', { x: 162, y: 0, w: 48, h: 34, fill: '#5eead4' }),
        T({ x: 40, y: 20, w: 130, h: 12, text: '{{nom}}', fontSize: 24, bold: true, color: '#0f172a', fontFamily: 'oswald', align: 'center', uppercase: true, letterSpacing: 3 }),
        T({ x: 40, y: 34, w: 130, h: 6, text: '{{profession}}', fontSize: 10, color: '#475569', fontFamily: 'oswald', align: 'center', uppercase: true, letterSpacing: 2 }),
        T({ x: 40, y: 45, w: 130, h: 6, text: '{{telephone}}  |  {{email}}', fontSize: 8.5, color: '#64748b', fontFamily: 'lato', align: 'center' }),
      ],
    }),
  },
  {
    id: 'etiquettes-grises',
    name: 'Étiquettes grises',
    description: 'Titres de rubriques dans des étiquettes arrondies grises.',
    design: doc({
      page: { background: '#ffffff', margin: { top: 92, right: 24, bottom: 24, left: 24 } },
      elements: [
        T({ x: 24, y: 16, w: 120, h: 12, text: '{{nom}}', fontSize: 24, bold: true, color: '#111827', fontFamily: 'inter' }),
        T({ x: 24, y: 29, w: 120, h: 6, text: '{{profession}}', fontSize: 10, color: '#6b7280', fontFamily: 'inter' }),
        R({ x: 24, y: 42, w: 40, h: 8, fill: '#e5e7eb', radius: 4 }),
        T({ x: 24, y: 43.4, w: 40, h: 6, text: 'Contact', fontSize: 9, bold: true, color: '#374151', align: 'center', fontFamily: 'inter', uppercase: true, letterSpacing: 1 }),
        T({ x: 24, y: 54, w: 90, h: 20, text: '{{contacts}}', fontSize: 8.5, color: '#4b5563', lineHeight: 1.55, fontFamily: 'inter' }),
        R({ x: 120, y: 42, w: 66, h: 8, fill: '#e5e7eb', radius: 4 }),
        T({ x: 120, y: 43.4, w: 66, h: 6, text: 'Candidature', fontSize: 9, bold: true, color: '#374151', align: 'center', fontFamily: 'inter', uppercase: true, letterSpacing: 1 }),
        L({ x: 24, y: 80, w: 162, h: 0.3, fill: '#d1d5db' }),
      ],
    }),
  },
  {
    id: 'vagues-bleues',
    name: 'Vagues bleues — haut et bas',
    description: 'Vague en en-tête, vague en pied avec icônes de contact.',
    design: doc({
      page: { background: '#ffffff', margin: { top: 58, right: 24, bottom: 36, left: 24 } },
      elements: [
        S('wave-s', { x: 0, y: 0, w: 210, h: 44, fill: '#bfdbfe' }),
        S('wave-top', { x: 0, y: 0, w: 210, h: 38, fill: '#2563eb' }),
        T({ x: 24, y: 12, w: 120, h: 12, text: '{{nom}}', fontSize: 25, bold: true, color: '#ffffff', fontFamily: 'worksans' }),
        T({ x: 24, y: 25, w: 120, h: 6, text: '{{profession}}', fontSize: 10.5, color: '#dbeafe', fontFamily: 'worksans' }),
        S('wave-s-bottom', { x: 0, y: 264, w: 210, h: 33, fill: '#bfdbfe', repeat: 'all' }),
        S('wave-bottom', { x: 0, y: 270, w: 210, h: 27, fill: '#2563eb', repeat: 'all' }),
        I('i-geo-alt-fill', { x: 24, y: 285, fill: '#ffffff', repeat: 'all' }),
        T({ x: 31, y: 284.5, w: 45, h: 6, text: '{{ville}}', fontSize: 8.5, color: '#ffffff', fontFamily: 'lato', repeat: 'all' }),
        I('i-telephone-fill', { x: 80, y: 285, fill: '#ffffff', repeat: 'all' }),
        T({ x: 87, y: 284.5, w: 45, h: 6, text: '{{telephone}}', fontSize: 8.5, color: '#ffffff', fontFamily: 'lato', repeat: 'all' }),
        I('i-envelope-fill', { x: 134, y: 285, fill: '#ffffff', repeat: 'all' }),
        T({ x: 141, y: 284.5, w: 50, h: 6, text: '{{email}}', fontSize: 8.5, color: '#ffffff', fontFamily: 'lato', repeat: 'all' }),
      ],
    }),
  },
  {
    id: 'contact-icones',
    name: 'Coordonnées à icônes',
    description: 'Nom à gauche, bloc de coordonnées avec icônes à droite.',
    design: doc({
      page: { background: '#ffffff', margin: { top: 62, right: 24, bottom: 24, left: 24 } },
      elements: [
        R({ x: 0, y: 0, w: 8, h: 297, fill: '#0f766e', repeat: 'all' }),
        T({ x: 24, y: 18, w: 100, h: 12, text: '{{nom}}', fontSize: 25, bold: true, color: '#134e4a', fontFamily: 'merriweather' }),
        T({ x: 24, y: 32, w: 100, h: 7, text: '{{profession}}', fontSize: 10.5, color: '#0f766e', fontFamily: 'lato', uppercase: true, letterSpacing: 2 }),
        L({ x: 24, y: 44, w: 24, h: 1, fill: '#f59e0b' }),
        ...contactRow('i-geo-alt-fill', '{{adresse}}', 126, 16, 46, '#334155', '#0f766e'),
        ...contactRow('i-telephone-fill', '{{telephone}}', 126, 25, 46, '#334155', '#0f766e'),
        ...contactRow('i-envelope-fill', '{{email}}', 126, 34, 46, '#334155', '#0f766e'),
      ],
    }),
  },
  {
    id: 'manuscrit-signature',
    name: 'Manuscrit et signature',
    description: 'Nom en écriture manuscrite et signature en bas à droite.',
    design: doc({
      page: { background: '#ffffff', margin: { top: 58, right: 26, bottom: 48, left: 26 } },
      elements: [
        T({ x: 26, y: 14, w: 158, h: 18, text: '{{nom}}', fontSize: 34, color: '#9d174d', fontFamily: 'greatvibes', align: 'center' }),
        L({ x: 70, y: 36, w: 70, h: 0.3, fill: '#f9a8d4' }),
        T({ x: 26, y: 39, w: 158, h: 6, text: '{{profession}}', fontSize: 9, color: '#6b7280', fontFamily: 'raleway', align: 'center', uppercase: true, letterSpacing: 3 }),
        T({ x: 26, y: 47, w: 158, h: 5, text: '{{telephone}}  ·  {{email}}', fontSize: 8, color: '#9ca3af', fontFamily: 'lato', align: 'center' }),
        newElement('signature', { x: 130, y: 262, w: 56, h: 20, repeat: 'first' }),
      ],
    }),
  },
  {
    id: 'sidebar-photo',
    name: 'Colonne marine avec photo',
    description: 'Colonne foncée sur toutes les pages : photo, icônes et coordonnées.',
    design: doc({
      page: { background: '#ffffff', margin: { top: 28, right: 22, bottom: 24, left: 78 } },
      elements: [
        R({ x: 0, y: 0, w: 64, h: 297, fill: '#1e2a52', repeat: 'all' }),
        P({ x: 14, y: 16, w: 36, h: 36, mask: 'circle', stroke: '#f9a8d4', strokeWidth: 1.2 }),
        T({ x: 8, y: 58, w: 48, h: 16, text: '{{nom}}', fontSize: 14, bold: true, color: '#ffffff', fontFamily: 'montserrat', align: 'center', lineHeight: 1.2 }),
        T({ x: 8, y: 76, w: 48, h: 10, text: '{{profession}}', fontSize: 7.5, color: '#f9a8d4', fontFamily: 'montserrat', align: 'center', uppercase: true, letterSpacing: 1.5 }),
        L({ x: 22, y: 92, w: 20, h: 0.6, fill: '#f9a8d4' }),
        I('i-geo-alt-fill', { x: 8, y: 100.5, fill: '#f9a8d4' }),
        T({ x: 16, y: 100, w: 42, h: 10, text: '{{adresse}}', fontSize: 7.5, color: '#e2e8f0', fontFamily: 'lato' }),
        I('i-telephone-fill', { x: 8, y: 114.5, fill: '#f9a8d4' }),
        T({ x: 16, y: 114, w: 42, h: 6, text: '{{telephone}}', fontSize: 7.5, color: '#e2e8f0', fontFamily: 'lato' }),
        I('i-envelope-fill', { x: 8, y: 124.5, fill: '#f9a8d4' }),
        T({ x: 16, y: 124, w: 42, h: 10, text: '{{email}}', fontSize: 7.5, color: '#e2e8f0', fontFamily: 'lato' }),
      ],
    }),
  },
  {
    id: 'etoile-or',
    name: 'Prestige noir et or',
    description: 'Bandeau noir, étoile dorée, titres en Bebas Neue.',
    design: doc({
      page: { background: '#ffffff', margin: { top: 58, right: 24, bottom: 28, left: 24 } },
      elements: [
        R({ x: 0, y: 0, w: 210, h: 42, fill: '#0b0b0f' }),
        R({ x: 0, y: 42, w: 210, h: 1.6, fill: '#c9a24a' }),
        S('star', { x: 24, y: 12, w: 14, h: 14, fill: '#c9a24a' }),
        T({ x: 44, y: 10, w: 120, h: 14, text: '{{nom}}', fontSize: 30, color: '#ffffff', fontFamily: 'bebas', letterSpacing: 3 }),
        T({ x: 44, y: 25, w: 120, h: 6, text: '{{profession}}', fontSize: 9.5, color: '#c9a24a', fontFamily: 'montserrat', uppercase: true, letterSpacing: 3 }),
        T({ x: 130, y: 12, w: 56, h: 22, text: '{{contacts}}', fontSize: 7.5, color: '#d1d5db', align: 'right', fontFamily: 'lato', lineHeight: 1.55 }),
        R({ x: 0, y: 289, w: 210, h: 8, fill: '#0b0b0f', repeat: 'all' }),
      ],
    }),
  },
]

