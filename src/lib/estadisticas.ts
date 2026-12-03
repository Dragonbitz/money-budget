import type { CuentaId, Movimiento } from '../db/types'
import { mesActual, mesDe, sumarMeses } from './dates'

/** Qué se mira: una cuenta o las dos juntas */
export type Ambito = CuentaId | 'todas'

export interface TotalMes {
  mes: string
  ingresos: number
  gastos: number
}

/** Colores de los gráficos (comprobados para daltonismo sobre el fondo de las tarjetas). */
export const COLOR_INGRESOS = '#2fb5a0'
export const COLOR_GASTOS = '#f0624d'

/**
 * ¿Cuenta este movimiento en las estadísticas?
 * - El saldo inicial nunca (no es un ingreso de verdad).
 * - Con las dos cuentas juntas, el sueldo DOME → Personal tampoco: es dinero que cambia de bolsillo.
 */
function cuenta(m: Movimiento, ambito: Ambito) {
  if (m.inicial) return false
  if (ambito === 'todas') return !m.transferencia
  return m.cuenta === ambito
}

/** Los últimos n meses hasta "hasta" (incluido), del más antiguo al más reciente. */
export function mesesHasta(hasta: string, n: number) {
  return Array.from({ length: n }, (_, i) => sumarMeses(hasta, i - n + 1))
}

/** Ingresos y gastos de cada mes pedido. */
export function totalesPorMes(movs: Movimiento[], ambito: Ambito, meses: string[]): TotalMes[] {
  const t = new Map(meses.map((mes) => [mes, { mes, ingresos: 0, gastos: 0 }]))
  for (const m of movs) {
    if (!cuenta(m, ambito)) continue
    const f = t.get(mesDe(m.fecha))
    if (!f) continue
    if (m.tipo === 'ingreso') f.ingresos += m.importe
    else f.gastos += m.importe
  }
  return meses.map((mes) => t.get(mes)!)
}

/** Primer mes con algún movimiento (para no mostrar meses vacíos de antes de empezar). */
export function primerMesConDatos(movs: Movimiento[], ambito: Ambito): string | undefined {
  let primero: string | undefined
  for (const m of movs) {
    if (!cuenta(m, ambito)) continue
    const mes = mesDe(m.fecha)
    if (!primero || mes < primero) primero = mes
  }
  return primero
}

/** Total de una categoría en cada mes pedido. */
export function totalCategoriaPorMes(movs: Movimiento[], categoria: string, meses: string[]): number[] {
  const t = new Map(meses.map((mes) => [mes, 0]))
  for (const m of movs) {
    if (m.inicial || m.categoria !== categoria) continue
    const mes = mesDe(m.fecha)
    if (t.has(mes)) t.set(mes, t.get(mes)! + m.importe)
  }
  return meses.map((mes) => t.get(mes)!)
}

/**
 * Media mensual de los meses ya cerrados (el mes en curso está a medias y la falsearía).
 * Si todavía no hay ninguno cerrado, devuelve undefined.
 */
export function mediaMesesCerrados(valores: number[], meses: string[], desde?: string) {
  const actual = mesActual()
  const usar = valores.filter((_, i) => meses[i] < actual && (!desde || meses[i] >= desde))
  if (usar.length === 0) return undefined
  return { media: Math.round(usar.reduce((s, v) => s + v, 0) / usar.length), meses: usar.length }
}
