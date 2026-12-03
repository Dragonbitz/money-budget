import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import type { Categoria, Cuenta, Movimiento } from '../db/types'

/** Lee los datos de la app y se actualiza sola cuando cambian. */
export function useDatos() {
  const cuentas = useLiveQuery(() => db.cuentas.orderBy('id').toArray(), [])
  const categorias = useLiveQuery(() => db.categorias.toArray(), [])
  const movimientos = useLiveQuery(() => db.movimientos.toArray(), [])
  const reglas = useLiveQuery(() => db.reglas.toArray(), [])
  const cargado = !!cuentas && !!categorias && !!movimientos && !!reglas
  return {
    cargado,
    cuentas: ordenarCuentas(cuentas ?? []),
    categorias: categorias ?? [],
    movimientos: movimientos ?? [],
    reglas: reglas ?? [],
  }
}

const ordenarCuentas = (c: Cuenta[]) => [...c].sort((a, b) => a.orden - b.orden)

export function mapaCategorias(cats: Categoria[]) {
  return new Map(cats.map((c) => [c.id, c]))
}

/** Más recientes primero */
export function ordenarMovimientos(m: Movimiento[]) {
  return [...m].sort((a, b) => (a.fecha === b.fecha ? b.creado - a.creado : a.fecha < b.fecha ? 1 : -1))
}

export function useAjuste<T>(clave: string, porDefecto: T): T {
  const a = useLiveQuery(() => db.ajustes.get(clave), [clave])
  return (a?.valor as T) ?? porDefecto
}
