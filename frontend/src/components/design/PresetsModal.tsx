import { DESIGN_PRESETS, type DesignPreset } from '@/data/designPresets'
import { DesignCanvas } from './DesignCanvas'

/** Galerie des modèles de départ (comme Canva) : un clic remplace le design courant. */
export function PresetsModal({ open, onClose, onPick, hasContent }: { open: boolean; onClose: () => void; onPick: (p: DesignPreset) => void; hasContent: boolean }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Choisir un modèle de départ">
      <div className="absolute inset-0 bg-slate-900/50" onClick={onClose} />
      <div className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">Choisir un modèle de départ</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Tous les éléments restent modifiables ensuite.{hasContent && <strong className="text-rose-600"> Attention : cela remplace votre design actuel (vous pourrez annuler avec Ctrl+Z).</strong>}
            </p>
          </div>
          <button type="button" onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100" aria-label="Fermer">
            <i className="bi bi-x-lg" aria-hidden />
          </button>
        </div>
        <div className="grid flex-1 grid-cols-2 gap-4 overflow-y-auto p-6 sm:grid-cols-3 lg:grid-cols-4">
          {DESIGN_PRESETS.map((p) => (
            <button key={p.id} type="button" onClick={() => onPick(p)} className="group text-left">
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2 transition group-hover:border-indigo-400 group-hover:shadow-lg">
                <DesignCanvas design={p.design} showBody={p.design.elements.length > 0} className="paper-shadow" />
              </div>
              <p className="mt-2 text-sm font-semibold text-slate-800">{p.name}</p>
              <p className="text-xs text-slate-500">{p.description}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
