import type { LangCode } from '@/i18n'

export interface Language {
  /** Code ISO utilisé comme `lang` et comme identifiant de drapeau */
  code: LangCode
  /** Nom de la langue, écrit dans sa propre langue (toujours lisible, quelle que soit la langue active) */
  label: string
}

/** Langues réellement prises en charge. Pour en ajouter une : un dictionnaire dans src/i18n + une ligne ici. */
export const LANGUAGES: Language[] = [
  { code: 'fr', label: 'Français' },
  { code: 'en', label: 'English' },
]

export const DEFAULT_LANGUAGE = LANGUAGES[0]
