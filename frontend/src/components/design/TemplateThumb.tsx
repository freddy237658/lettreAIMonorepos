import type { Template } from '@/types'
import { hasCanvas } from '@/types/design'
import { DesignCanvas } from './DesignCanvas'

/**
 * Aperçu d'un modèle pour les utilisateurs. Un modèle créé dans l'éditeur affiche son vrai design
 * (avec des informations d'exemple) ; un ancien modèle garde la feuille générique grise.
 */
export function TemplateThumb({ template, showBody = true, className = '' }: { template: Template; showBody?: boolean; className?: string }) {
  if (hasCanvas(template.design)) {
    return <DesignCanvas design={template.design} showBody={showBody} className={`paper-shadow ${className}`} />
  }
  return (
    <div className={`rounded-md bg-white paper-shadow ${className}`} style={{ aspectRatio: '210 / 297' }}>
      <div className="space-y-1.5 p-[8%]">
        <div className="h-1.5 w-4/5 rounded bg-slate-100" />
        <div className="h-1.5 w-full rounded bg-slate-100" />
        <div className="h-1.5 w-3/5 rounded bg-slate-100" />
        <div className="mt-3 h-1.5 w-full rounded bg-slate-100" />
        <div className="h-1.5 w-4/5 rounded bg-slate-100" />
      </div>
    </div>
  )
}
