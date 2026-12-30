import { fr, type Messages } from './fr'
import { en } from './en'

export type LangCode = 'fr' | 'en'
export const SUPPORTED_LANGS: LangCode[] = ['fr', 'en']
export const DEFAULT_LANG: LangCode = 'fr'

export const MESSAGES: Record<LangCode, Messages> = { fr, en }

/** Locale BCP-47 utilisée pour les dates, nombres et monnaies (Intl). */
export const LOCALES: Record<LangCode, string> = { fr: 'fr-FR', en: 'en-GB' }

export function isLang(value: unknown): value is LangCode {
  return typeof value === 'string' && (SUPPORTED_LANGS as string[]).includes(value)
}

/** Remplace {nom} par sa valeur : format('© {year}', { year: 2026 }) → '© 2026'. */
export function format(template: string, vars: Record<string, string | number> = {}): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => (key in vars ? String(vars[key]) : `{${key}}`))
}

/** Langue de départ : choix mémorisé, sinon langue du navigateur (en/fr), sinon français. */
export function detectInitialLang(stored: unknown): LangCode {
  if (isLang(stored)) return stored
  const nav = typeof navigator !== 'undefined' ? navigator.language?.slice(0, 2).toLowerCase() : ''
  return isLang(nav) ? nav : DEFAULT_LANG
}

export type { Messages }
