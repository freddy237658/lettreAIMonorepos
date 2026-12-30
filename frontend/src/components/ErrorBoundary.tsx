import { Component, type ErrorInfo, type ReactNode } from 'react'
import { MESSAGES, detectInitialLang } from '@/i18n'
import { readStore } from '@/services/storage'

/**
 * ErrorBoundary — filet de sécurité contre la « page blanche ».
 *
 * Sans lui, une erreur d'affichage dans n'importe quel composant fait disparaître TOUTE l'application
 * (React démonte l'arbre). Ici on affiche un message clair avec deux boutons de secours.
 *
 * Il est placé tout en haut de l'arbre, donc il ne peut pas utiliser LanguageContext (pas encore monté) :
 * on relit directement la langue enregistrée.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Visible dans la console du navigateur (F12) pour le diagnostic.
    console.error('Erreur d’affichage :', error, info.componentStack)
  }

  render() {
    if (!this.state.failed) return this.props.children

    const t = MESSAGES[detectInitialLang(readStore<unknown>('language', null))].errorBoundary
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#f7f7fb] px-4 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-2xl text-rose-500">
          <i className="bi bi-exclamation-triangle-fill" aria-hidden />
        </span>
        <h1 className="mt-5 text-xl font-extrabold text-slate-900">{t.title}</h1>
        <p className="mt-2 max-w-md text-sm text-slate-500">{t.text}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={() => window.location.reload()} className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">
            {t.reload}
          </button>
          <a href="/" className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            {t.home}
          </a>
        </div>
      </div>
    )
  }
}
