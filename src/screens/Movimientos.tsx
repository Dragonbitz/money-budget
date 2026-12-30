import { useState } from 'react'
import type { Categoria, Cuenta, CuentaId, Movimiento } from '../db/types'
import { mesDe, nombreDia } from '../lib/dates'
import { eur } from '../lib/money'
import { mapaCategorias, ordenarMovimientos } from '../lib/datos'
import { SelectorMes } from '../components/SelectorMes'
import { FilaMovimiento } from '../components/FilaMovimiento'

interface Props {
  mes: string
  setMes: (m: string) => void
  cuentas: Cuenta[]
  categorias: Categoria[]
  movimientos: Movimiento[]
  onEditar: (m: Movimiento) => void
}

export function Movimientos({ mes, setMes, cuentas, categorias, movimientos, onEditar }: Props) {
  const [filtro, setFiltro] = useState<CuentaId | 'todas'>('todas')
  const cats = mapaCategorias(categorias)
  const nombres = new Map(cuentas.map((c) => [c.id, c.nombre]))

  const lista = ordenarMovimientos(
    movimientos.filter((m) => mesDe(m.fecha) === mes && (filtro === 'todas' || m.cuenta === filtro)),
  )
  // Con "Todas", el sueldo DOME → Personal no cuenta: es tu dinero cambiando de bolsillo,
  // no algo ganado ni gastado (igual que en Inicio y en Análisis → Juntas).
  // En Personal o DOME sí cuenta: para cada cuenta por separado es un ingreso o un gasto real.
  const cuenta = (m: Movimiento) => !m.inicial && !(filtro === 'todas' && m.transferencia)
  const ingresos = lista.filter((m) => m.tipo === 'ingreso' && cuenta(m)).reduce((s, m) => s + m.importe, 0)
  const gastos = lista.filter((m) => m.tipo === 'gasto' && cuenta(m)).reduce((s, m) => s + m.importe, 0)

  // Agrupar por día
  const dias: [string, Movimiento[]][] = []
  for (const m of lista) {
    const ult = dias[dias.length - 1]
    if (ult && ult[0] === m.fecha) ult[1].push(m)
    else dias.push([m.fecha, [m]])
  }

  return (
    <div className="px-4">
      <div className="flex items-center justify-between pt-2">
        <h1 className="font-display text-[24px] font-bold">Movimientos</h1>
        <SelectorMes mes={mes} onChange={setMes} />
      </div>

      <div className="mt-3 flex rounded-full bg-tarjeta p-1 text-[14px] font-semibold">
        {[{ id: 'todas' as const, nombre: 'Todas' }, ...cuentas].map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setFiltro(c.id)}
            className={`flex-1 rounded-full py-2 transition-colors ${filtro === c.id ? 'bg-elevado text-texto' : 'text-suave'}`}
          >
            {c.nombre}
          </button>
        ))}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-tarjeta px-4 py-3">
          <span className="text-[13px] text-suave">Ingresos</span>
          <span className="num block text-[19px] font-semibold text-ingreso">{eur(ingresos)}</span>
        </div>
        <div className="rounded-2xl bg-tarjeta px-4 py-3">
          <span className="text-[13px] text-suave">Gastos</span>
          <span className="num block text-[19px] font-semibold text-gasto">{eur(gastos)}</span>
        </div>
      </div>
      {filtro === 'todas' && lista.some((m) => m.transferencia) && (
        <p className="mt-2 px-1 text-[12px] text-suave">Sin contar el sueldo DOME → Personal (no es dinero ganado ni gastado).</p>
      )}

      {dias.length === 0 ? (
        <p className="mt-6 rounded-3xl bg-tarjeta p-6 text-center text-[15px] text-suave">No hay movimientos este mes.</p>
      ) : (
        dias.map(([fecha, ms]) => {
          const neto = ms.reduce((s, m) => s + (m.tipo === 'ingreso' ? m.importe : -m.importe), 0)
          return (
            <section key={fecha} className="mt-5">
              <div className="mb-1.5 flex items-baseline justify-between px-1">
                <h2 className="text-[14px] font-semibold text-suave">{nombreDia(fecha)}</h2>
                <span className="num text-[13px] text-suave">{eur(neto, { sign: true })}</span>
              </div>
              <div className="overflow-hidden rounded-3xl bg-tarjeta">
                {ms.map((m) => (
                  <FilaMovimiento
                    key={m.id}
                    m={m}
                    cat={cats.get(m.categoria)}
                    nombreCuenta={filtro === 'todas' ? nombres.get(m.cuenta) : undefined}
                    onClick={() => onEditar(m)}
                  />
                ))}
              </div>
            </section>
          )
        })
      )}
    </div>
  )
}
