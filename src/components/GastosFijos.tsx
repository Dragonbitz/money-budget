import { useMemo, useState } from 'react'
import { ArrowRight, Minus, Plus } from 'lucide-react'
import type { Categoria, CuentaId, Regla, TipoRegla } from '../db/types'
import { borrarRegla, guardarRegla } from '../db/acciones'
import { generarFijos, primerMes, proximaFecha } from '../db/fijos'
import { fechaLarga, mesActual } from '../lib/dates'
import { centimosATexto, eur, leerImporte } from '../lib/money'
import { IconoCategoria } from '../lib/icons'
import { Pantalla, Segmentos } from './Pantalla'
import { Dialogo } from './Dialogo'

const NOMBRE_CUENTA: Record<CuentaId, string> = { personal: 'Personal', dome: 'DOME' }

/** Lista de gastos fijos mensuales (y el sueldo automático). */
export function GastosFijos({ reglas, categorias, onCerrar }: { reglas: Regla[]; categorias: Categoria[]; onCerrar: () => void }) {
  const [editando, setEditando] = useState<Regla | 'nueva' | null>(null)
  const cats = new Map(categorias.map((c) => [c.id, c]))
  const ordenadas = [...reglas].sort((a, b) => Number(b.activa) - Number(a.activa) || a.dia - b.dia)
  const totalMes = (cuenta: CuentaId) =>
    reglas.filter((r) => r.activa && (r.tipo === 'sueldo' ? cuenta === 'dome' : r.cuenta === cuenta && r.tipo === 'gasto')).reduce((s, r) => s + r.importe, 0)

  async function alternar(r: Regla) {
    // Al reactivar, empieza desde el próximo cargo: no se rellenan los meses que estuvo en pausa
    const desde = r.activa ? r.desde : primerMes(r.dia)
    const { id, creado: _c, editado: _e, desde: _d, ...datos } = r
    await guardarRegla({ ...datos, activa: !r.activa }, id, desde)
    await generarFijos()
  }

  return (
    <Pantalla
      titulo="Gastos fijos"
      onCerrar={onCerrar}
      pie={
        <button type="button" onClick={() => setEditando('nueva')} className="pulsable flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-acento text-[17px] font-semibold text-black">
          <Plus size={20} strokeWidth={2.5} /> Nuevo gasto fijo
        </button>
      }
    >
      <p className="mt-2 px-1 text-[14px] leading-snug text-suave">
        Se apuntan solos cada mes, en su día, cuando abres la app. Si un mes el importe cambia, edita ese movimiento.
      </p>
      {reglas.length > 0 && (
        <div className="mt-3 grid grid-cols-2 gap-3">
          {(['personal', 'dome'] as CuentaId[]).map((c) => (
            <div key={c} className="rounded-2xl bg-tarjeta px-4 py-3">
              <span className="text-[13px] text-suave">Fijos al mes · {NOMBRE_CUENTA[c]}</span>
              <span className="num block text-[18px] font-semibold">{eur(totalMes(c))}</span>
            </div>
          ))}
        </div>
      )}

      {ordenadas.length === 0 ? (
        <p className="mt-4 rounded-3xl bg-tarjeta p-6 text-center text-[15px] text-suave">Aún no hay gastos fijos.</p>
      ) : (
        <div className="mt-3 overflow-hidden rounded-3xl bg-tarjeta">
          {ordenadas.map((r) => {
            const cat = r.tipo === 'sueldo' ? undefined : cats.get(r.categoria)
            return (
              <div key={r.id} className={`flex items-center gap-3 pr-4 ${r.activa ? '' : 'opacity-50'}`}>
                <button type="button" onClick={() => setEditando(r)} className="pulsable flex min-w-0 flex-1 items-center gap-3 py-3 pl-4 text-left">
                  {r.tipo === 'sueldo' ? <IconoCategoria icono="sueldo" color="#5E9EFF" /> : <IconoCategoria icono={cat?.icono ?? 'otros'} color={cat?.color ?? '#8E8E93'} />}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-medium">{r.nombre}</span>
                    <span className="block truncate text-[13px] text-suave">
                      Día {r.dia} · {r.tipo === 'sueldo' ? 'DOME → Personal' : `${NOMBRE_CUENTA[r.cuenta]} · ${cat?.nombre ?? ''}`}
                    </span>
                  </span>
                  <span className={`num shrink-0 text-[15px] font-semibold ${r.tipo === 'ingreso' ? 'text-ingreso' : ''}`}>{eur(r.importe)}</span>
                </button>
                <Interruptor activo={r.activa} onChange={() => alternar(r)} etiqueta={r.activa ? `Pausar ${r.nombre}` : `Activar ${r.nombre}`} />
              </div>
            )
          })}
        </div>
      )}

      {editando && (
        <EditorRegla regla={editando === 'nueva' ? undefined : editando} categorias={categorias} onCerrar={() => setEditando(null)} />
      )}
    </Pantalla>
  )
}

function Interruptor({ activo, onChange, etiqueta }: { activo: boolean; onChange: () => void; etiqueta: string }) {
  return (
    <button type="button" role="switch" aria-checked={activo} aria-label={etiqueta} onClick={onChange}
      className={`relative h-8 w-13 shrink-0 rounded-full transition-colors ${activo ? 'bg-ingreso' : 'bg-elevado'}`}>
      <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-[left] ${activo ? 'left-6' : 'left-1'}`} />
    </button>
  )
}

function EditorRegla({ regla, categorias, onCerrar }: { regla?: Regla; categorias: Categoria[]; onCerrar: () => void }) {
  const [tipo, setTipo] = useState<TipoRegla>(regla?.tipo ?? 'gasto')
  const [cuenta, setCuenta] = useState<CuentaId>(regla?.cuenta ?? 'personal')
  const [categoria, setCategoria] = useState(regla?.categoria ?? '')
  const [nombre, setNombre] = useState(regla?.nombre ?? '')
  const [texto, setTexto] = useState(regla ? centimosATexto(regla.importe).replace(/\B(?=(\d{3})+(?!\d))/g, '.') : '')
  const [dia, setDia] = useState(regla?.dia ?? 1)
  const [borrando, setBorrando] = useState(false)

  const cats = useMemo(
    () => categorias.filter((c) => c.cuenta === cuenta && c.tipo === (tipo === 'ingreso' ? 'ingreso' : 'gasto')).sort((a, b) => a.orden - b.orden),
    [categorias, cuenta, tipo],
  )
  const catValida = cats.some((c) => c.id === categoria) ? categoria : cats[0]?.id ?? ''
  const importe = leerImporte(texto)
  const nombreFinal = nombre.trim() || (tipo === 'sueldo' ? 'Sueldo' : '')
  const valido = importe > 0 && !!nombreFinal && (tipo === 'sueldo' || !!catValida)
  // Si aún no ha empezado a apuntarse, el primer mes se recalcula con el día elegido
  const desde = regla && regla.desde <= mesActual() ? regla.desde : primerMes(dia)
  const proxima = proximaFecha({ dia, desde })

  async function guardar() {
    if (!valido) return
    await guardarRegla(
      { nombre: nombreFinal, tipo, cuenta: tipo === 'sueldo' ? 'dome' : cuenta, categoria: tipo === 'sueldo' ? '' : catValida, importe, dia, activa: regla?.activa ?? true },
      regla?.id,
      desde,
    )
    await generarFijos()
    onCerrar()
  }

  return (
    <Pantalla titulo={regla ? 'Editar gasto fijo' : 'Nuevo gasto fijo'} onCerrar={onCerrar} z={60}
      pie={
        <div className="flex gap-2">
          {regla && <button type="button" onClick={() => setBorrando(true)} className="pulsable h-14 rounded-2xl bg-gasto/15 px-5 font-semibold text-gasto">Borrar</button>}
          <button type="button" disabled={!valido} onClick={guardar} className="pulsable h-14 flex-1 rounded-2xl bg-acento text-[17px] font-semibold text-black disabled:opacity-35">Guardar</button>
        </div>
      }
    >
      <Segmentos
        valor={tipo}
        opciones={[{ id: 'gasto', nombre: 'Gasto' }, { id: 'ingreso', nombre: 'Ingreso' }, { id: 'sueldo', nombre: 'Sueldo' }]}
        onChange={setTipo}
        className="mt-2"
      />

      <Campo etiqueta="Nombre">
        <input aria-label="Nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder={tipo === 'sueldo' ? 'Sueldo' : 'Ej.: Netflix'} maxLength={40}
          className="h-12 w-full bg-transparent text-[17px] outline-none placeholder:text-suave" />
      </Campo>

      <Campo etiqueta="Importe">
        <div className="flex items-center">
          <input aria-label="Importe" inputMode="decimal" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="0"
            className="num h-12 min-w-0 flex-1 bg-transparent text-[22px] font-semibold outline-none placeholder:text-suave" />
          <span className="text-xl text-suave">€</span>
        </div>
      </Campo>

      <Campo etiqueta="Día del mes">
        <div className="flex items-center justify-between py-1.5">
          <button type="button" aria-label="Día anterior" onClick={() => setDia((d) => (d <= 1 ? 31 : d - 1))} className="pulsable flex h-10 w-10 items-center justify-center rounded-full bg-elevado"><Minus size={18} /></button>
          <span className="num text-[22px] font-semibold">{dia}</span>
          <button type="button" aria-label="Día siguiente" onClick={() => setDia((d) => (d >= 31 ? 1 : d + 1))} className="pulsable flex h-10 w-10 items-center justify-center rounded-full bg-elevado"><Plus size={18} /></button>
        </div>
      </Campo>
      {dia > 28 && <p className="mt-1 px-1 text-[13px] text-suave">En los meses más cortos se apunta el último día.</p>}

      {tipo === 'sueldo' ? (
        <div className="mt-4 flex items-center justify-center gap-2 rounded-2xl bg-tarjeta py-3 text-[15px] font-semibold">
          <span className="text-gasto">DOME</span> <ArrowRight size={16} className="text-suave" /> <span className="text-ingreso">Personal</span>
        </div>
      ) : (
        <>
          <Segmentos valor={cuenta} opciones={[{ id: 'personal', nombre: 'Personal' }, { id: 'dome', nombre: 'DOME' }]} onChange={setCuenta} className="mt-4" />
          <div className="mt-3 flex flex-wrap gap-2">
            {cats.map((c) => {
              const activa = c.id === catValida
              return (
                <button key={c.id} type="button" onClick={() => setCategoria(c.id)} aria-pressed={activa}
                  className="pulsable flex h-11 items-center gap-2 rounded-full border pl-1.5 pr-3.5 text-[14px] font-medium"
                  style={activa ? { background: `${c.color}33`, borderColor: c.color } : { background: '#2a2a2d', borderColor: 'transparent' }}>
                  <IconoCategoria icono={c.icono} color={c.color} size={32} />
                  {c.nombre}
                </button>
              )
            })}
          </div>
        </>
      )}

      <p className="mt-5 rounded-2xl bg-tarjeta px-4 py-3 text-[14px] text-suave">
        {regla && !regla.activa ? 'En pausa.' : <>Próximo: <b className="text-texto">{fechaLarga(proxima)}</b></>}
      </p>

      {borrando && regla && (
        <Dialogo
          titulo={`¿Borrar «${regla.nombre}»?`}
          texto="Dejará de apuntarse. Los movimientos que ya apuntó se quedan."
          confirmar="Borrar"
          peligro
          onConfirmar={async () => { await borrarRegla(regla.id); onCerrar() }}
          onCancelar={() => setBorrando(false)}
        />
      )}
    </Pantalla>
  )
}

function Campo({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <div className="mt-4 rounded-2xl bg-tarjeta px-4 pt-2">
      <span className="text-[12px] font-semibold uppercase tracking-wide text-suave">{etiqueta}</span>
      {children}
    </div>
  )
}
