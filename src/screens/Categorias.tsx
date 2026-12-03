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
import { EditorCategorias } from '../components/EditorCategorias'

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

/** En qué se va (o de dónde viene) el dinero del mes, por categoría. */
export function Categorias({ mes, setMes, cuentas, categorias, movimientos, onEditar }: Props) {
  const [cuenta, setCuenta] = useState<CuentaId>('personal')
  const [tipo, setTipo] = useState<Tipo>('gasto')
  const [abierta, setAbierta] = useState<Categoria | null>(null)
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

  return (
    <div className="px-4">
      <div className="flex items-center justify-between pt-2">
        <h1 className="font-display text-[24px] font-bold">Categorías</h1>
        <SelectorMes mes={mes} onChange={setMes} />
      </div>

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
              <button key={f.cat.id} type="button" onClick={() => setAbierta(f.cat)} className="pulsable flex w-full items-center gap-3 px-4 py-3 text-left active:bg-elevado">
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
          <p className="mt-2 text-center text-[13px] text-suave">{nombreMes(mes)} · {cuentas.find((c) => c.id === cuenta)?.nombre}</p>
          <div className="mt-3 overflow-hidden rounded-3xl bg-tarjeta">
            {ordenarMovimientos(delMes.filter((m) => m.categoria === abierta.id)).map((m) => (
              <FilaMovimiento key={m.id} m={m} cat={abierta} conFecha onClick={() => onEditar(m)} />
            ))}
          </div>
        </Pantalla>
      )}

      {editar && <EditorCategorias categorias={categorias} cuentaInicial={cuenta} tipoInicial={tipo} onCerrar={() => setEditar(false)} />}
    </div>
  )
}
