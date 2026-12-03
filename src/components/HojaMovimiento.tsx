import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Calendar, ChevronLeft, StickyNote, Trash2, X } from 'lucide-react'
import { leerAjuste } from '../db/db'
import { borrarMovimiento, crearMovimiento, editarMovimiento } from '../db/acciones'
import type { Categoria, Cuenta, CuentaId, Movimiento, Tipo } from '../db/types'
import { fechaCorta, hoy } from '../lib/dates'
import { centimosATexto, textoACentimos, textoBonito } from '../lib/money'
import { IconoCategoria } from '../lib/icons'
import { Teclado } from './Teclado'
import { Dialogo } from './Dialogo'

interface Props {
  tipo: Tipo
  cuentas: Cuenta[]
  categorias: Categoria[]
  /** Si viene, se está editando un movimiento existente */
  movimiento?: Movimiento
  /** Atajo: cuenta y categoría ya elegidas (p. ej. "Rodaje") */
  atajo?: { cuenta: CuentaId; clave: string }
  onCerrar: () => void
}

/**
 * Hoja para añadir o editar un gasto/ingreso.
 * Paso 1: elegir cuenta. Paso 2: importe, categoría, fecha y nota.
 */
export function HojaMovimiento({ tipo: tipoInicial, cuentas, categorias, movimiento, atajo, onCerrar }: Props) {
  const editando = !!movimiento
  const [tipo, setTipo] = useState<Tipo>(movimiento?.tipo ?? tipoInicial)
  const catAtajo = atajo && categorias.find((c) => c.cuenta === atajo.cuenta && c.tipo === tipoInicial && c.clave === atajo.clave)
  const [paso, setPaso] = useState<'cuenta' | 'form'>(editando || atajo ? 'form' : 'cuenta')
  const [cuenta, setCuenta] = useState<CuentaId | null>(movimiento?.cuenta ?? atajo?.cuenta ?? null)
  const [ultimaCuenta, setUltimaCuenta] = useState<CuentaId | null>(null)
  const [texto, setTexto] = useState(movimiento ? centimosATexto(movimiento.importe) : '')
  const [categoria, setCategoria] = useState<string>(movimiento?.categoria ?? catAtajo?.id ?? '')
  const [rodaje, setRodaje] = useState(movimiento?.rodaje ?? '')
  const [fecha, setFecha] = useState(movimiento?.fecha ?? hoy())
  const [nota, setNota] = useState(movimiento?.nota ?? '')
  const [verNota, setVerNota] = useState(!!movimiento?.nota)
  const [confirmarBorrado, setConfirmarBorrado] = useState(false)
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    if (!editando) leerAjuste<CuentaId | null>(`ultimaCuenta:${tipo}`, null).then(setUltimaCuenta)
  }, [editando, tipo])

  const cats = useMemo(
    () => categorias.filter((c) => c.cuenta === cuenta && c.tipo === tipo).sort((a, b) => a.orden - b.orden),
    [categorias, cuenta, tipo],
  )

  // Al elegir cuenta, preselecciona la última categoría usada en esa cuenta
  useEffect(() => {
    if (!cuenta || (editando && cuenta === movimiento?.cuenta && tipo === movimiento.tipo)) return
    if (catAtajo && cuenta === catAtajo.cuenta && tipo === catAtajo.tipo) return
    let vivo = true
    leerAjuste<string>(`ultimaCategoria:${cuenta}:${tipo}`, '').then((id) => {
      if (!vivo) return
      setCategoria(cats.some((c) => c.id === id) ? id : cats[0]?.id ?? '')
    })
    return () => { vivo = false }
  }, [cuenta, tipo, cats, editando, movimiento])

  const importe = textoACentimos(texto)
  const nombreCuenta = cuentas.find((c) => c.id === cuenta)?.nombre ?? ''
  const esGasto = tipo === 'gasto'
  const esRodaje = cats.find((c) => c.id === categoria)?.clave === 'rodajes'
  const puedeGuardar = importe > 0 && !!cuenta && !!categoria && !guardando

  async function guardar() {
    if (!puedeGuardar || !cuenta) return
    setGuardando(true)
    const datos = { cuenta, tipo, importe, categoria, fecha, nota, rodaje: esRodaje ? rodaje : undefined }
    if (movimiento) await editarMovimiento(movimiento.id, datos)
    else await crearMovimiento(datos)
    navigator.vibrate?.(15)
    onCerrar()
  }

  async function borrar() {
    if (movimiento) await borrarMovimiento(movimiento.id)
    onCerrar()
  }

  return createPortal(
    <div className="anim-aparecer fixed inset-0 z-[65] bg-black/50">
      <div className="anim-subir absolute inset-0 flex flex-col bg-fondo pt-segura">
        {/* Cabecera */}
        <div className="flex h-12 items-center justify-between px-3">
          {paso === 'form' && !editando && !atajo ? (
            <button type="button" onClick={() => setPaso('cuenta')} className="pulsable flex h-10 items-center gap-1 rounded-full bg-tarjeta pl-2 pr-3.5 text-[15px] font-medium" aria-label="Cambiar cuenta">
              <ChevronLeft size={18} /> {nombreCuenta}
            </button>
          ) : (
            <span className="w-10" />
          )}
          <h1 className="text-[17px] font-semibold">
            {editando ? `Editar ${esGasto ? 'gasto' : 'ingreso'}` : atajo?.clave === 'rodajes' ? 'Nuevo rodaje' : esGasto ? 'Nuevo gasto' : 'Nuevo ingreso'}
          </h1>
          <button type="button" onClick={onCerrar} aria-label="Cerrar" className="pulsable flex h-10 w-10 items-center justify-center rounded-full bg-tarjeta">
            <X size={20} />
          </button>
        </div>

        {paso === 'cuenta' ? (
          <div className="flex flex-1 flex-col justify-center gap-4 px-5 pb-segura">
            <p className="mb-2 text-center text-lg text-suave">¿De qué cuenta?</p>
            {cuentas.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => { setCuenta(c.id); setPaso('form') }}
                className={`pulsable relative flex h-28 items-center justify-center rounded-3xl text-3xl font-bold tracking-tight ${
                  c.id === ultimaCuenta ? 'bg-elevado ring-2 ring-acento' : 'bg-tarjeta'
                }`}
              >
                {c.nombre}
                {c.id === ultimaCuenta && (
                  <span className="absolute right-4 top-3 rounded-full bg-acento/20 px-2 py-0.5 text-xs font-semibold text-acento">Última</span>
                )}
              </button>
            ))}
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col pb-segura">
            {/* Cambiar gasto/ingreso (solo al editar) */}
            {editando && (
              <div className="mx-auto mt-1 flex rounded-full bg-tarjeta p-1 text-sm font-semibold">
                {(['gasto', 'ingreso'] as Tipo[]).map((t) => (
                  <button key={t} type="button" onClick={() => setTipo(t)} className={`rounded-full px-4 py-1.5 ${tipo === t ? (t === 'gasto' ? 'bg-gasto text-black' : 'bg-ingreso text-black') : 'text-suave'}`}>
                    {t === 'gasto' ? 'Gasto' : 'Ingreso'}
                  </button>
                ))}
              </div>
            )}

            {/* Importe */}
            <div className="flex flex-1 flex-col items-center justify-center px-5 py-2">
              {(editando || atajo) && <span className="mb-1 text-sm text-suave">{nombreCuenta}</span>}
              <div className={`num font-display text-[56px] font-bold leading-none ${texto ? (esGasto ? 'text-gasto' : 'text-ingreso') : 'text-suave/60'}`}>
                {textoBonito(texto)}<span className="ml-1 text-[36px]">€</span>
              </div>
            </div>

            {/* Categorías */}
            <div className="sin-scroll grid auto-cols-max grid-flow-col grid-rows-2 gap-2 overflow-x-auto px-4 pb-3">
              {cats.map((c) => {
                const activa = c.id === categoria
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCategoria(c.id)}
                    className="pulsable flex h-11 items-center gap-2 rounded-full border pl-1.5 pr-3.5 text-[14px] font-medium"
                    style={activa ? { background: `${c.color}33`, borderColor: c.color } : { background: '#2a2a2d', borderColor: 'transparent' }}
                  >
                    <IconoCategoria icono={c.icono} color={c.color} size={32} />
                    {c.nombre}
                  </button>
                )
              })}
            </div>

            {esRodaje && (
              <div className="px-4 pb-2">
                <input
                  value={rodaje}
                  onChange={(e) => setRodaje(e.target.value)}
                  placeholder="Nombre del rodaje"
                  maxLength={80}
                  className="h-11 w-full rounded-2xl bg-tarjeta px-4 outline-none placeholder:text-suave"
                />
              </div>
            )}

            {/* Fecha y nota */}
            <div className="flex gap-2 px-4 pb-3">
              <label className="pulsable relative flex h-10 items-center gap-2 rounded-full bg-tarjeta px-3.5 text-[14px] font-medium">
                <Calendar size={16} className="text-suave" />
                {fechaCorta(fecha)}
                <input
                  type="date"
                  value={fecha}
                  onChange={(e) => e.target.value && setFecha(e.target.value)}
                  className="absolute inset-0 opacity-0"
                  aria-label="Fecha"
                />
              </label>
              {verNota ? (
                <input
                  autoFocus={!editando}
                  value={nota}
                  onChange={(e) => setNota(e.target.value)}
                  placeholder="Nota"
                  maxLength={120}
                  className="h-10 min-w-0 flex-1 rounded-full bg-tarjeta px-4 outline-none placeholder:text-suave"
                />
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
                  <button type="button" aria-label="Borrar movimiento" onClick={() => setConfirmarBorrado(true)} className="pulsable flex h-14 w-14 items-center justify-center rounded-2xl bg-gasto/15 text-gasto">
                    <Trash2 size={22} />
                  </button>
                )}
                <button
                  type="button"
                  disabled={!puedeGuardar}
                  onClick={guardar}
                  className={`pulsable h-14 flex-1 rounded-2xl text-lg font-semibold text-black disabled:opacity-35 ${esGasto ? 'bg-gasto' : 'bg-ingreso'}`}
                >
                  Guardar
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {confirmarBorrado && (
        <Dialogo
          titulo="¿Borrar este movimiento?"
          texto="No se puede deshacer."
          confirmar="Borrar"
          peligro
          onConfirmar={borrar}
          onCancelar={() => setConfirmarBorrado(false)}
        />
      )}
    </div>,
    document.body,
  )
}
