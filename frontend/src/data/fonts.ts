/**
 * Catalogue des polices de l'éditeur (SIL OFL) — MIROIR de backend/resources/fonts/manifest.json
 * (un test PHP vérifie que les deux listes sont identiques). Le design ne stocke que la clé (« lora »).
 * Les fichiers de police sont chargés depuis les paquets @fontsource (sous-ensemble latin : accents français inclus).
*/
import '@fontsource/montserrat/latin-400.css'
import '@fontsource/montserrat/latin-700.css'
import '@fontsource/montserrat/latin-400-italic.css'
import '@fontsource/poppins/latin-400.css'
import '@fontsource/poppins/latin-700.css'
import '@fontsource/poppins/latin-400-italic.css'
import '@fontsource/raleway/latin-400.css'
import '@fontsource/raleway/latin-700.css'
import '@fontsource/raleway/latin-400-italic.css'
import '@fontsource/lato/latin-400.css'
import '@fontsource/lato/latin-700.css'
import '@fontsource/lato/latin-400-italic.css'
import '@fontsource/open-sans/latin-400.css'
import '@fontsource/open-sans/latin-700.css'
import '@fontsource/open-sans/latin-400-italic.css'
import '@fontsource/roboto/latin-400.css'
import '@fontsource/roboto/latin-700.css'
import '@fontsource/roboto/latin-400-italic.css'
import '@fontsource/nunito/latin-400.css'
import '@fontsource/nunito/latin-700.css'
import '@fontsource/nunito/latin-400-italic.css'
import '@fontsource/work-sans/latin-400.css'
import '@fontsource/work-sans/latin-700.css'
import '@fontsource/work-sans/latin-400-italic.css'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-700.css'
import '@fontsource/inter/latin-400-italic.css'
import '@fontsource/playfair-display/latin-400.css'
import '@fontsource/playfair-display/latin-700.css'
import '@fontsource/playfair-display/latin-400-italic.css'
import '@fontsource/merriweather/latin-400.css'
import '@fontsource/merriweather/latin-700.css'
import '@fontsource/merriweather/latin-400-italic.css'
import '@fontsource/lora/latin-400.css'
import '@fontsource/lora/latin-700.css'
import '@fontsource/lora/latin-400-italic.css'
import '@fontsource/cormorant-garamond/latin-400.css'
import '@fontsource/cormorant-garamond/latin-700.css'
import '@fontsource/cormorant-garamond/latin-400-italic.css'
import '@fontsource/libre-baskerville/latin-400.css'
import '@fontsource/libre-baskerville/latin-700.css'
import '@fontsource/libre-baskerville/latin-400-italic.css'
import '@fontsource/oswald/latin-400.css'
import '@fontsource/oswald/latin-700.css'
import '@fontsource/bebas-neue/latin-400.css'
import '@fontsource/dancing-script/latin-400.css'
import '@fontsource/dancing-script/latin-700.css'
import '@fontsource/great-vibes/latin-400.css'

export type FontGroup = 'sans' | 'serif' | 'titre' | 'script'
export interface FontDef { key: string; label: string; group: FontGroup; bold: boolean; italic: boolean }
export const FONT_GROUPS: { id: FontGroup; label: string }[] = [
  { id: 'sans', label: 'Sans empattement' },
  { id: 'serif', label: 'Avec empattements' },
  { id: 'titre', label: 'Titres' },
  { id: 'script', label: 'Écriture manuscrite' },
]
export const FONTS: FontDef[] = [
  { key: 'montserrat', label: 'Montserrat', group: 'sans', bold: true, italic: true },
  { key: 'poppins', label: 'Poppins', group: 'sans', bold: true, italic: true },
  { key: 'raleway', label: 'Raleway', group: 'sans', bold: true, italic: true },
  { key: 'lato', label: 'Lato', group: 'sans', bold: true, italic: true },
  { key: 'opensans', label: 'Open Sans', group: 'sans', bold: true, italic: true },
  { key: 'roboto', label: 'Roboto', group: 'sans', bold: true, italic: true },
  { key: 'nunito', label: 'Nunito', group: 'sans', bold: true, italic: true },
  { key: 'worksans', label: 'Work Sans', group: 'sans', bold: true, italic: true },
  { key: 'inter', label: 'Inter', group: 'sans', bold: true, italic: true },
  { key: 'playfair', label: 'Playfair Display', group: 'serif', bold: true, italic: true },
  { key: 'merriweather', label: 'Merriweather', group: 'serif', bold: true, italic: true },
  { key: 'lora', label: 'Lora', group: 'serif', bold: true, italic: true },
  { key: 'cormorant', label: 'Cormorant Garamond', group: 'serif', bold: true, italic: true },
  { key: 'baskerville', label: 'Libre Baskerville', group: 'serif', bold: true, italic: true },
  { key: 'oswald', label: 'Oswald', group: 'titre', bold: true, italic: false },
  { key: 'bebas', label: 'Bebas Neue', group: 'titre', bold: false, italic: false },
  { key: 'dancing', label: 'Dancing Script', group: 'script', bold: true, italic: false },
  { key: 'greatvibes', label: 'Great Vibes', group: 'script', bold: false, italic: false },
]

const BY_KEY = new Map(FONTS.map((f) => [f.key, f]))
export const isCatalogFont = (key?: string): boolean => !!key && BY_KEY.has(key)
export const fontLabel = (key?: string): string => BY_KEY.get(key ?? '')?.label ?? ''

/** Valeur CSS `font-family` d'une clé du catalogue (les polices @fontsource portent leur nom affiché). */
export const fontStack = (key: string): string => {
  const f = BY_KEY.get(key)
  if (!f) return 'inherit'
  const fallback = f.group === 'serif' ? 'Georgia, serif' : f.group === 'script' ? 'cursive' : 'sans-serif'
  return `'${f.label}', ${fallback}`
}
