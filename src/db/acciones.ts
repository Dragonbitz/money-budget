import { db, guardarAjuste } from './db'
import type { Categoria, CuentaId, Movimiento, Regla, Tipo } from './types'

export interface DatosMovimiento {
  cuenta: CuentaId
  tipo: Tipo
  importe: number
  categoria: string
  fecha: string
  nota?: string
  /** Solo para la categoría Rodajes */
  rodaje?: string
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
  const { nota: _n, rodaje: _r, ...resto } = previo
  await db.transaction('rw', db.movimientos, db.ajustes, async () => {
    await db.movimientos.put({ ...resto, ...limpiar(d), editado: Date.now() })
    await recordarUltimos(d)
  })
}

/** Borra un movimiento. Si es un sueldo (traspaso), borra también su otra mitad. */
export async function borrarMovimiento(id: string) {
  const m = await db.movimientos.get(id)
  if (!m) return
  if (m.transferencia) await db.movimientos.where('transferencia').equals(m.transferencia).delete()
  else if (m.apartado) {
    // Viene de una hucha (pago a Hacienda, venta): se borran los dos a la vez
    await db.transaction('rw', db.movimientos, db.apartados, async () => {
      await db.apartados.delete(m.apartado!)
      await db.movimientos.delete(id)
    })
  } else await db.movimientos.delete(id)
}

function limpiar(d: DatosMovimiento) {
  const nota = d.nota?.trim()
  const rodaje = d.rodaje?.trim()
  return {
    cuenta: d.cuenta, tipo: d.tipo, importe: d.importe, categoria: d.categoria, fecha: d.fecha,
    ...(nota ? { nota } : {}), ...(rodaje ? { rodaje } : {}),
  }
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

// ───────────── Sueldo: traspaso enlazado de DOME a Personal ─────────────
// Son DOS movimientos con la misma "transferencia": un gasto en DOME (Sueldo)
// y un ingreso en Personal (Salario). Se editan y se borran siempre juntos.

export async function categoriaPorClave(cuenta: CuentaId, tipo: Tipo, clave: string): Promise<Categoria | undefined> {
  const cats = await db.categorias.where('[cuenta+tipo]').equals([cuenta, tipo]).toArray()
  return cats.find((c) => c.clave === clave) ?? cats.sort((a, b) => a.orden - b.orden)[0]
}

export interface DatosSueldo {
  importe: number
  fecha: string
  nota?: string
}

/** Crea el sueldo. Devuelve el id de la transferencia. */
export async function crearSueldo(d: DatosSueldo, regla?: string, idTransferencia?: string) {
  const t = idTransferencia ?? crypto.randomUUID()
  const [gasto, ingreso] = await Promise.all([
    categoriaPorClave('dome', 'gasto', 'sueldo'),
    categoriaPorClave('personal', 'ingreso', 'salario'),
  ])
  const ahora = Date.now()
  const nota = d.nota?.trim()
  const comun = {
    importe: d.importe, fecha: d.fecha, transferencia: t, creado: ahora, editado: ahora,
    ...(nota ? { nota } : {}), ...(regla ? { regla } : {}),
  }
  await db.movimientos.bulkAdd([
    { id: `${t}:dome`, cuenta: 'dome', tipo: 'gasto', categoria: gasto?.id ?? '', ...comun },
    { id: `${t}:personal`, cuenta: 'personal', tipo: 'ingreso', categoria: ingreso?.id ?? '', ...comun },
  ])
  return t
}

/** Cambia importe, fecha o nota en las dos mitades a la vez. */
export async function editarSueldo(transferencia: string, d: DatosSueldo) {
  const nota = d.nota?.trim()
  await db.movimientos
    .where('transferencia')
    .equals(transferencia)
    .modify((m) => {
      m.importe = d.importe
      m.fecha = d.fecha
      m.editado = Date.now()
      if (nota) m.nota = nota
      else delete m.nota
    })
}

// ───────────── Categorías ─────────────

/** Categorías que no se pueden borrar porque el sueldo las necesita (sí se pueden renombrar). */
export const CLAVES_PROTEGIDAS = ['sueldo', 'salario']

export async function guardarCategoria(c: Pick<Categoria, 'cuenta' | 'tipo' | 'nombre' | 'icono' | 'color'> & { id?: string }) {
  if (c.id) {
    const previa = await db.categorias.get(c.id)
    if (!previa) return
    await db.categorias.put({ ...previa, nombre: c.nombre.trim(), icono: c.icono, color: c.color })
    return
  }
  const hermanas = await db.categorias.where('[cuenta+tipo]').equals([c.cuenta, c.tipo]).toArray()
  const orden = Math.max(-1, ...hermanas.map((h) => h.orden)) + 1
  await db.categorias.add({
    id: crypto.randomUUID(), cuenta: c.cuenta, tipo: c.tipo, nombre: c.nombre.trim(), icono: c.icono, color: c.color, orden,
  })
}

/** Cuántos movimientos y gastos fijos usan una categoría */
export async function usosCategoria(id: string) {
  const [movimientos, reglas] = await Promise.all([
    db.movimientos.where('categoria').equals(id).count(),
    db.reglas.filter((r) => r.categoria === id).count(),
  ])
  return { movimientos, reglas }
}

/** Borra una categoría. Sus movimientos y gastos fijos pasan a "destino". */
export async function borrarCategoria(id: string, destino?: string) {
  await db.transaction('rw', db.categorias, db.movimientos, db.reglas, async () => {
    if (destino) {
      await db.movimientos.where('categoria').equals(id).modify({ categoria: destino })
      await db.reglas.filter((r) => r.categoria === id).modify({ categoria: destino })
    }
    await db.categorias.delete(id)
  })
}

/** Sube o baja una categoría en la lista (cambia el orden de los botones al apuntar). */
export async function moverCategoria(id: string, direccion: -1 | 1) {
  const c = await db.categorias.get(id)
  if (!c) return
  const lista = (await db.categorias.where('[cuenta+tipo]').equals([c.cuenta, c.tipo]).toArray()).sort((a, b) => a.orden - b.orden)
  const i = lista.findIndex((x) => x.id === id)
  const j = i + direccion
  if (j < 0 || j >= lista.length) return
  ;[lista[i], lista[j]] = [lista[j], lista[i]]
  await db.categorias.bulkPut(lista.map((x, orden) => ({ ...x, orden })))
}

// ───────────── Gastos fijos (reglas) ─────────────

export type DatosRegla = Omit<Regla, 'id' | 'creado' | 'editado' | 'desde'>

export async function guardarRegla(d: DatosRegla, id: string | undefined, desde: string) {
  const ahora = Date.now()
  const previa = id ? await db.reglas.get(id) : undefined
  await db.reglas.put({
    ...d,
    nombre: d.nombre.trim(),
    id: previa?.id ?? crypto.randomUUID(),
    desde,
    creado: previa?.creado ?? ahora,
    editado: ahora,
  })
}

/** Borra la regla. Lo que ya apuntó se queda como estaba. */
export async function borrarRegla(id: string) {
  await db.transaction('rw', db.reglas, db.generados, async () => {
    await db.reglas.delete(id)
    await db.generados.where('regla').equals(id).delete()
  })
}
