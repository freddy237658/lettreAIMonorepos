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

export const PALETTE = ['#111827', '#475569', '#94a3b8', '#ffffff', '#ef4444', '#f97316', '#f59e0b', '#84cc16', '#10b981', '#06b6d4', '#3b82f6', '#4f46e5', '#7c3aed', '#d946ef', '#ec4899', '#1e3a8a', '#0f766e', '#7f1d1d', '#fdf2f8', '#fffaf0', '#ede9fe', '#e0f2fe']

/** Couleurs récemment choisies (mémoire de la session, partagée par tous les sélecteurs). */
const recent: string[] = []
const remember = (c: string) => {
  const i = recent.indexOf(c)
  if (i >= 0) recent.splice(i, 1)
  recent.unshift(c)
  if (recent.length > 8) recent.pop()
}

const Swatch = ({ color, active, onPick }: { color: string; active: boolean; onPick: (c: string) => void }) => (
  <button type="button" title={color} aria-label={`Couleur ${color}`} onClick={() => onPick(color)} className={`h-5 w-5 rounded-md border ${active ? 'ring-2 ring-indigo-500 ring-offset-1' : 'border-slate-300 hover:scale-110'}`} style={{ backgroundColor: color }} />
)

/** Sélecteur de couleur : pastille native + code hexadécimal + palette + couleurs du design + récentes + (optionnel) « aucun ». */
export function ColorField({ label, value, onChange, allowNone, suggestions = [] }: { label: string; value: string; onChange: (v: string) => void; allowNone?: boolean; suggestions?: string[] }) {
  const isNone = value === 'none'
  const pick = (c: string) => {
    remember(c)
    onChange(c)
  }
  const used = suggestions.filter((c) => !PALETTE.includes(c)).slice(0, 8)
  return (
    <div>
      <span className="mb-1 block text-[11px] font-medium text-slate-500">{label}</span>
      <div className="flex items-center gap-1.5">
        <input type="color" value={isNone ? '#ffffff' : value} onChange={(e) => pick(e.target.value)} className="h-8 w-9 shrink-0 cursor-pointer rounded-lg border border-slate-200 bg-white p-0.5" aria-label={label} />
        <input
          value={isNone ? 'aucun' : value}
          onChange={(e) => {
            const v = e.target.value.trim()
            if (/^#[0-9a-fA-F]{6}$/.test(v)) pick(v.toLowerCase())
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
      <div className="mt-1.5 flex flex-wrap gap-1">
        {PALETTE.map((c) => (
          <Swatch key={c} color={c} active={value === c} onPick={pick} />
        ))}
      </div>
      {(used.length > 0 || recent.length > 0) && (
        <div className="mt-1.5 flex flex-wrap items-center gap-1">
          <span className="mr-0.5 text-[10px] text-slate-400">{used.length ? 'Du modèle' : 'Récentes'}</span>
          {[...used, ...recent.filter((c) => !used.includes(c))].slice(0, 10).map((c) => (
            <Swatch key={c} color={c} active={value === c} onPick={pick} />
          ))}
        </div>
      )}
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
