/**
 * Modèles de départ de l'éditeur (comme les « templates » de Canva) : l'admin en choisit un puis le retouche.
 * Chaque preset est un DesignDoc complet, donc rendu à l'identique à l'écran et dans le PDF.
 */
import { emptyDesign, newElement, type DesignDoc, type DesignElement } from '@/types/design'

export interface DesignPreset {
  id: string
  name: string
  description: string
  design: DesignDoc
}

const T = (patch: Partial<DesignElement>) => newElement('text', { h: 8, ...patch })
const R = (patch: Partial<DesignElement>) => newElement('rect', patch)
const E = (patch: Partial<DesignElement>) => newElement('ellipse', patch)
const L = (patch: Partial<DesignElement>) => newElement('line', patch)

function doc(partial: Partial<DesignDoc> & { elements: DesignElement[] }): DesignDoc {
  const base = emptyDesign()
  return { ...base, ...partial, page: { ...base.page, ...(partial.page ?? {}) } }
}

const BASE_PRESETS: DesignPreset[] = [
  {
    id: 'blank',
    name: 'Page blanche',
    description: 'Partez de zéro et placez vos propres éléments.',
    design: doc({ elements: [] }),
  },
  {
    id: 'bandeau-moderne',
    name: 'Bandeau moderne',
    description: 'Grand bandeau coloré avec nom et coordonnées.',
    design: doc({
      page: { background: '#ffffff', margin: { top: 56, right: 22, bottom: 22, left: 22 } },
      elements: [
        R({ x: 0, y: 0, w: 210, h: 40, fill: '#4f46e5' }),
        R({ x: 0, y: 40, w: 210, h: 2.5, fill: '#f59e0b' }),
        T({ x: 22, y: 12, w: 110, h: 11, text: '{{nom}}', fontSize: 22, bold: true, color: '#ffffff' }),
        T({ x: 22, y: 24, w: 110, h: 7, text: '{{profession}}', fontSize: 10.5, color: '#e0e7ff' }),
        T({ x: 128, y: 10, w: 60, h: 24, text: '{{contacts}}', fontSize: 8, align: 'right', color: '#ffffff', lineHeight: 1.5 }),
      ],
    }),
  },
  {
    id: 'classique-centre',
    name: 'Classique centré',
    description: 'En-tête centré, sobre et professionnel.',
    design: doc({
      page: { background: '#ffffff', margin: { top: 58, right: 24, bottom: 22, left: 24 } },
      elements: [
        T({ x: 20, y: 14, w: 170, h: 12, text: '{{nom}}', fontSize: 24, bold: true, uppercase: true, letterSpacing: 3, align: 'center', color: '#1e293b' }),
        T({ x: 20, y: 27, w: 170, h: 6, text: '{{profession}}', fontSize: 9, uppercase: true, letterSpacing: 2, align: 'center', color: '#64748b' }),
        L({ x: 85, y: 37, w: 40, h: 0.8, fill: '#7c3aed' }),
        T({ x: 20, y: 41, w: 170, h: 6, text: '{{telephone}}   ·   {{email}}', fontSize: 8.5, align: 'center', color: '#64748b' }),
        L({ x: 24, y: 50, w: 162, h: 0.3, fill: '#cbd5e1' }),
      ],
    }),
  },
  {
    id: 'barre-laterale',
    name: 'Barre latérale',
    description: 'Colonne colorée à gauche, répétée sur toutes les pages.',
    design: doc({
      page: { background: '#ffffff', margin: { top: 26, right: 20, bottom: 22, left: 76 } },
      elements: [
        R({ x: 0, y: 0, w: 62, h: 297, fill: '#eef2ff', repeat: 'all' }),
        R({ x: 62, y: 0, w: 1.2, h: 297, fill: '#4f46e5', repeat: 'all' }),
        T({ x: 9, y: 22, w: 46, h: 20, text: '{{nom}}', fontSize: 15, bold: true, color: '#3730a3', lineHeight: 1.2 }),
        T({ x: 9, y: 44, w: 46, h: 8, text: '{{profession}}', fontSize: 8, uppercase: true, letterSpacing: 1, color: '#6b7280' }),
        L({ x: 9, y: 56, w: 14, h: 0.8, fill: '#f59e0b' }),
        T({ x: 9, y: 62, w: 46, h: 30, text: '{{contacts}}', fontSize: 8, color: '#374151', lineHeight: 1.6 }),
      ],
    }),
  },
  {
    id: 'minimal',
    name: 'Minimal',
    description: 'Nom et coordonnées discrets, beaucoup d’air.',
    design: doc({
      page: { background: '#ffffff', margin: { top: 50, right: 24, bottom: 22, left: 24 } },
      elements: [
        T({ x: 24, y: 16, w: 100, h: 8, text: '{{nom}}', fontSize: 15, bold: true, color: '#111827' }),
        T({ x: 24, y: 25, w: 100, h: 14, text: '{{telephone}}\n{{email}}', fontSize: 8.5, color: '#6b7280', lineHeight: 1.5 }),
        L({ x: 24, y: 42, w: 20, h: 0.8, fill: '#111827' }),
      ],
    }),
  },
  {
    id: 'elegant-cadre',
    name: 'Élégant avec cadre',
    description: 'Cadre fin doré sur chaque page, police à empattements.',
    design: doc({
      fontFamily: 'serif',
      page: { background: '#fffdf8', margin: { top: 56, right: 28, bottom: 28, left: 28 } },
      elements: [
        R({ x: 8, y: 8, w: 194, h: 281, fill: 'none', stroke: '#b8923a', strokeWidth: 0.7, repeat: 'all' }),
        R({ x: 11, y: 11, w: 188, h: 275, fill: 'none', stroke: '#d9c28f', strokeWidth: 0.3, repeat: 'all' }),
        T({ x: 28, y: 20, w: 154, h: 12, text: '{{nom}}', fontSize: 24, align: 'center', color: '#3b2f1a', letterSpacing: 1 }),
        L({ x: 90, y: 34, w: 30, h: 0.5, fill: '#b8923a' }),
        T({ x: 28, y: 38, w: 154, h: 6, text: '{{profession}}', fontSize: 9.5, italic: true, align: 'center', color: '#7a6a45' }),
      ],
    }),
  },
  {
    id: 'creatif-cercles',
    name: 'Créatif — cercles',
    description: 'Formes arrondies colorées dans les coins.',
    design: doc({
      page: { background: '#ffffff', margin: { top: 56, right: 22, bottom: 24, left: 22 } },
      elements: [
        E({ x: 140, y: -32, w: 100, h: 100, fill: '#6366f1', opacity: 0.16 }),
        E({ x: 168, y: 6, w: 28, h: 28, fill: '#f59e0b', opacity: 0.9 }),
        E({ x: -30, y: 262, w: 80, h: 80, fill: '#8b5cf6', opacity: 0.14, repeat: 'all' }),
        T({ x: 22, y: 16, w: 120, h: 11, text: '{{nom}}', fontSize: 22, bold: true, color: '#312e81' }),
        T({ x: 22, y: 28, w: 120, h: 7, text: '{{profession}}', fontSize: 10, color: '#6366f1' }),
        T({ x: 22, y: 38, w: 120, h: 6, text: '{{telephone}}  ·  {{email}}', fontSize: 8, color: '#6b7280' }),
      ],
    }),
  },
  {
    id: 'corporate-pied',
    name: 'Corporate — pied de page',
    description: 'En-tête sobre et bande de coordonnées en bas de chaque page.',
    design: doc({
      page: { background: '#ffffff', margin: { top: 50, right: 22, bottom: 30, left: 22 } },
      elements: [
        R({ x: 0, y: 0, w: 210, h: 6, fill: '#0f172a' }),
        T({ x: 22, y: 16, w: 110, h: 10, text: '{{nom}}', fontSize: 19, bold: true, color: '#0f172a' }),
        T({ x: 22, y: 27, w: 110, h: 6, text: '{{profession}}', fontSize: 9.5, color: '#475569' }),
        R({ x: 0, y: 281, w: 210, h: 16, fill: '#0f172a', repeat: 'all' }),
        T({ x: 10, y: 286, w: 190, h: 6, text: '{{adresse}}, {{ville}}   |   {{telephone}}   |   {{email}}', fontSize: 8, align: 'center', color: '#e2e8f0', repeat: 'all' }),
      ],
    }),
  },
  {
    id: 'double-bandeau',
    name: 'Double bandeau',
    description: 'Fines bandes en haut et en bas, nom accentué.',
    design: doc({
      page: { background: '#ffffff', margin: { top: 52, right: 22, bottom: 26, left: 22 } },
      elements: [
        R({ x: 0, y: 0, w: 210, h: 8, fill: '#0d9488' }),
        R({ x: 0, y: 289, w: 210, h: 8, fill: '#0d9488', repeat: 'all' }),
        R({ x: 22, y: 17, w: 2.5, h: 18, fill: '#f59e0b' }),
        T({ x: 29, y: 16, w: 120, h: 11, text: '{{nom}}', fontSize: 21, bold: true, color: '#134e4a' }),
        T({ x: 29, y: 28, w: 120, h: 7, text: '{{profession}}', fontSize: 10, color: '#0d9488' }),
        T({ x: 130, y: 16, w: 58, h: 22, text: '{{contacts}}', fontSize: 7.5, align: 'right', color: '#475569', lineHeight: 1.55 }),
      ],
    }),
  },
]

import { PRO_PRESETS } from './designPresetsPro'

export const DESIGN_PRESETS: DesignPreset[] = [...BASE_PRESETS, ...PRO_PRESETS]
