import { COLORES } from '../db/semilla'
import { ICONOS, Icono } from '../lib/icons'

export function SelectorColor({ valor, onChange }: { valor: string; onChange: (c: string) => void }) {
  return (
    <div className="grid grid-cols-6 gap-3 rounded-3xl bg-tarjeta p-4">
      {Object.values(COLORES).map((c) => (
        <button key={c} type="button" aria-label={`Color ${c}`} aria-pressed={c === valor} onClick={() => onChange(c)}
          className="pulsable mx-auto h-10 w-10 rounded-full"
          style={{ background: c, boxShadow: c === valor ? `0 0 0 3px #2a2a2d, 0 0 0 5px ${c}` : undefined }}
        />
      ))}
    </div>
  )
}

export function SelectorIcono({ valor, color, onChange }: { valor: string; color: string; onChange: (i: string) => void }) {
  return (
    <div className="grid grid-cols-6 gap-2 rounded-3xl bg-tarjeta p-3">
      {Object.keys(ICONOS).map((n) => (
        <button key={n} type="button" aria-label={`Icono ${n}`} aria-pressed={n === valor} onClick={() => onChange(n)}
          className="pulsable flex aspect-square items-center justify-center rounded-2xl"
          style={n === valor ? { background: `${color}33`, color } : { color: '#c7c7cc' }}
        >
          <Icono nombre={n} size={22} />
        </button>
      ))}
    </div>
  )
}

export function Titulo({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-2 mt-6 px-1 text-[13px] font-semibold uppercase tracking-wide text-suave">{children}</h2>
}

/** Caja con etiqueta pequeña arriba (para formularios) */
export function Campo({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <div className="mt-4 rounded-2xl bg-tarjeta px-4 pt-2">
      <span className="text-[12px] font-semibold uppercase tracking-wide text-suave">{etiqueta}</span>
      {children}
    </div>
  )
}

/** Campo de importe escrito a mano (con teclado del iPhone) */
export function CampoImporte({ etiqueta, valor, onChange, autoFocus }: { etiqueta: string; valor: string; onChange: (v: string) => void; autoFocus?: boolean }) {
  return (
    <Campo etiqueta={etiqueta}>
      <div className="flex items-center">
        <input aria-label={etiqueta} inputMode="decimal" value={valor} onChange={(e) => onChange(e.target.value)} placeholder="0" autoFocus={autoFocus}
          className="num h-12 min-w-0 flex-1 bg-transparent text-[22px] font-semibold outline-none placeholder:text-suave" />
        <span className="text-xl text-suave">€</span>
      </div>
    </Campo>
  )
}
