import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { DEFAULT_LANGUAGE, LANGUAGES, type Language } from '@/data/languages'
import { LOCALES, MESSAGES, detectInitialLang, format, isLang, type LangCode, type Messages } from '@/i18n'
import { readStore, writeStore } from '@/services/storage'

interface LanguageContextValue {
  language: Language
  setLanguage: (code: string) => void
  /** Tous les textes de l'interface dans la langue active, typés : m.nav.home, m.home.hero.badge… */
  m: Messages
  /** Locale pour Intl / toLocaleDateString (ex. « fr-FR »). */
  locale: string
  /** Interpolation : f(m.footer.rights, { year: 2026 }). */
  f: typeof format
}

const LanguageContext = createContext<LanguageContextValue | null>(null)

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [code, setCode] = useState<LangCode>(() => detectInitialLang(readStore<unknown>('language', null)))

  useEffect(() => {
    writeStore('language', code)
    document.documentElement.lang = code // lu par les lecteurs d'écran, le navigateur et le client API (Accept-Language)
  }, [code])

  const setLanguage = useCallback((next: string) => {
    if (isLang(next)) setCode(next)
  }, [])

  const value = useMemo<LanguageContextValue>(
    () => ({
      language: LANGUAGES.find((l) => l.code === code) ?? DEFAULT_LANGUAGE,
      setLanguage,
      m: MESSAGES[code],
      locale: LOCALES[code],
      f: format,
    }),
    [code, setLanguage],
  )

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLanguage() {
  const ctx = useContext(LanguageContext)
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider')
  return ctx
}

/** Raccourci : const m = useMessages() */
export function useMessages() {
  return useLanguage().m
}
