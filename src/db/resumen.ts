import type { CuentaId, Movimiento } from './types'
import type { Reservas } from './huchas'
import { hoy, mesDe } from '../lib/dates'

export interface Resumen {
  ingresosMes: number
  gastosMes: number
  /** Todo el dinero de la cuenta: ingresos − gastos hasta hoy (incluye el saldo inicial) */
  saldo: number
  /** Lo que puedes gastar: saldo − lo apartado en huchas */
  disponible: number
  /** Lo apartado en huchas de esta cuenta */
  apartado: number
}

export function resumenCuenta(movs: Movimiento[], cuenta: CuentaId | 'todas', mes: string, res?: Reservas): Resumen {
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
  const r = res ?? { dome: 0, personal: 0, previoPersonal: 0, previoDome: 0 }
  // Lo invertido antes de empezar también es tuyo: suma al saldo de su cuenta (y está en su hucha)
  if (cuenta !== 'dome') saldo += r.previoPersonal
  if (cuenta !== 'personal') saldo += r.previoDome
  const apartado = cuenta === 'dome' ? r.dome : cuenta === 'personal' ? r.personal : r.dome + r.personal
  return { ingresosMes, gastosMes, saldo, disponible: saldo - apartado, apartado }
}
