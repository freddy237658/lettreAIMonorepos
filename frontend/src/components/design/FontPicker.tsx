/** FontPicker — liste déroulante de polices où chaque nom est écrit dans sa propre police (aperçu en direct). */
import { useEffect, useRef, useState } from 'react'
import { FONTS, FONT_GROUPS, fontLabel, fontStack, isCatalogFont } from '@/data/fonts'

interface Props {
  value: string | undefined
  onChange: (key: string) => void
  /** Texte de l'entrée « aucune police choisie » (ex. « Celle de la page »). Absent = pas d'entrée. */
  inheritLabel?: string
  label: string
}

export function FontPicker({ value, onChange, inheritLabel, label }: Props) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    window.addEventListener('mousedown', close)
    return () => window.removeEventListener('mousedown', close)
  }, [open])

  const current = isCatalogFont(value)
  const pick = (key: string) => {
    onChange(key)
    setOpen(false)
  }

  return (
    <div ref={ref} className="relative">
      <span className="mb-1 block text-[11px] font-medium text-slate-500">{label}</span>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-haspopup="listbox" aria-expanded={open} className="flex w-full items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-left text-sm text-slate-800 hover:border-indigo-300">
        <span className="truncate" style={current ? { fontFamily: fontStack(value as string) } : undefined}>
          {current ? fontLabel(value) : value === 'sans' ? 'Sans empattement' : value === 'serif' ? 'Avec empattements' : (inheritLabel ?? 'Choisir…')}
        </span>
        <i className={`bi bi-chevron-${open ? 'up' : 'down'} text-xs text-slate-400`} aria-hidden />
      </button>

      {open && (
        <div role="listbox" aria-label={label} className="absolute left-0 right-0 z-30 mt-1 max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-xl">
          {inheritLabel && (
            <button type="button" role="option" aria-selected={!current && !value} onClick={() => pick('inherit')} className="block w-full rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-slate-500 hover:bg-slate-50">
              {inheritLabel}
            </button>
          )}
          {FONT_GROUPS.map((g) => (
            <div key={g.id}>
              <p className="px-2.5 pb-0.5 pt-2 text-[10px] font-bold uppercase tracking-wide text-slate-400">{g.label}</p>
              {FONTS.filter((f) => f.group === g.id).map((f) => (
                <button key={f.key} type="button" role="option" aria-selected={value === f.key} onClick={() => pick(f.key)} className={`block w-full rounded-lg px-2.5 py-1.5 text-left text-[15px] leading-tight hover:bg-indigo-50 ${value === f.key ? 'bg-indigo-50 text-indigo-700' : 'text-slate-800'}`} style={{ fontFamily: fontStack(f.key) }}>
                  {f.label}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
