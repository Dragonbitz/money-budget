import type { CuentaId, Movimiento } from './types'
import { hoy, mesDe } from '../lib/dates'

export interface Resumen {
  ingresosMes: number
  gastosMes: number
  /** Todo el dinero de la cuenta: ingresos − gastos hasta hoy (incluye el saldo inicial) */
  saldo: number
  /** Lo que puedes gastar: saldo − lo apartado en huchas (las huchas llegan en la fase 3) */
  disponible: number
}

export function resumenCuenta(movs: Movimiento[], cuenta: CuentaId | 'todas', mes: string): Resumen {
  const h = hoy()
  let ingresosMes = 0, gastosMes = 0, saldo = 0
  for (const m of movs) {
    if (cuenta !== 'todas' && m.cuenta !== cuenta) continue
    const signo = m.tipo === 'ingreso' ? 1 : -1
    if (m.fecha <= h) saldo += signo * m.importe
    if (m.inicial) continue
    // En el total conjunto, el salario del estudio (transferencia) no cuenta doble
    if (cuenta === 'todas' && m.transferencia) continue
    if (mesDe(m.fecha) === mes) {
      if (m.tipo === 'ingreso') ingresosMes += m.importe
      else gastosMes += m.importe
    }
  }
  return { ingresosMes, gastosMes, saldo, disponible: saldo }
}
