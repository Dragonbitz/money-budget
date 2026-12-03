import Dexie, { type EntityTable } from 'dexie'
import type { Ajuste, Categoria, Cuenta, Movimiento } from './types'
import { CUENTAS, categoriasPorDefecto } from './semilla'

// La base de datos vive DENTRO del teléfono (IndexedDB de Safari).
// Es como un archivador: cada "tabla" es un cajón.
export const db = new Dexie('money-budget') as Dexie & {
  cuentas: EntityTable<Cuenta, 'id'>
  categorias: EntityTable<Categoria, 'id'>
  movimientos: EntityTable<Movimiento, 'id'>
  ajustes: EntityTable<Ajuste, 'clave'>
}

db.version(1).stores({
  cuentas: 'id',
  categorias: 'id, cuenta, [cuenta+tipo]',
  movimientos: 'id, cuenta, fecha, [cuenta+fecha], categoria, transferencia, regla',
  ajustes: 'clave',
})

// La primera vez que se abre la app, se rellenan las cuentas y categorías por defecto.
db.on('populate', async (tx) => {
  await tx.table('cuentas').bulkAdd(CUENTAS)
  await tx.table('categorias').bulkAdd(categoriasPorDefecto())
})

export async function leerAjuste<T>(clave: string, porDefecto: T): Promise<T> {
  const a = await db.ajustes.get(clave)
  return (a?.valor as T) ?? porDefecto
}

export function guardarAjuste(clave: string, valor: unknown) {
  return db.ajustes.put({ clave, valor })
}

/** Pide a Safari que no borre los datos aunque falte espacio. */
export async function pedirAlmacenamientoPersistente(): Promise<boolean> {
  try {
    if (!navigator.storage?.persist) return false
    if (await navigator.storage.persisted()) return true
    return await navigator.storage.persist()
  } catch {
    return false
  }
}
