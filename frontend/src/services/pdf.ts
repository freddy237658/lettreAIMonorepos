/**
 * pdf.ts — récupération du PDF d'une lettre.
 * La route GET /letters/{id}/pdf est protégée : on ne peut pas simplement mettre
 * son URL dans <a href>, car le navigateur n'enverrait pas l'en-tête Authorization.
 * On télécharge donc le fichier avec fetch (jeton inclus) → Blob → URL temporaire.
 */
import { api } from '@/services/api'

export function fetchLetterPdf(letterId: string): Promise<Blob> {
  return api.blob(`/letters/${letterId}/pdf`, { inline: 1 })
}

/** Ouvre le PDF dans un nouvel onglet (aperçu). */
export async function previewLetterPdf(letterId: string) {
  const blob = await fetchLetterPdf(letterId)
  const url = URL.createObjectURL(blob)
  window.open(url, '_blank', 'noopener')
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

/** Déclenche l'enregistrement du PDF sur l'ordinateur. */
export async function downloadLetterPdf(letterId: string, title: string) {
  const blob = await fetchLetterPdf(letterId)
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${title.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'lettre'}.pdf`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
