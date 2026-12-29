import type { ReactNode } from 'react'

const inputCls = 'w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100'

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="border-b border-slate-100 px-4 py-3.5 last:border-0">
      <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wide text-slate-400">{title}</p>
      <div className="space-y-2.5">{children}</div>
    </div>
  )
}

export function Row({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-2">{children}</div>
}

export function NumField({ label, value, onChange, min, max, step = 1 }: { label: string; value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] font-medium text-slate-500">{label}</span>
      <input
        type="number"
        value={Number.isFinite(value) ? Math.round(value * 100) / 100 : 0}
        min={min}
        max={max}
        step={step}
        onChange={(e) => {
          const n = parseFloat(e.target.value)
          if (!Number.isNaN(n)) onChange(n)
        }}
        className={inputCls}
      />
    </label>
  )
}

/** Sélecteur de couleur : pastille native + code hexadécimal + (optionnel) bouton « aucun ». */
export function ColorField({ label, value, onChange, allowNone }: { label: string; value: string; onChange: (v: string) => void; allowNone?: boolean }) {
  const isNone = value === 'none'
  return (
    <div>
      <span className="mb-1 block text-[11px] font-medium text-slate-500">{label}</span>
      <div className="flex items-center gap-1.5">
        <input type="color" value={isNone ? '#ffffff' : value} onChange={(e) => onChange(e.target.value)} className="h-8 w-9 shrink-0 cursor-pointer rounded-lg border border-slate-200 bg-white p-0.5" aria-label={label} />
        <input
          value={isNone ? 'aucun' : value}
          onChange={(e) => {
            const v = e.target.value.trim()
            if (/^#[0-9a-fA-F]{6}$/.test(v)) onChange(v.toLowerCase())
          }}
          className={inputCls}
          aria-label={`${label} (code hexadécimal)`}
        />
        {allowNone && (
          <button type="button" onClick={() => onChange(isNone ? '#4f46e5' : 'none')} title={isNone ? 'Ajouter une couleur' : 'Aucune couleur'} className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-xs ${isNone ? 'border-indigo-300 bg-indigo-50 text-indigo-600' : 'border-slate-200 text-slate-400 hover:text-slate-700'}`}>
            <i className="bi bi-slash-circle" aria-hidden />
          </button>
        )}
      </div>
    </div>
  )
}

export function ToggleBtn({ active, onClick, children, title }: { active: boolean; onClick: () => void; children: ReactNode; title: string }) {
  return (
    <button type="button" title={title} aria-pressed={active} onClick={onClick} className={`flex h-8 w-8 items-center justify-center rounded-lg border text-sm transition ${active ? 'border-indigo-300 bg-indigo-50 text-indigo-700' : 'border-slate-200 text-slate-500 hover:bg-slate-50'}`}>
      {children}
    </button>
  )
}

export const selectCls = inputCls
