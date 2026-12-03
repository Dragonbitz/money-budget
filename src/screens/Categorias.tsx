import { useState } from 'react'
import { Pencil } from 'lucide-react'
import type { Categoria, Cuenta, CuentaId, Movimiento, Tipo } from '../db/types'
import { mesDe, nombreMes } from '../lib/dates'
import { eur } from '../lib/money'
import { ordenarMovimientos } from '../lib/datos'
import { IconoCategoria } from '../lib/icons'
import { SelectorMes } from '../components/SelectorMes'
import { FilaMovimiento } from '../components/FilaMovimiento'
import { Pantalla, Segmentos } from '../components/Pantalla'
import { Titulo } from '../components/Selectores'
import { EditorCategorias } from '../components/EditorCategorias'
import { GraficoColumnas } from '../components/GraficoColumnas'
import { mediaMesesCerrados, mesesHasta, totalCategoriaPorMes } from '../lib/estadisticas'
import { Evolucion } from './Evolucion'

interface Props {
  mes: string
  setMes: (m: string) => void
  cuentas: Cuenta[]
  categorias: Categoria[]
  movimientos: Movimiento[]
  onEditar: (m: Movimiento) => void
}

interface Fila {
  cat: Categoria
  total: number
  n: number
}

/** Pestaña Análisis: en qué se va el dinero del mes (por categoría) y cómo van los meses (evolución). */
export function Categorias({ mes, setMes, cuentas, categorias, movimientos, onEditar }: Props) {
  const [vista, setVista] = useState<'categorias' | 'evolucion'>('categorias')
  const [cuenta, setCuenta] = useState<CuentaId>('personal')
  const [tipo, setTipo] = useState<Tipo>('gasto')
  const [abierta, setAbierta] = useState<Categoria | null>(null)
  // Mes en el que se abrió el detalle: el gráfico se queda quieto aunque toques otro mes
  const [ancla, setAncla] = useState(mes)
  const [editar, setEditar] = useState(false)

  const delMes = movimientos.filter((m) => !m.inicial && m.cuenta === cuenta && m.tipo === tipo && mesDe(m.fecha) === mes)
  const porCat = new Map<string, Fila>()
  for (const c of categorias) if (c.cuenta === cuenta && c.tipo === tipo) porCat.set(c.id, { cat: c, total: 0, n: 0 })
  for (const m of delMes) {
    const f = porCat.get(m.categoria)
    if (f) { f.total += m.importe; f.n++ }
  }
  const filas = [...porCat.values()].filter((f) => f.total > 0).sort((a, b) => b.total - a.total)
  const vacias = [...porCat.values()].filter((f) => f.total === 0).sort((a, b) => a.cat.orden - b.cat.orden)
  const total = filas.reduce((s, f) => s + f.total, 0)
  const maximo = filas[0]?.total ?? 0
  const esGasto = tipo === 'gasto'

  // Detalle de una categoría: sus últimos 6 meses hasta el mes elegido
  const meses6 = mesesHasta(ancla, 6)
  const serieCat = abierta ? totalCategoriaPorMes(movimientos, abierta.id, meses6) : []
  const mediaCat = abierta ? mediaMesesCerrados(serieCat, meses6) : undefined

  const cabecera = (
    <>
      <div className="flex items-center justify-between pt-2">
        <h1 className="font-display text-[24px] font-bold">Análisis</h1>
        {vista === 'categorias' && <SelectorMes mes={mes} onChange={setMes} />}
      </div>
      <Segmentos valor={vista} opciones={[{ id: 'categorias', nombre: 'Por categoría' }, { id: 'evolucion', nombre: 'Evolución' }]} onChange={setVista} className="mt-3" />
    </>
  )

  if (vista === 'evolucion') {
    return (
      <div className="px-4">
        {cabecera}
        <Evolucion cuentas={cuentas} movimientos={movimientos}
          onVerMes={(m, a) => { setMes(m); if (a !== 'todas') setCuenta(a); setTipo('gasto'); setVista('categorias') }} />
      </div>
    )
  }

  return (
    <div className="px-4">
      {cabecera}
      <div className="mt-5 h-px bg-white/5" />

      <Segmentos valor={cuenta} opciones={cuentas.map((c) => ({ id: c.id, nombre: c.nombre }))} onChange={setCuenta} className="mt-3" />
      <Segmentos valor={tipo} opciones={[{ id: 'gasto', nombre: 'Gastos' }, { id: 'ingreso', nombre: 'Ingresos' }]} onChange={setTipo} className="mt-2" />

      <section className="mt-3 rounded-3xl bg-tarjeta p-5">
        <p className="text-[13px] text-suave">{esGasto ? 'Gastado' : 'Ingresado'} en {nombreMes(mes).toLowerCase()}</p>
        <p className={`num font-display text-[34px] font-bold leading-tight ${esGasto ? 'text-gasto' : 'text-ingreso'}`}>{eur(total)}</p>
        {/* Barra de reparto: cada trozo es una categoría (sin texto: las cifras están en la lista) */}
        {total > 0 && (
          <div className="mt-4 flex h-3 gap-[2px] overflow-hidden rounded-full" role="img" aria-label="Reparto por categoría (detalle en la lista)">
            {filas.map((f) => (
              <div key={f.cat.id} style={{ width: `${(f.total / total) * 100}%`, background: f.cat.color, minWidth: 3 }} />
            ))}
          </div>
        )}
      </section>

      {filas.length === 0 ? (
        <p className="mt-3 rounded-3xl bg-tarjeta p-6 text-center text-[15px] text-suave">
          No hay {esGasto ? 'gastos' : 'ingresos'} este mes en {cuentas.find((c) => c.id === cuenta)?.nombre}.
        </p>
      ) : (
        <div className="mt-3 overflow-hidden rounded-3xl bg-tarjeta">
          {filas.map((f) => {
            const pct = Math.round((f.total / total) * 100)
            return (
              <button key={f.cat.id} type="button" onClick={() => { setAncla(mes); setAbierta(f.cat) }} className="pulsable flex w-full items-center gap-3 px-4 py-3 text-left active:bg-elevado">
                <IconoCategoria icono={f.cat.icono} color={f.cat.color} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-[15px] font-medium">{f.cat.nombre}</span>
                    <span className="num shrink-0 text-[15px] font-semibold">{eur(f.total)}</span>
                  </span>
                  <span className="mt-1.5 flex items-center gap-2">
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-elevado">
                      <span className="block h-full rounded-full" style={{ width: `${(f.total / maximo) * 100}%`, background: f.cat.color }} />
                    </span>
                    <span className="num w-20 shrink-0 text-right text-[12px] text-suave">{pct}% · {f.n} mov.</span>
                  </span>
                </span>
              </button>
            )
          })}
        </div>
      )}

      {vacias.length > 0 && filas.length > 0 && (
        <p className="mt-3 px-1 text-[13px] text-suave">Sin movimientos: {vacias.map((f) => f.cat.nombre).join(', ')}.</p>
      )}

      <button type="button" onClick={() => setEditar(true)} className="pulsable mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-tarjeta py-3.5 text-[15px] font-semibold">
        <Pencil size={17} /> Editar categorías
      </button>

      {abierta && (
        <Pantalla titulo={abierta.nombre} onCerrar={() => setAbierta(null)}>
          <p className="mt-2 text-center text-[13px] text-suave">{cuentas.find((c) => c.id === cuenta)?.nombre}</p>
          <section className="mt-3 rounded-3xl bg-tarjeta p-5">
            <p className="text-[13px] text-suave">Últimos 6 meses · toca un mes para ver sus movimientos</p>
            <div className="mt-3">
              <GraficoColumnas meses={meses6} series={[{ nombre: abierta.nombre, color: abierta.color, valores: serieCat }]} sel={meses6.indexOf(mes)}
                onSel={(i) => setMes(meses6[i])} alto={140} />
            </div>
            {mediaCat && (
              <p className="num mt-2 text-[13px] text-suave">
                Media al mes: <b className="text-texto">{eur(mediaCat.media)}</b>
                <span> · {mediaCat.meses === 1 ? '1 mes cerrado' : `${mediaCat.meses} meses cerrados`}</span>
              </p>
            )}
          </section>
          <Titulo>{nombreMes(mes)} · {eur(serieCat[meses6.indexOf(mes)] ?? 0)}</Titulo>
          {delMes.some((m) => m.categoria === abierta.id) ? (
            <div className="overflow-hidden rounded-3xl bg-tarjeta">
              {ordenarMovimientos(delMes.filter((m) => m.categoria === abierta.id)).map((m) => (
                <FilaMovimiento key={m.id} m={m} cat={abierta} conFecha onClick={() => onEditar(m)} />
              ))}
            </div>
          ) : (
            <p className="rounded-3xl bg-tarjeta p-5 text-center text-[14px] text-suave">Sin movimientos este mes.</p>
          )}
        </Pantalla>
      )}

      {editar && <EditorCategorias categorias={categorias} cuentaInicial={cuenta} tipoInicial={tipo} onCerrar={() => setEditar(false)} />}
    </div>
  )
}
