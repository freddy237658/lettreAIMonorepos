/** Pager — boutons « précédent / suivant » pour les listes paginées de l'administration. */
export function Pager({ page, lastPage, onChange }: { page: number; lastPage: number; onChange: (p: number) => void }) {
  if (lastPage <= 1) return null
  return (
    <div className="mt-4 flex items-center justify-center gap-3 text-xs text-slate-500">
      <button type="button" disabled={page <= 1} onClick={() => onChange(page - 1)} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold disabled:opacity-40">
        ← Précédent
      </button>
      <span>
        Page {page} / {lastPage}
      </span>
      <button type="button" disabled={page >= lastPage} onClick={() => onChange(page + 1)} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold disabled:opacity-40">
        Suivant →
      </button>
    </div>
  )
}
