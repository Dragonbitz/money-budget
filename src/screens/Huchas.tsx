import { useState } from 'react'
import { ArrowDownToLine, ArrowUpFromLine, History, Landmark, Pencil, Plus, TrendingUp } from 'lucide-react'
import type { Activo, Apartado, Concepto, CuentaId, Objetivo } from '../db/types'
import {
  HUCHA_IMPUESTOS, agruparPorHucha, apartar, borrarApartado, costeVenta, editarApartado, huchaActivo, huchaObjetivo, pagarHacienda, saldoHucha,
} from '../db/huchas'
import { fechaCorta, hoy } from '../lib/dates'
import { eur } from '../lib/money'
import { IconoCategoria } from '../lib/icons'
import { Pantalla } from '../components/Pantalla'
import { Chips, HojaCantidad } from '../components/HojaCantidad'
import { EditorActivo, EditorObjetivo, PantallaVenta } from '../components/EditoresHuchas'
import { Titulo } from '../components/Selectores'

interface Props {
  objetivos: Objetivo[]
  activos: Activo[]
  apartados: Apartado[]
}

type Hoja =
  | { k: 'apartarImp' }
  | { k: 'pagoImp' }
  | { k: 'objetivo'; id: string; tipo: 'aporte' | 'retirada' }
  | { k: 'aporteInv'; activo?: string }
  | { k: 'venta'; activo?: string; ap?: Apartado }
  | { k: 'editAp'; ap: Apartado }
  | { k: 'editObj'; obj?: Objetivo }
  | { k: 'editAct'; act?: Activo }

const COLOR_IMP = '#FF6B6B'
const CONCEPTOS: { id: Concepto; nombre: string }[] = [
  { id: 'IVA', nombre: 'IVA' }, { id: 'IRPF', nombre: 'IRPF' }, { id: 'Otro', nombre: 'Otro' },
]

/** Pestaña Huchas: impuestos (DOME), objetivos de ahorro e inversiones (de Personal o de DOME). */
export function Huchas({ objetivos, activos, apartados }: Props) {
  const [hoja, setHoja] = useState<Hoja | null>(null)
  const [detalle, setDetalle] = useState<string | null>(null)
  const [concepto, setConcepto] = useState<Concepto | ''>('')
  const [activoElegido, setActivoElegido] = useState('')

  const porHucha = agruparPorHucha(apartados)
  const lista = (h: string) => porHucha.get(h) ?? []
  const saldo = (h: string) => saldoHucha(lista(h))
  const impuestos = saldo(HUCHA_IMPUESTOS)
  const anio = hoy().slice(0, 4)
  const pagadoAnio = (c: Concepto) =>
    lista(HUCHA_IMPUESTOS).filter((a) => a.tipo === 'pago' && a.concepto === c && a.fecha.startsWith(anio)).reduce((s, a) => s + a.importe, 0)
  const totalObjetivos = (c: CuentaId) => objetivos.filter((o) => o.cuenta === c).reduce((s, o) => s + Math.max(0, saldo(huchaObjetivo(o.id))), 0)
  const nombreCuenta = (c: CuentaId) => (c === 'dome' ? 'DOME' : 'Personal')
  const invertidoEn = (c: CuentaId) => activos.filter((a) => a.cuenta === c).reduce((s, a) => s + Math.max(0, saldo(huchaActivo(a.id))), 0)
  const totalInvertido = invertidoEn('personal') + invertidoEn('dome')
  const invEnDome = activos.some((a) => a.cuenta === 'dome')
  const gananciaRealizada = (aps: Apartado[]) => aps.filter((a) => a.tipo === 'venta').reduce((s, a) => s + (a.ganancia ?? 0), 0)
  const gananciaTotal = activos.reduce((s, a) => s + gananciaRealizada(lista(huchaActivo(a.id))), 0)

  const abrirAporteInv = (activo?: string) => { setActivoElegido(activo ?? activos[0]?.id ?? ''); setHoja({ k: 'aporteInv', activo }) }
  const abrirPago = () => { setConcepto(''); setHoja({ k: 'pagoImp' }) }
  /** Tocar un apunte del historial: se abre para corregirlo */
  const editarAp = (a: Apartado) => {
    if (a.tipo === 'venta') setHoja({ k: 'venta', ap: a })
    else if (a.tipo === 'previo') setHoja({ k: 'editAct', act: activos.find((x) => huchaActivo(x.id) === a.hucha) })
    else { if (a.concepto) setConcepto(a.concepto); setHoja({ k: 'editAp', ap: a }) }
  }

  const objDetalle = detalle?.startsWith('obj:') ? objetivos.find((o) => huchaObjetivo(o.id) === detalle) : undefined
  const actDetalle = detalle?.startsWith('inv:') ? activos.find((a) => huchaActivo(a.id) === detalle) : undefined

  return (
    <div className="px-4">
      <h1 className="pt-2 font-display text-[24px] font-bold">Huchas</h1>
      <p className="mt-1 text-[14px] leading-snug text-suave">Lo que metes aquí sigue siendo tuyo, pero deja de estar disponible para gastar.</p>

      {/* ───── Impuestos ───── */}
      <Titulo>Impuestos · DOME</Titulo>
      <section className="rounded-3xl bg-tarjeta p-5">
        <button type="button" onClick={() => setDetalle(HUCHA_IMPUESTOS)} className="flex w-full items-center gap-3 text-left">
          <IconoCategoria icono="hacienda" color={COLOR_IMP} size={44} />
          <span className="flex-1">
            <span className="block text-[15px] font-medium">Hucha de Hacienda</span>
            <span className={`num block font-display text-[28px] font-bold leading-tight ${impuestos < 0 ? 'text-gasto' : ''}`}>{eur(impuestos)}</span>
          </span>
          <History size={20} className="text-suave" aria-label="Ver historial" />
        </button>
        <p className="num mt-3 text-[13px] text-suave">
          Pagado en {anio}: IVA {eur(pagadoAnio('IVA'), { decimals: false })} · IRPF {eur(pagadoAnio('IRPF'), { decimals: false })}
          {pagadoAnio('Otro') > 0 && <> · Otro {eur(pagadoAnio('Otro'), { decimals: false })}</>}
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setHoja({ k: 'apartarImp' })} className="pulsable flex h-12 items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl bg-acento/15 text-[14px] font-semibold text-acento">
            <ArrowDownToLine size={16} /> Apartar
          </button>
          <button type="button" onClick={abrirPago} className="pulsable flex h-12 items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl bg-gasto/15 text-[14px] font-semibold text-gasto">
            <Landmark size={16} /> Pagado a Hacienda
          </button>
        </div>
      </section>

      {/* ───── Objetivos ───── */}
      <Titulo>Objetivos de ahorro</Titulo>
      {objetivos.length > 0 && (
        <p className="num -mt-1 mb-2 px-1 text-[14px] text-suave">
          {(['personal', 'dome'] as const).filter((c) => objetivos.some((o) => o.cuenta === c))
            .map((c) => <span key={c} className="mr-3 inline-block">{nombreCuenta(c)}: <b className="text-texto">{eur(totalObjetivos(c))}</b></span>)}
        </p>
      )}
      <div className="space-y-3">
        {objetivos.map((o) => {
          const s = saldo(huchaObjetivo(o.id))
          const pct = o.meta > 0 ? Math.min(100, Math.round((s / o.meta) * 100)) : 0
          return (
            <button key={o.id} type="button" onClick={() => setDetalle(huchaObjetivo(o.id))} className="pulsable block w-full rounded-3xl bg-tarjeta p-5 text-left">
              <span className="flex items-center gap-3">
                <IconoCategoria icono={o.icono} color={o.color} size={44} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="truncate text-[16px] font-semibold">{o.nombre}</span>
                    <EtiquetaCuenta cuenta={o.cuenta} />
                  </span>
                  <span className="num block text-[13px] text-suave">{eur(s)} de {eur(o.meta, { decimals: false })}</span>
                </span>
                <span className="num text-[20px] font-bold" style={{ color: o.color }}>{pct}%</span>
              </span>
              <span className="mt-3 block h-2.5 overflow-hidden rounded-full bg-elevado">
                <span className="block h-full rounded-full transition-[width] duration-500" style={{ width: `${pct}%`, background: o.color }} />
              </span>
            </button>
          )
        })}
      </div>
      <button type="button" onClick={() => setHoja({ k: 'editObj' })} className="pulsable mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-borde py-3.5 text-[15px] font-semibold text-suave">
        <Plus size={18} /> Nuevo objetivo
      </button>

      {/* ───── Inversiones ───── */}
      <Titulo>Inversiones</Titulo>
      <section className="rounded-3xl bg-tarjeta p-5">
        <p className="text-[13px] text-suave">Aportado (lo que has puesto tú)</p>
        <p className="num font-display text-[28px] font-bold leading-tight">{eur(totalInvertido)}</p>
        {invEnDome && (
          <p className="num text-[13px] text-suave">
            Personal <b className="text-texto">{eur(invertidoEn('personal'))}</b> · DOME <b className="text-texto">{eur(invertidoEn('dome'))}</b>
          </p>
        )}
        {gananciaTotal !== 0 && (
          <p className={`num mt-1 text-[13px] ${gananciaTotal > 0 ? 'text-ingreso' : 'text-gasto'}`}>
            {gananciaTotal > 0 ? 'Ganancias' : 'Pérdidas'} en ventas: {eur(gananciaTotal, { sign: true })}
          </p>
        )}
        <p className="mt-1 text-[12px] text-suave">El valor actual lo ves en tu broker.</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button type="button" disabled={activos.length === 0} onClick={() => abrirAporteInv()} className="pulsable flex h-12 items-center justify-center gap-2 rounded-2xl bg-ingreso/15 text-[15px] font-semibold text-ingreso disabled:opacity-35">
            <ArrowDownToLine size={18} /> Aportar
          </button>
          <button type="button" disabled={activos.length === 0} onClick={() => setHoja({ k: 'venta' })} className="pulsable flex h-12 items-center justify-center gap-2 rounded-2xl bg-elevado text-[15px] font-semibold disabled:opacity-35">
            <TrendingUp size={18} /> Vender
          </button>
        </div>
      </section>
      {activos.length > 0 && (
        <div className="mt-3 overflow-hidden rounded-3xl bg-tarjeta">
          {activos.map((a) => {
            const aps = lista(huchaActivo(a.id))
            const n = aps.filter((x) => x.tipo === 'aporte').length
            const previo = aps.some((x) => x.tipo === 'previo')
            return (
              <button key={a.id} type="button" onClick={() => setDetalle(huchaActivo(a.id))} className="pulsable flex w-full items-center gap-3 px-4 py-3 text-left active:bg-elevado">
                <IconoCategoria icono={a.icono} color={a.color} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="truncate text-[15px] font-medium">{a.nombre}</span>
                    <EtiquetaCuenta cuenta={a.cuenta} />
                  </span>
                  <span className="block text-[13px] text-suave">{n} {n === 1 ? 'aportación' : 'aportaciones'}{previo && ' + previo'}</span>
                </span>
                <span className="num text-[15px] font-semibold">{eur(Math.max(0, saldoHucha(aps)))}</span>
              </button>
            )
          })}
        </div>
      )}
      <button type="button" onClick={() => setHoja({ k: 'editAct' })} className="pulsable mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-borde py-3.5 text-[15px] font-semibold text-suave">
        <Plus size={18} /> Nuevo activo (Bitcoin, una acción…)
      </button>

      {/* ───── Detalles ───── */}
      {detalle === HUCHA_IMPUESTOS && (
        <Detalle titulo="Hucha de Hacienda" aps={lista(HUCHA_IMPUESTOS)} onEditar={editarAp} onCerrar={() => setDetalle(null)}
          cabecera={
            <>
              <IconoCategoria icono="hacienda" color={COLOR_IMP} size={56} />
              <p className="num mt-2 font-display text-[36px] font-bold">{eur(impuestos)}</p>
              <p className="text-[13px] text-suave">Apartado ahora mismo</p>
              <ResumenAnios aps={lista(HUCHA_IMPUESTOS)} />
            </>
          }
          pie={
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setHoja({ k: 'apartarImp' })} className="pulsable h-14 rounded-2xl bg-acento text-[16px] font-semibold text-black">Apartar</button>
              <button type="button" onClick={abrirPago} className="pulsable h-14 rounded-2xl bg-gasto text-[16px] font-semibold text-black">Pagado a Hacienda</button>
            </div>
          }
        />
      )}
      {objDetalle && (() => {
        const s = saldo(huchaObjetivo(objDetalle.id))
        const falta = objDetalle.meta - s
        return (
          <Detalle titulo={objDetalle.nombre} aps={lista(huchaObjetivo(objDetalle.id))} onEditar={editarAp} onCerrar={() => setDetalle(null)}
            derecha={<BotonEditar onClick={() => setHoja({ k: 'editObj', obj: objDetalle })} />}
            cabecera={
              <>
                <IconoCategoria icono={objDetalle.icono} color={objDetalle.color} size={56} />
                <p className="num mt-2 font-display text-[36px] font-bold">{eur(s)}</p>
                <p className="num text-[13px] text-suave">de {eur(objDetalle.meta)} · {falta > 0 ? `te faltan ${eur(falta)}` : '¡conseguido! 🎉'}</p>
                <span className="mt-3 block h-3 w-full overflow-hidden rounded-full bg-elevado">
                  <span className="block h-full rounded-full" style={{ width: `${objDetalle.meta > 0 ? Math.min(100, (s / objDetalle.meta) * 100) : 0}%`, background: objDetalle.color }} />
                </span>
              </>
            }
            pie={
              <div className="grid grid-cols-2 gap-2">
                <button type="button" disabled={s <= 0} onClick={() => setHoja({ k: 'objetivo', id: objDetalle.id, tipo: 'retirada' })} className="pulsable h-14 rounded-2xl bg-elevado text-[16px] font-semibold disabled:opacity-35">Sacar</button>
                <button type="button" onClick={() => setHoja({ k: 'objetivo', id: objDetalle.id, tipo: 'aporte' })} className="pulsable h-14 rounded-2xl bg-ingreso text-[16px] font-semibold text-black">Aportar</button>
              </div>
            }
          />
        )
      })()}
      {actDetalle && (() => {
        const aps = lista(huchaActivo(actDetalle.id))
        const g = gananciaRealizada(aps)
        return (
          <Detalle titulo={actDetalle.nombre} aps={aps} onEditar={editarAp} onCerrar={() => setDetalle(null)}
            derecha={<BotonEditar onClick={() => setHoja({ k: 'editAct', act: actDetalle })} />}
            cabecera={
              <>
                <IconoCategoria icono={actDetalle.icono} color={actDetalle.color} size={56} />
                <p className="num mt-2 font-display text-[36px] font-bold">{eur(Math.max(0, saldoHucha(aps)))}</p>
                <p className="text-[13px] text-suave">Aportado (coste) que sigue invertido</p>
                {g !== 0 && <p className={`num mt-1 text-[14px] font-medium ${g > 0 ? 'text-ingreso' : 'text-gasto'}`}>{g > 0 ? 'Ganancias' : 'Pérdidas'} en ventas: {eur(g, { sign: true })}</p>}
              </>
            }
            pie={
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setHoja({ k: 'venta', activo: actDetalle.id })} className="pulsable h-14 rounded-2xl bg-elevado text-[16px] font-semibold">Vender</button>
                <button type="button" onClick={() => abrirAporteInv(actDetalle.id)} className="pulsable h-14 rounded-2xl bg-ingreso text-[16px] font-semibold text-black">Aportar</button>
              </div>
            }
          />
        )
      })()}

      {/* ───── Hojas ───── */}
      {hoja?.k === 'apartarImp' && (
        <HojaCantidad titulo="Apartar para impuestos" subtitulo={<>De DOME a la hucha de Hacienda · ahora: <b className="num text-texto">{eur(impuestos)}</b></>}
          onGuardar={(i, f, n) => apartar(HUCHA_IMPUESTOS, 'aporte', i, f, n)} onCerrar={() => setHoja(null)} />
      )}
      {hoja?.k === 'pagoImp' && (
        <HojaCantidad titulo="Pagado a Hacienda" color="rojo" listo={!!concepto}
          subtitulo={<>Sale de la hucha (<b className="num text-texto">{eur(impuestos)}</b>) y se apunta como gasto «Impuestos» en DOME</>}
          extra={<Chips valor={concepto} opciones={CONCEPTOS.map((c) => ({ ...c, color: COLOR_IMP }))} onChange={setConcepto} />}
          onGuardar={(i, f, n) => pagarHacienda(i, f, concepto as Concepto, n)} onCerrar={() => setHoja(null)} />
      )}
      {hoja?.k === 'objetivo' && (() => {
        const o = objetivos.find((x) => x.id === hoja.id)
        const aportar = hoja.tipo === 'aporte'
        return (
          <HojaCantidad titulo={aportar ? `Aportar a ${o?.nombre ?? ''}` : `Sacar de ${o?.nombre ?? ''}`} color={aportar ? 'verde' : 'azul'}
            subtitulo={`${aportar ? 'Pasa de tu disponible de' : 'Vuelve a tu disponible de'} ${nombreCuenta(o?.cuenta ?? 'personal')}${aportar ? ' al objetivo' : ''}`}
            onGuardar={(i, f, n) => apartar(huchaObjetivo(hoja.id), hoja.tipo, i, f, n)} onCerrar={() => setHoja(null)} />
        )
      })()}
      {hoja?.k === 'aporteInv' && (
        <HojaCantidad titulo="Aportar a inversión" color="verde" listo={!!activoElegido}
          subtitulo={`Lo que pagaste en euros (sale de tu disponible de ${nombreCuenta(activos.find((a) => a.id === activoElegido)?.cuenta ?? 'personal')})`}
          extra={<Chips valor={activoElegido} opciones={activos.map((a) => ({ id: a.id, nombre: a.nombre, color: a.color }))} onChange={setActivoElegido} />}
          onGuardar={(i, f, n) => apartar(huchaActivo(activoElegido), 'aporte', i, f, n)} onCerrar={() => setHoja(null)} />
      )}
      {hoja?.k === 'venta' && <PantallaVenta activos={activos} apartados={apartados} activoInicial={hoja.activo} venta={hoja.ap} onCerrar={() => setHoja(null)} />}
      {hoja?.k === 'editAp' && (() => {
        const a = hoja.ap
        const pago = a.tipo === 'pago'
        const titulo = pago ? 'Editar pago a Hacienda' : a.tipo === 'retirada' ? 'Editar lo sacado' : 'Editar lo aportado'
        return (
          <HojaCantidad titulo={titulo} color={pago ? 'rojo' : a.tipo === 'retirada' ? 'azul' : 'verde'} listo={!pago || !!concepto}
            inicial={{ importe: a.importe, fecha: a.fecha, nota: a.nota }}
            subtitulo={pago ? 'Su gasto «Impuestos» en DOME cambia a la vez' : undefined}
            extra={pago ? <Chips valor={concepto} opciones={CONCEPTOS.map((c) => ({ ...c, color: COLOR_IMP }))} onChange={setConcepto} /> : undefined}
            textoBorrar={a.movimiento ? 'También se borrará el gasto «Impuestos» que creó.' : undefined}
            onBorrar={() => borrarApartado(a.id)}
            onGuardar={(i, f, n) => editarApartado(a.id, { importe: i, fecha: f, nota: n, ...(pago ? { concepto: concepto as Concepto } : {}) })}
            onCerrar={() => setHoja(null)} />
        )
      })()}
      {hoja?.k === 'editObj' && <EditorObjetivo objetivo={hoja.obj} vacio={!hoja.obj || saldo(huchaObjetivo(hoja.obj.id)) === 0} onCerrar={(borrado) => { setHoja(null); if (borrado) setDetalle(null) }} />}
      {hoja?.k === 'editAct' && <EditorActivo activo={hoja.act} apartados={apartados} onCerrar={(borrado) => { setHoja(null); if (borrado) setDetalle(null) }} />}
    </div>
  )
}

function EtiquetaCuenta({ cuenta }: { cuenta: CuentaId }) {
  return <span className="shrink-0 rounded-full bg-elevado px-2 py-0.5 text-[11px] font-semibold text-suave">{cuenta === 'dome' ? 'DOME' : 'Personal'}</span>
}

function BotonEditar({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label="Editar" className="pulsable flex h-10 w-10 items-center justify-center rounded-full bg-tarjeta">
      <Pencil size={17} />
    </button>
  )
}

/** Resumen por año de lo apartado y lo pagado a Hacienda */
function ResumenAnios({ aps }: { aps: Apartado[] }) {
  const anios = [...new Set(aps.map((a) => a.fecha.slice(0, 4)))].sort().reverse().slice(0, 3)
  if (anios.length === 0) return null
  const suma = (anio: string, f: (a: Apartado) => boolean) => aps.filter((a) => a.fecha.startsWith(anio) && f(a)).reduce((s, a) => s + a.importe, 0)
  return (
    <div className="mt-4 w-full overflow-hidden rounded-2xl bg-tarjeta text-left">
      <div className="grid grid-cols-5 gap-1 border-b border-white/5 px-4 py-2 text-[11px] font-semibold uppercase tracking-wide text-suave">
        <span>Año</span><span className="text-right">Apartado</span><span className="text-right">IVA</span><span className="text-right">IRPF</span><span className="text-right">Otro</span>
      </div>
      {anios.map((y) => (
        <div key={y} className="num grid grid-cols-5 gap-1 px-4 py-2 text-[13px]">
          <span className="font-semibold">{y}</span>
          <span className="text-right">{eur(suma(y, (a) => a.tipo === 'aporte'), { decimals: false })}</span>
          <span className="text-right">{eur(suma(y, (a) => a.tipo === 'pago' && a.concepto === 'IVA'), { decimals: false })}</span>
          <span className="text-right">{eur(suma(y, (a) => a.tipo === 'pago' && a.concepto === 'IRPF'), { decimals: false })}</span>
          <span className="text-right">{eur(suma(y, (a) => a.tipo === 'pago' && a.concepto === 'Otro'), { decimals: false })}</span>
        </div>
      ))}
    </div>
  )
}

/** Pantalla de detalle de una hucha: cabecera + historial (tocar un apunte para corregirlo o borrarlo) */
function Detalle({ titulo, aps, cabecera, pie, derecha, onEditar, onCerrar }: {
  titulo: string
  aps: Apartado[]
  cabecera: React.ReactNode
  pie: React.ReactNode
  derecha?: React.ReactNode
  onEditar: (a: Apartado) => void
  onCerrar: () => void
}) {
  const orden = [...aps].sort((a, b) => (a.fecha === b.fecha ? b.creado - a.creado : a.fecha < b.fecha ? 1 : -1))
  return (
    <Pantalla titulo={titulo} onCerrar={onCerrar} derecha={derecha} pie={pie}>
      <div className="mt-3 flex flex-col items-center text-center">{cabecera}</div>
      <Titulo>Historial</Titulo>
      {orden.length === 0 ? (
        <p className="rounded-3xl bg-tarjeta p-6 text-center text-[15px] text-suave">Todavía no hay movimientos.</p>
      ) : (
        <div className="overflow-hidden rounded-3xl bg-tarjeta">
          {orden.map((a) => <FilaApartado key={a.id} a={a} onClick={() => onEditar(a)} />)}
        </div>
      )}
      <p className="mt-2 px-1 text-[12px] text-suave">Toca un apunte para corregirlo o borrarlo.</p>
    </Pantalla>
  )
}

function FilaApartado({ a, onClick }: { a: Apartado; onClick: () => void }) {
  const info: Record<Apartado['tipo'], { titulo: string; Icono: typeof Landmark; color: string; signo: 1 | -1 }> = {
    aporte: { titulo: 'Aportado', Icono: ArrowDownToLine, color: '#34C77B', signo: 1 },
    previo: { titulo: 'Ya invertido antes', Icono: History, color: '#5E9EFF', signo: 1 },
    retirada: { titulo: 'Sacado', Icono: ArrowUpFromLine, color: '#FF9F43', signo: -1 },
    pago: { titulo: `Pago ${a.concepto ?? ''}`, Icono: Landmark, color: '#FF6B6B', signo: -1 },
    venta: { titulo: 'Venta', Icono: TrendingUp, color: '#A78BFA', signo: -1 },
  }
  const { titulo, Icono, color, signo } = info[a.tipo]
  const importe = a.tipo === 'venta' ? costeVenta(a) : a.importe
  const sub = [
    fechaCorta(a.fecha),
    a.tipo === 'venta' ? `recibido ${eur(a.importe)} · ${(a.ganancia ?? 0) >= 0 ? 'ganancia' : 'pérdida'} ${eur(Math.abs(a.ganancia ?? 0))}` : undefined,
    a.tipo === 'previo' ? undefined : a.nota,
  ].filter(Boolean).join(' · ')
  return (
    <button type="button" onClick={onClick} className="pulsable flex w-full items-center gap-3 px-4 py-3 text-left active:bg-elevado">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full" style={{ background: `${color}26`, color }}><Icono size={19} /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-medium">{titulo}</span>
        <span className="block truncate text-[13px] text-suave">{sub}</span>
      </span>
      <span className={`num shrink-0 text-[15px] font-semibold ${signo > 0 ? 'text-ingreso' : ''}`}>{eur(signo * importe, { sign: true })}</span>
    </button>
  )
}
