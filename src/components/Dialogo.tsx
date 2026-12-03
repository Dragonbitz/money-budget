import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'

/** Ventana de confirmación ("¿Seguro que quieres borrar…?") */
export function Dialogo({
  titulo, texto, confirmar, peligro, onConfirmar, onCancelar, children,
}: {
  titulo: string
  texto?: ReactNode
  confirmar: string
  peligro?: boolean
  onConfirmar: () => void
  onCancelar: () => void
  children?: ReactNode
}) {
  return createPortal(
    <div className="anim-aparecer fixed inset-0 z-[80] flex items-end justify-center bg-black/60 p-4 pb-segura sm:items-center" onClick={onCancelar}>
      <div className="anim-entrar w-full max-w-sm rounded-3xl bg-tarjeta p-5 shadow-2xl" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <h2 className="text-lg font-semibold">{titulo}</h2>
        {texto && <div className="mt-2 text-[15px] leading-snug text-suave">{texto}</div>}
        {children}
        <div className="mt-5 grid grid-cols-2 gap-2">
          <button type="button" onClick={onCancelar} className="pulsable h-12 rounded-2xl bg-elevado font-medium">
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirmar}
            className={`pulsable h-12 rounded-2xl font-semibold text-black ${peligro ? 'bg-gasto' : 'bg-ingreso'}`}
          >
            {confirmar}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
