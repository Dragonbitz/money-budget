import Dexie, { type EntityTable } from 'dexie'
import type { Activo, Ajuste, Apartado, Categoria, Cuenta, Generado, Movimiento, Objetivo, Regla } from './types'
import { CUENTAS, categoriasPorDefecto } from './semilla'

// La base de datos vive DENTRO del teléfono (IndexedDB de Safari).
// Es como un archivador: cada "tabla" es un cajón.
export const db = new Dexie('money-budget') as Dexie & {
  cuentas: EntityTable<Cuenta, 'id'>
  categorias: EntityTable<Categoria, 'id'>
  movimientos: EntityTable<Movimiento, 'id'>
  ajustes: EntityTable<Ajuste, 'clave'>
  reglas: EntityTable<Regla, 'id'>
  generados: EntityTable<Generado, 'clave'>
  objetivos: EntityTable<Objetivo, 'id'>
  activos: EntityTable<Activo, 'id'>
  apartados: EntityTable<Apartado, 'id'>
}

db.version(1).stores({
  cuentas: 'id',
  categorias: 'id, cuenta, [cuenta+tipo]',
  movimientos: 'id, cuenta, fecha, [cuenta+fecha], categoria, transferencia, regla',
  ajustes: 'clave',
})

// Versión 2: en DOME, "Plataformas" pasa a llamarse "Suscripciones" (apps de trabajo).
// Se aplica sola en el iPhone al actualizar, sin tocar tus movimientos.
db.version(2)
  .stores({
    cuentas: 'id',
    categorias: 'id, cuenta, [cuenta+tipo]',
    movimientos: 'id, cuenta, fecha, [cuenta+fecha], categoria, transferencia, regla',
    ajustes: 'clave',
  })
  .upgrade(async (tx) => {
    await tx
      .table('categorias')
      .where('cuenta')
      .anyOf('dome', 'personal')
      .modify((c: { cuenta: string; nombre: string; clave?: string }) => {
        if (c.cuenta === 'dome' && c.nombre === 'Plataformas') c.nombre = 'Suscripciones'
        if (c.nombre === 'Suscripciones') c.clave = 'suscripciones'
      })
  })

// Versión 3: gastos fijos automáticos (reglas) y su registro de "ya apuntado".
db.version(3).stores({
  cuentas: 'id',
  categorias: 'id, cuenta, [cuenta+tipo]',
  movimientos: 'id, cuenta, fecha, [cuenta+fecha], categoria, transferencia, regla',
  ajustes: 'clave',
  reglas: 'id',
  generados: 'clave, regla',
})

// Versión 4: huchas (objetivos de ahorro, impuestos e inversiones).
db.version(4).stores({
  cuentas: 'id',
  categorias: 'id, cuenta, [cuenta+tipo]',
  movimientos: 'id, cuenta, fecha, [cuenta+fecha], categoria, transferencia, regla',
  ajustes: 'clave',
  reglas: 'id',
  generados: 'clave, regla',
  objetivos: 'id',
  activos: 'id',
  apartados: 'id, hucha, fecha',
})

// Versión 5: cada objetivo pertenece a una cuenta (los que ya existían, a Personal).
db.version(5)
  .stores({
    cuentas: 'id',
    categorias: 'id, cuenta, [cuenta+tipo]',
    movimientos: 'id, cuenta, fecha, [cuenta+fecha], categoria, transferencia, regla',
    ajustes: 'clave',
    reglas: 'id',
    generados: 'clave, regla',
    objetivos: 'id',
    activos: 'id',
    apartados: 'id, hucha, fecha',
  })
  .upgrade((tx) =>
    tx.table('objetivos').toCollection().modify((o: { cuenta?: string }) => {
      o.cuenta ??= 'personal'
    }),
  )

// Versión 6: cada activo de inversión pertenece a una cuenta (los que ya existían, a Personal).
db.version(6)
  .stores({
    cuentas: 'id',
    categorias: 'id, cuenta, [cuenta+tipo]',
    movimientos: 'id, cuenta, fecha, [cuenta+fecha], categoria, transferencia, regla',
    ajustes: 'clave',
    reglas: 'id',
    generados: 'clave, regla',
    objetivos: 'id',
    activos: 'id',
    apartados: 'id, hucha, fecha',
  })
  .upgrade((tx) =>
    tx.table('activos').toCollection().modify((a: { cuenta?: string }) => {
      a.cuenta ??= 'personal'
    }),
  )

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
