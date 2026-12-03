import { useState } from 'react'
import type { Activo, Apartado, CuentaId, Objetivo } from '../db/types'
import { borrarActivo, borrarApartado, borrarObjetivo, costeVenta, editarVenta, guardarActivo, guardarObjetivo, huchaActivo, saldoHucha, venderInversion } from '../db/huchas'
import { COLORES } from '../db/semilla'
import { hoy } from '../lib/dates'
import { centimosATexto, eur, leerImporte } from '../lib/money'
import { IconoCategoria } from '../lib/icons'
import { Pantalla, Segmentos } from './Pantalla'
import { Dialogo } from './Dialogo'
import { Chips } from './HojaCantidad'
import { Campo, CampoImporte, SelectorColor, SelectorIcono, Titulo } from './Selectores'

const aTexto = (c: number) => centimosATexto(c).replace(/\B(?=(\d{3})+(?!\d))/g, '.')

function BotonesPie({ puedeBorrar, valido, onBorrar, onGuardar }: { puedeBorrar: boolean; valido: boolean; onBorrar: () => void; onGuardar: () => void }) {
  return (
    <div className="flex gap-2">
      {puedeBorrar && <button type="button" onClick={onBorrar} className="pulsable h-14 rounded-2xl bg-gasto/15 px-5 font-semibold text-gasto">Borrar</button>}
      <button type="button" disabled={!valido} onClick={onGuardar} className="pulsable h-14 flex-1 rounded-2xl bg-acento text-[17px] font-semibold text-black disabled:opacity-35">Guardar</button>
    </div>
  )
}

/** Elegir Personal o DOME; si la hucha tiene dinero, solo se muestra (y se explica por qué). */
function SelectorCuenta({ vacio, valor, onChange, aviso }: { vacio: boolean; valor: CuentaId; onChange: (c: CuentaId) => void; aviso: string }) {
  if (vacio) return <Segmentos valor={valor} opciones={[{ id: 'personal', nombre: 'Personal' }, { id: 'dome', nombre: 'DOME' }]} onChange={onChange} />
  return (
    <p className="rounded-2xl bg-tarjeta px-4 py-3 text-[14px] leading-snug text-suave">
      <b className="text-texto">{valor === 'dome' ? 'DOME' : 'Personal'}</b>. {aviso} (si no, ese dinero cambiaría de cuenta sin que
      ningún movimiento lo explique).
    </p>
  )
}

/** Crear o editar un objetivo de ahorro */
export function EditorObjetivo({ objetivo, vacio, onCerrar }: { objetivo?: Objetivo; vacio: boolean; onCerrar: (borrado?: boolean) => void }) {
  const [cuenta, setCuenta] = useState<CuentaId>(objetivo?.cuenta ?? 'personal')
  const [nombre, setNombre] = useState(objetivo?.nombre ?? '')
  const [meta, setMeta] = useState(objetivo ? aTexto(objetivo.meta) : '')
  const [icono, setIcono] = useState(objetivo?.icono ?? 'avion')
  const [color, setColor] = useState(objetivo?.color ?? COLORES.cielo)
  const [borrando, setBorrando] = useState(false)
  const valido = nombre.trim().length > 0 && leerImporte(meta) > 0

  return (
    <Pantalla titulo={objetivo ? 'Editar objetivo' : 'Nuevo objetivo'} onCerrar={() => onCerrar()} z={60}
      pie={<BotonesPie puedeBorrar={!!objetivo} valido={valido} onBorrar={() => setBorrando(true)}
        onGuardar={async () => { await guardarObjetivo({ id: objetivo?.id, cuenta, nombre, meta: leerImporte(meta), icono, color }); onCerrar() }} />}
    >
      <div className="mt-4 flex justify-center"><IconoCategoria icono={icono} color={color} size={72} /></div>
      <Campo etiqueta="Nombre">
        <input aria-label="Nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej.: Viaje a Japón" maxLength={40} autoFocus={!objetivo}
          className="h-12 w-full bg-transparent text-[17px] outline-none placeholder:text-suave" />
      </Campo>
      <CampoImporte etiqueta="Meta" valor={meta} onChange={setMeta} />
      <Titulo>¿De qué cuenta sale el dinero?</Titulo>
      <SelectorCuenta vacio={vacio} valor={cuenta} onChange={setCuenta} aviso="Para cambiarla, primero saca todo el dinero del objetivo" />
      <Titulo>Color</Titulo>
      <SelectorColor valor={color} onChange={setColor} />
      <Titulo>Icono</Titulo>
      <SelectorIcono valor={icono} color={color} onChange={setIcono} />
      {borrando && objetivo && (
        <Dialogo titulo={`¿Borrar «${objetivo.nombre}»?`} texto="Se borra su historial y lo apartado vuelve a tu disponible." confirmar="Borrar" peligro
          onConfirmar={async () => { await borrarObjetivo(objetivo.id); onCerrar(true) }} onCancelar={() => setBorrando(false)} />
      )}
    </Pantalla>
  )
}

/** Crear o editar un activo de inversión, con lo "ya invertido antes de empezar" */
export function EditorActivo({ activo, apartados, onCerrar }: { activo?: Activo; apartados: Apartado[]; onCerrar: (borrado?: boolean) => void }) {
  const vacio = !activo || saldoHucha(apartados.filter((a) => a.hucha === huchaActivo(activo.id))) === 0
  const [cuenta, setCuenta] = useState<CuentaId>(activo?.cuenta ?? 'personal')
  const previoActual = activo ? apartados.find((a) => a.hucha === huchaActivo(activo.id) && a.tipo === 'previo') : undefined
  const [nombre, setNombre] = useState(activo?.nombre ?? '')
  const [icono, setIcono] = useState(activo?.icono ?? 'grafica')
  const [color, setColor] = useState(activo?.color ?? COLORES.naranja)
  const [previo, setPrevio] = useState(previoActual ? aTexto(previoActual.importe) : '')
  const [borrando, setBorrando] = useState(false)
  const valido = nombre.trim().length > 0

  return (
    <Pantalla titulo={activo ? 'Editar activo' : 'Nuevo activo'} onCerrar={() => onCerrar()} z={60}
      pie={<BotonesPie puedeBorrar={!!activo} valido={valido} onBorrar={() => setBorrando(true)}
        onGuardar={async () => {
          await guardarActivo({ id: activo?.id, cuenta, nombre, icono, color }, { importe: leerImporte(previo), fecha: previoActual?.fecha ?? hoy() })
          onCerrar()
        }} />}
    >
      <div className="mt-4 flex justify-center"><IconoCategoria icono={icono} color={color} size={72} /></div>
      <Campo etiqueta="Nombre">
        <input aria-label="Nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej.: Bitcoin, MSTR…" maxLength={40} autoFocus={!activo}
          className="h-12 w-full bg-transparent text-[17px] outline-none placeholder:text-suave" />
      </Campo>
      <Titulo>¿Con qué cuenta inviertes?</Titulo>
      <SelectorCuenta vacio={vacio} valor={cuenta} onChange={setCuenta} aviso="Para cambiarla, esta inversión tiene que estar a 0 €" />
      <CampoImporte etiqueta="Ya invertido antes de empezar" valor={previo} onChange={setPrevio} />
      <p className="mt-2 px-1 text-[13px] leading-snug text-suave">
        Lo que ya tenías puesto antes de usar la app (míralo en tu broker como «coste» o «invertido»). Suma a tu saldo, pero no a tu disponible. Déjalo vacío si empiezas de cero.
      </p>
      <Titulo>Color</Titulo>
      <SelectorColor valor={color} onChange={setColor} />
      <Titulo>Icono</Titulo>
      <SelectorIcono valor={icono} color={color} onChange={setIcono} />
      {borrando && activo && (
        <Dialogo titulo={`¿Borrar «${activo.nombre}»?`} texto="Se borra todo su historial (aportaciones y ventas, con sus movimientos). Úsalo solo si lo creaste por error." confirmar="Borrar" peligro
          onConfirmar={async () => { await borrarActivo(activo.id); onCerrar(true) }} onCancelar={() => setBorrando(false)} />
      )}
    </Pantalla>
  )
}

/** Registrar una venta (o corregir una ya apuntada): lo recibido y la ganancia/pérdida que indica el broker */
export function PantallaVenta({ activos, apartados, activoInicial, venta, onCerrar }: {
  activos: Activo[]
  apartados: Apartado[]
  activoInicial?: string
  /** Si viene, se está corrigiendo esta venta */
  venta?: Apartado
  onCerrar: () => void
}) {
  const [activo, setActivo] = useState(venta ? venta.hucha.slice('inv:'.length) : activoInicial ?? activos[0]?.id ?? '')
  const [recibido, setRecibido] = useState(venta ? aTexto(venta.importe) : '')
  const [resultado, setResultado] = useState<'ganancia' | 'perdida'>((venta?.ganancia ?? 0) < 0 ? 'perdida' : 'ganancia')
  const [diferencia, setDiferencia] = useState(venta?.ganancia ? aTexto(Math.abs(venta.ganancia)) : '')
  const [fecha, setFecha] = useState(venta?.fecha ?? hoy())
  const [nota, setNota] = useState(venta?.nota ?? '')
  const [guardando, setGuardando] = useState(false)
  const [borrando, setBorrando] = useState(false)

  const r = leerImporte(recibido)
  const g = (resultado === 'ganancia' ? 1 : -1) * leerImporte(diferencia)
  const coste = costeVenta({ importe: r, ganancia: g } as Apartado)
  // Al corregir, lo "aportado" se calcula sin esta misma venta
  const enHucha = Math.max(0, saldoHucha(apartados.filter((a) => a.hucha === huchaActivo(activo) && a.id !== venta?.id)))
  const cuenta = activos.find((a) => a.id === activo)?.cuenta === 'dome' ? 'DOME' : 'Personal'
  const valido = !!activo && r > 0 && coste >= 0 && !guardando

  return (
    <Pantalla titulo={venta ? 'Editar venta' : 'Vender'} onCerrar={onCerrar} z={60}
      pie={
        <div className="flex gap-2">
          {venta && <button type="button" onClick={() => setBorrando(true)} className="pulsable h-14 rounded-2xl bg-gasto/15 px-5 font-semibold text-gasto">Borrar</button>}
          <button type="button" disabled={!valido} onClick={async () => {
            setGuardando(true)
            if (venta) await editarVenta(venta.id, r, g, fecha, nota)
            else await venderInversion(activo, r, g, fecha, nota)
            onCerrar()
          }} className="pulsable h-14 flex-1 rounded-2xl bg-acento text-[17px] font-semibold text-black disabled:opacity-35">Guardar venta</button>
        </div>
      }
    >
      {/* Al corregir una venta no se cambia de activo (bórrala y apúntala en el otro) */}
      <div className="mt-3"><Chips valor={activo} opciones={activos.filter((a) => !venta || a.id === activo).map((a) => ({ id: a.id, nombre: a.nombre, color: a.color }))} onChange={setActivo} /></div>
      <p className="num mt-2 px-1 text-[13px] text-suave">Aportado en {activos.find((a) => a.id === activo)?.nombre}: {eur(enHucha)}</p>

      <CampoImporte etiqueta="Lo que te ha llegado" valor={recibido} onChange={setRecibido} />
      <Segmentos valor={resultado} opciones={[{ id: 'ganancia', nombre: 'Ganancia' }, { id: 'perdida', nombre: 'Pérdida' }]} onChange={setResultado} className="mt-4" />
      <CampoImporte etiqueta={resultado === 'ganancia' ? 'Ganancia (según el broker)' : 'Pérdida (según el broker)'} valor={diferencia} onChange={setDiferencia} />
      <Campo etiqueta="Fecha">
        <input aria-label="Fecha" type="date" value={fecha} onChange={(e) => e.target.value && setFecha(e.target.value)} className="h-12 w-full bg-transparent outline-none" />
      </Campo>
      <Campo etiqueta="Nota">
        <input aria-label="Nota" value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Opcional" maxLength={120} className="h-12 w-full bg-transparent outline-none placeholder:text-suave" />
      </Campo>

      {r > 0 && (
        <div className="num mt-4 space-y-1 rounded-2xl bg-tarjeta px-4 py-3 text-[14px]">
          <p className="flex justify-between"><span className="text-suave">Sale de la hucha (lo que pusiste)</span><b>{eur(coste)}</b></p>
          <p className="flex justify-between">
            <span className="text-suave">{g >= 0 ? `Ingreso «Inversiones» en ${cuenta}` : `Gasto «Pérdidas inversión» en ${cuenta}`}</span>
            <b className={g > 0 ? 'text-ingreso' : g < 0 ? 'text-gasto' : ''}>{eur(Math.abs(g))}</b>
          </p>
          <p className="flex justify-between border-t border-white/5 pt-1"><span className="text-suave">Vuelve a tu disponible de {cuenta}</span><b>{eur(r)}</b></p>
          {coste < 0 && <p className="text-gasto">La ganancia no puede ser mayor que lo recibido.</p>}
          {coste > enHucha && coste >= 0 && <p className="text-aviso">Ojo: sale más de lo que tienes aportado en este activo. ¿Falta poner lo «ya invertido antes»?</p>}
        </div>
      )}
      {borrando && venta && (
        <Dialogo titulo="¿Borrar esta venta?" texto="También se borra su ingreso o gasto. Lo vendido vuelve a contar como invertido." confirmar="Borrar" peligro
          onConfirmar={async () => { await borrarApartado(venta.id); onCerrar() }} onCancelar={() => setBorrando(false)} />
      )}
    </Pantalla>
  )
}
