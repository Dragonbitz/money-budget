import { useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowRight, Calendar, StickyNote, Trash2, X } from 'lucide-react'
import { borrarMovimiento, crearSueldo, editarSueldo } from '../db/acciones'
import type { Movimiento } from '../db/types'
import { fechaCorta, hoy } from '../lib/dates'
import { centimosATexto, textoACentimos, textoBonito } from '../lib/money'
import { Teclado } from './Teclado'
import { Dialogo } from './Dialogo'

/**
 * Pasar dinero de DOME a Personal (sueldo).
 * Es UNA operación: gasto "Sueldo" en DOME + ingreso "Salario" en Personal.
 */
export function HojaSueldo({ movimiento, importeSugerido, onCerrar }: { movimiento?: Movimiento; importeSugerido?: number; onCerrar: () => void }) {
  const editando = !!movimiento
  const [texto, setTexto] = useState(movimiento ? centimosATexto(movimiento.importe) : importeSugerido ? centimosATexto(importeSugerido) : '')
  const [fecha, setFecha] = useState(movimiento?.fecha ?? hoy())
  const [nota, setNota] = useState(movimiento?.nota ?? '')
  const [verNota, setVerNota] = useState(!!movimiento?.nota)
  const [confirmarBorrado, setConfirmarBorrado] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const importe = textoACentimos(texto)

  async function guardar() {
    if (importe <= 0 || guardando) return
    setGuardando(true)
    if (movimiento?.transferencia) await editarSueldo(movimiento.transferencia, { importe, fecha, nota })
    else await crearSueldo({ importe, fecha, nota })
    navigator.vibrate?.(15)
    onCerrar()
  }

  return createPortal(
    <div className="anim-aparecer fixed inset-0 z-[65] bg-black/50">
      <div className="anim-subir absolute inset-0 flex flex-col bg-fondo pt-segura">
        <div className="flex h-12 items-center justify-between px-3">
          <span className="w-10" />
          <h1 className="text-[17px] font-semibold">{editando ? 'Editar sueldo' : 'Pasar a Personal'}</h1>
          <button type="button" onClick={onCerrar} aria-label="Cerrar" className="pulsable flex h-10 w-10 items-center justify-center rounded-full bg-tarjeta">
            <X size={20} />
          </button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col pb-segura">
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-5 py-2">
            <div className="flex items-center gap-2 rounded-full bg-tarjeta px-4 py-2 text-[15px] font-semibold">
              <span className="text-gasto">DOME</span>
              <ArrowRight size={16} className="text-suave" />
              <span className="text-ingreso">Personal</span>
            </div>
            <div className={`num font-display text-[56px] font-bold leading-none ${texto ? 'text-texto' : 'text-suave/60'}`}>
              {textoBonito(texto)}<span className="ml-1 text-[36px]">€</span>
            </div>
            <p className="text-center text-[13px] text-suave">Sale de DOME como «Sueldo» y entra en Personal como «Salario».</p>
          </div>

          <div className="flex gap-2 px-4 pb-3">
            <label className="pulsable relative flex h-10 items-center gap-2 rounded-full bg-tarjeta px-3.5 text-[14px] font-medium">
              <Calendar size={16} className="text-suave" />
              {fechaCorta(fecha)}
              <input type="date" value={fecha} onChange={(e) => e.target.value && setFecha(e.target.value)} className="absolute inset-0 opacity-0" aria-label="Fecha" />
            </label>
            {verNota ? (
              <input autoFocus={!editando} value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Nota" maxLength={120} className="h-10 min-w-0 flex-1 rounded-full bg-tarjeta px-4 outline-none placeholder:text-suave" />
            ) : (
              <button type="button" onClick={() => setVerNota(true)} className="pulsable flex h-10 items-center gap-2 rounded-full bg-tarjeta px-3.5 text-[14px] font-medium">
                <StickyNote size={16} className="text-suave" /> Nota
              </button>
            )}
          </div>

          <div className="px-4">
            <Teclado valor={texto} onChange={setTexto} />
            <div className="mt-2 flex gap-2">
              {editando && (
                <button type="button" aria-label="Borrar sueldo" onClick={() => setConfirmarBorrado(true)} className="pulsable flex h-14 w-14 items-center justify-center rounded-2xl bg-gasto/15 text-gasto">
                  <Trash2 size={22} />
                </button>
              )}
              <button type="button" disabled={importe <= 0 || guardando} onClick={guardar} className="pulsable h-14 flex-1 rounded-2xl bg-acento text-lg font-semibold text-black disabled:opacity-35">
                Guardar
              </button>
            </div>
          </div>
        </div>
      </div>

      {confirmarBorrado && (
        <Dialogo
          titulo="¿Borrar este sueldo?"
          texto="Se borran las dos partes: el gasto en DOME y el ingreso en Personal."
          confirmar="Borrar"
          peligro
          onConfirmar={async () => { if (movimiento) await borrarMovimiento(movimiento.id); onCerrar() }}
          onCancelar={() => setConfirmarBorrado(false)}
        />
      )}
    </div>,
    document.body,
  )
}
