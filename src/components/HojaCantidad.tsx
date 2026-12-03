import { useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Calendar, StickyNote, X } from 'lucide-react'
import { fechaCorta, hoy } from '../lib/dates'
import { centimosATexto, textoACentimos, textoBonito } from '../lib/money'
import { Dialogo } from './Dialogo'
import { Teclado } from './Teclado'

const COLOR = {
  verde: { texto: 'text-ingreso', boton: 'bg-ingreso' },
  rojo: { texto: 'text-gasto', boton: 'bg-gasto' },
  azul: { texto: 'text-acento', boton: 'bg-acento' },
}

/**
 * Hoja con teclado para meter un importe rápido en una hucha
 * (apartar para impuestos, aportar a un objetivo o a una inversión…).
 */
export function HojaCantidad({ titulo, subtitulo, color = 'azul', extra, listo = true, inicial, onBorrar, textoBorrar, onGuardar, onCerrar }: {
  titulo: string
  subtitulo?: ReactNode
  color?: keyof typeof COLOR
  /** Algo más que elegir (concepto, activo…), encima de la fecha */
  extra?: ReactNode
  /** Si falta elegir algo en "extra" */
  listo?: boolean
  /** Al editar un apunte: sus valores actuales */
  inicial?: { importe: number; fecha: string; nota?: string }
  /** Al editar: botón Borrar (pide confirmación) */
  onBorrar?: () => Promise<unknown>
  textoBorrar?: string
  onGuardar: (importe: number, fecha: string, nota: string) => Promise<unknown>
  onCerrar: () => void
}) {
  const [texto, setTexto] = useState(inicial ? centimosATexto(inicial.importe) : '')
  const [fecha, setFecha] = useState(inicial?.fecha ?? hoy())
  const [nota, setNota] = useState(inicial?.nota ?? '')
  const [verNota, setVerNota] = useState(!!inicial?.nota)
  const [borrando, setBorrando] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const importe = textoACentimos(texto)
  const c = COLOR[color]
  const puede = importe > 0 && listo && !guardando

  async function guardar() {
    if (!puede) return
    setGuardando(true)
    await onGuardar(importe, fecha, nota)
    navigator.vibrate?.(15)
    onCerrar()
  }

  return createPortal(
    <div className="anim-aparecer fixed inset-0 z-[65] bg-black/50">
      <div className="anim-subir absolute inset-0 flex flex-col bg-fondo pt-segura">
        <div className="flex h-12 items-center justify-between px-3">
          <span className="w-10" />
          <h1 className="text-[17px] font-semibold">{titulo}</h1>
          <button type="button" onClick={onCerrar} aria-label="Cerrar" className="pulsable flex h-10 w-10 items-center justify-center rounded-full bg-tarjeta">
            <X size={20} />
          </button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col pb-segura">
          <div className="flex flex-1 flex-col items-center justify-center gap-2 px-5 py-2">
            {subtitulo && <div className="text-center text-[14px] text-suave">{subtitulo}</div>}
            <div className={`num font-display text-[56px] font-bold leading-none ${texto ? c.texto : 'text-suave/60'}`}>
              {textoBonito(texto)}<span className="ml-1 text-[36px]">€</span>
            </div>
          </div>
          {extra && <div className="px-4 pb-3">{extra}</div>}
          <div className="flex gap-2 px-4 pb-3">
            <label className="pulsable relative flex h-10 items-center gap-2 rounded-full bg-tarjeta px-3.5 text-[14px] font-medium">
              <Calendar size={16} className="text-suave" />
              {fechaCorta(fecha)}
              <input type="date" value={fecha} onChange={(e) => e.target.value && setFecha(e.target.value)} className="absolute inset-0 opacity-0" aria-label="Fecha" />
            </label>
            {verNota ? (
              <input autoFocus value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Nota" maxLength={120} className="h-10 min-w-0 flex-1 rounded-full bg-tarjeta px-4 outline-none placeholder:text-suave" />
            ) : (
              <button type="button" onClick={() => setVerNota(true)} className="pulsable flex h-10 items-center gap-2 rounded-full bg-tarjeta px-3.5 text-[14px] font-medium">
                <StickyNote size={16} className="text-suave" /> Nota
              </button>
            )}
          </div>
          <div className="px-4">
            <Teclado valor={texto} onChange={setTexto} />
            <div className="mt-2 flex gap-2">
              {onBorrar && (
                <button type="button" onClick={() => setBorrando(true)} className="pulsable h-14 rounded-2xl bg-gasto/15 px-5 font-semibold text-gasto">Borrar</button>
              )}
              <button type="button" disabled={!puede} onClick={guardar} className={`pulsable h-14 flex-1 rounded-2xl text-lg font-semibold text-black disabled:opacity-35 ${c.boton}`}>
                Guardar
              </button>
            </div>
          </div>
        </div>
      </div>
      {borrando && onBorrar && (
        <Dialogo titulo="¿Borrar este apunte?" texto={textoBorrar ?? 'El dinero volverá a contar como antes.'} confirmar="Borrar" peligro
          onConfirmar={async () => { await onBorrar(); setBorrando(false); onCerrar() }} onCancelar={() => setBorrando(false)} />
      )}
    </div>,
    document.body,
  )
}

/** Fila de "chips" para elegir una opción dentro de HojaCantidad */
export function Chips<T extends string>({ valor, opciones, onChange }: { valor: T | ''; opciones: { id: T; nombre: string; color?: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="sin-scroll flex gap-2 overflow-x-auto">
      {opciones.map((o) => {
        const activa = o.id === valor
        const col = o.color ?? '#5E9EFF'
        return (
          <button key={o.id} type="button" onClick={() => onChange(o.id)} aria-pressed={activa}
            className="pulsable h-10 shrink-0 rounded-full border px-4 text-[14px] font-semibold"
            style={activa ? { background: `${col}33`, borderColor: col, color: '#f5f5f7' } : { background: '#2a2a2d', borderColor: 'transparent', color: '#98989f' }}>
            {o.nombre}
          </button>
        )
      })}
    </div>
  )
}
