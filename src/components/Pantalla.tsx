import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft } from 'lucide-react'

/** Pantalla a toda página que se abre encima (editor de categorías, gastos fijos…) */
export function Pantalla({ titulo, onCerrar, derecha, children, pie, z = 50 }: {
  titulo: string
  onCerrar: () => void
  derecha?: ReactNode
  children: ReactNode
  pie?: ReactNode
  z?: number
}) {
  // Se dibuja directamente en <body> para quedar siempre por encima de la barra inferior
  return createPortal(
    <div className="anim-aparecer fixed inset-0 bg-black/50" style={{ zIndex: z }}>
      <div className="anim-subir absolute inset-0 flex flex-col bg-fondo pt-segura">
        <div className="grid h-12 shrink-0 grid-cols-[1fr_auto_1fr] items-center px-3">
          <button type="button" onClick={onCerrar} className="pulsable flex h-10 w-fit items-center gap-0.5 rounded-full bg-tarjeta pl-2 pr-3.5 text-[15px] font-medium">
            <ChevronLeft size={18} /> Volver
          </button>
          <h1 className="text-[17px] font-semibold">{titulo}</h1>
          <div className="flex justify-end">{derecha}</div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-6">{children}</div>
        {pie && <div className="shrink-0 px-4 pt-2 pb-segura">{pie}</div>}
      </div>
    </div>,
    document.body,
  )
}

/** Selector tipo "píldora" de 2 o 3 opciones */
export function Segmentos<T extends string>({ valor, opciones, onChange, className = '' }: {
  valor: T
  opciones: { id: T; nombre: string }[]
  onChange: (v: T) => void
  className?: string
}) {
  return (
    <div className={`flex rounded-full bg-tarjeta p-1 text-[14px] font-semibold ${className}`}>
      {opciones.map((o) => (
        <button
          key={o.id}
          type="button"
          onClick={() => onChange(o.id)}
          aria-pressed={valor === o.id}
          className={`flex-1 rounded-full px-2 py-2 transition-colors ${valor === o.id ? 'bg-elevado text-texto' : 'text-suave'}`}
        >
          {o.nombre}
        </button>
      ))}
    </div>
  )
}
