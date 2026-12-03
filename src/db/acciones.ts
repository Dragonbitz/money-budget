import { db, guardarAjuste } from './db'
import type { CuentaId, Movimiento, Tipo } from './types'

export interface DatosMovimiento {
  cuenta: CuentaId
  tipo: Tipo
  importe: number
  categoria: string
  fecha: string
  nota?: string
}

export async function crearMovimiento(d: DatosMovimiento) {
  const ahora = Date.now()
  const m: Movimiento = { id: crypto.randomUUID(), ...limpiar(d), creado: ahora, editado: ahora }
  await db.transaction('rw', db.movimientos, db.ajustes, async () => {
    await db.movimientos.add(m)
    await recordarUltimos(d)
  })
  return m
}

export async function editarMovimiento(id: string, d: DatosMovimiento) {
  const previo = await db.movimientos.get(id)
  if (!previo) return
  const { nota: _n, ...resto } = previo
  await db.transaction('rw', db.movimientos, db.ajustes, async () => {
    await db.movimientos.put({ ...resto, ...limpiar(d), editado: Date.now() })
    await recordarUltimos(d)
  })
}

export function borrarMovimiento(id: string) {
  return db.movimientos.delete(id)
}

function limpiar(d: DatosMovimiento) {
  const nota = d.nota?.trim()
  return { cuenta: d.cuenta, tipo: d.tipo, importe: d.importe, categoria: d.categoria, fecha: d.fecha, ...(nota ? { nota } : {}) }
}

/** La app recuerda la última cuenta y la última categoría usadas para preseleccionarlas. */
async function recordarUltimos(d: DatosMovimiento) {
  await guardarAjuste(`ultimaCuenta:${d.tipo}`, d.cuenta)
  await guardarAjuste(`ultimaCategoria:${d.cuenta}:${d.tipo}`, d.categoria)
}

/** Saldo inicial: un ingreso especial por cuenta. Importe 0 = quitarlo. */
export async function fijarSaldoInicial(cuenta: CuentaId, importe: number, fecha: string) {
  const actual = await db.movimientos.where('cuenta').equals(cuenta).filter((m) => !!m.inicial).first()
  if (importe <= 0) {
    if (actual) await db.movimientos.delete(actual.id)
    return
  }
  const ahora = Date.now()
  await db.movimientos.put({
    id: actual?.id ?? crypto.randomUUID(),
    cuenta, tipo: 'ingreso', importe, categoria: '', fecha, inicial: true,
    creado: actual?.creado ?? ahora, editado: ahora,
  })
}
