import { db } from './db'
import { categoriaPorClave } from './acciones'
import { COLORES } from './semilla'
import type { Activo, Apartado, Concepto, CuentaId, Objetivo, Tipo } from './types'
import { hoy } from '../lib/dates'

// ─────────────────────────── Cálculos ───────────────────────────
// Piensa en sobres: el dinero de una hucha sigue siendo tuyo (cuenta en el SALDO),
// pero ya no está DISPONIBLE para gastar.

export const HUCHA_IMPUESTOS = 'impuestos'
export const huchaObjetivo = (id: string) => `obj:${id}`
export const huchaActivo = (id: string) => `inv:${id}`

/** Coste que sale de la hucha al vender: lo recibido menos la ganancia (o más la pérdida). */
export const costeVenta = (a: Apartado) => a.importe - (a.ganancia ?? 0)

/** Cuánto hay dentro de una hucha (lista de apartados de ESA hucha). */
export function saldoHucha(aps: Apartado[]): number {
  let s = 0
  for (const a of aps) {
    if (a.tipo === 'aporte' || a.tipo === 'previo') s += a.importe
    else if (a.tipo === 'retirada' || a.tipo === 'pago') s -= a.importe
    else if (a.tipo === 'venta') s -= costeVenta(a)
  }
  return s
}

export function agruparPorHucha(aps: Apartado[]) {
  const m = new Map<string, Apartado[]>()
  for (const a of aps) {
    const l = m.get(a.hucha)
    if (l) l.push(a)
    else m.set(a.hucha, [a])
  }
  return m
}

export interface Reservas {
  /** Apartado en DOME: hucha de impuestos + objetivos e inversiones de DOME */
  dome: number
  /** Apartado en Personal: objetivos e inversiones de Personal */
  personal: number
  /** "Ya invertido antes de empezar": suma al saldo de su cuenta */
  previoPersonal: number
  previoDome: number
}

/** Lo apartado en huchas hasta hoy, por cuenta. Una hucha nunca resta en negativo. */
export function calcularReservas(
  aps: Apartado[],
  objetivos: Pick<Objetivo, 'id' | 'cuenta'>[] = [],
  activos: Pick<Activo, 'id' | 'cuenta'>[] = [],
  h = hoy(),
): Reservas {
  const r: Reservas = { dome: 0, personal: 0, previoPersonal: 0, previoDome: 0 }
  const cuentaDe = new Map<string, CuentaId>([
    [HUCHA_IMPUESTOS, 'dome'],
    ...objetivos.map((o) => [huchaObjetivo(o.id), o.cuenta] as const),
    ...activos.map((a) => [huchaActivo(a.id), a.cuenta] as const),
  ])
  for (const [hucha, lista] of agruparPorHucha(aps.filter((a) => a.fecha <= h))) {
    const s = Math.max(0, saldoHucha(lista))
    const dome = cuentaDe.get(hucha) === 'dome'
    if (dome) r.dome += s
    else r.personal += s
    for (const a of lista) if (a.tipo === 'previo') dome ? (r.previoDome += a.importe) : (r.previoPersonal += a.importe)
  }
  return r
}

// ─────────────────────────── Acciones ───────────────────────────

const nuevoId = () => crypto.randomUUID()

/** Meter (aporte) o sacar (retirada) dinero de una hucha. */
export function apartar(hucha: string, tipo: 'aporte' | 'retirada', importe: number, fecha: string, nota?: string) {
  const n = nota?.trim()
  return db.apartados.add({ id: nuevoId(), hucha, tipo, importe, fecha, creado: Date.now(), ...(n ? { nota: n } : {}) })
}

/** Pago a Hacienda: baja la hucha de impuestos y crea el gasto "Impuestos" en DOME. Todo junto. */
export async function pagarHacienda(importe: number, fecha: string, concepto: Concepto, nota?: string) {
  const n = nota?.trim()
  const idA = nuevoId()
  const idM = `hacienda-${idA}`
  await db.transaction('rw', db.apartados, db.movimientos, db.categorias, async () => {
    const cat = await categoriaPorClave('dome', 'gasto', 'impuestos')
    const ahora = Date.now()
    await db.apartados.add({ id: idA, hucha: HUCHA_IMPUESTOS, tipo: 'pago', importe, fecha, concepto, movimiento: idM, creado: ahora, ...(n ? { nota: n } : {}) })
    await db.movimientos.add({
      id: idM, cuenta: 'dome', tipo: 'gasto', importe, categoria: cat?.id ?? '', fecha,
      nota: notaPago(concepto, n), apartado: idA, creado: ahora, editado: ahora,
    })
  })
}

/**
 * Venta de una inversión. "recibido" es lo que llega a tu cuenta;
 * "ganancia" lo que te dice el broker (negativa si pierdes).
 * Lo aportado sale de la hucha y la diferencia se apunta como ingreso (o gasto).
 */
export async function venderInversion(activo: string, recibido: number, ganancia: number, fecha: string, nota?: string) {
  const n = nota?.trim()
  const idA = nuevoId()
  await db.transaction('rw', db.apartados, db.movimientos, db.categorias, db.activos, async () => {
    const movimiento = await movimientoVenta(idA, activo, ganancia, fecha)
    await db.apartados.add({
      id: idA, hucha: huchaActivo(activo), tipo: 'venta', importe: recibido, ganancia, fecha, creado: Date.now(),
      ...(movimiento ? { movimiento } : {}), ...(n ? { nota: n } : {}),
    })
  })
}

/**
 * Apunta la ganancia (ingreso "Inversiones") o la pérdida (gasto "Pérdidas inversión") de una venta,
 * en la cuenta del activo. Sin ganancia ni pérdida no hay movimiento. Devuelve su id.
 */
async function movimientoVenta(idA: string, activo: string, ganancia: number, fecha: string) {
  if (ganancia === 0) return undefined
  const act = await db.activos.get(activo)
  const nombre = act?.nombre ?? 'Inversión'
  const cuenta = act?.cuenta ?? 'personal'
  const esGanancia = ganancia > 0
  const cat = esGanancia
    ? await categoriaAsegurada(cuenta, 'ingreso', 'inversiones', 'Inversiones', COLORES.verde)
    : await categoriaAsegurada(cuenta, 'gasto', 'perdidas-inversion', 'Pérdidas inversión', COLORES.gris)
  const id = `venta-${idA}`
  const ahora = Date.now()
  await db.movimientos.put({
    id, cuenta, tipo: esGanancia ? 'ingreso' : 'gasto', importe: Math.abs(ganancia),
    categoria: cat?.id ?? '', fecha, nota: `Venta ${nombre}${esGanancia ? '' : ' (pérdida)'}`, apartado: idA, creado: ahora, editado: ahora,
  })
  return id
}

/**
 * Categoría de las ventas ("Inversiones" o "Pérdidas inversión") en la cuenta del activo.
 * Se crea la primera vez que hace falta (DOME no la trae de serie).
 */
async function categoriaAsegurada(cuenta: CuentaId, tipo: Tipo, clave: string, nombre: string, color: string) {
  const cats = await db.categorias.where('[cuenta+tipo]').equals([cuenta, tipo]).toArray()
  const existe = cats.find((c) => c.clave === clave)
  if (existe) return existe
  const nueva = {
    id: nuevoId(), cuenta, tipo, nombre, icono: 'grafica', color,
    orden: Math.max(-1, ...cats.map((c) => c.orden)) + 1, clave,
  }
  await db.categorias.add(nueva)
  return nueva
}

// ───────────── Editar apuntes ─────────────

const notaPago = (concepto: Concepto, n?: string) => (n ? `${concepto} · ${n}` : `Pago ${concepto}`)

/**
 * Cambia importe, fecha y nota de un apunte (aportado, sacado o pago a Hacienda).
 * Si es un pago, su gasto "Impuestos" cambia a la vez: nunca quedan descuadrados.
 */
export async function editarApartado(id: string, d: { importe: number; fecha: string; nota?: string; concepto?: Concepto }) {
  const n = d.nota?.trim()
  await db.transaction('rw', db.apartados, db.movimientos, async () => {
    const a = await db.apartados.get(id)
    if (!a || a.tipo === 'venta' || a.tipo === 'previo') return
    const { nota: _n, ...resto } = a
    const concepto = a.tipo === 'pago' ? d.concepto ?? a.concepto : undefined
    await db.apartados.put({ ...resto, importe: d.importe, fecha: d.fecha, ...(concepto ? { concepto } : {}), ...(n ? { nota: n } : {}) })
    if (a.movimiento && concepto) {
      await db.movimientos.update(a.movimiento, { importe: d.importe, fecha: d.fecha, nota: notaPago(concepto, n), editado: Date.now() })
    }
  })
}

/** Corrige una venta. Su ingreso/gasto se rehace (puede pasar de ganancia a pérdida, o desaparecer si queda a 0). */
export async function editarVenta(id: string, recibido: number, ganancia: number, fecha: string, nota?: string) {
  const n = nota?.trim()
  await db.transaction('rw', db.apartados, db.movimientos, db.categorias, db.activos, async () => {
    const a = await db.apartados.get(id)
    if (!a || a.tipo !== 'venta') return
    if (a.movimiento) await db.movimientos.delete(a.movimiento)
    const activo = a.hucha.slice('inv:'.length)
    const movimiento = await movimientoVenta(id, activo, ganancia, fecha)
    const { nota: _n, movimiento: _m, ...resto } = a
    await db.apartados.put({ ...resto, importe: recibido, ganancia, fecha, ...(movimiento ? { movimiento } : {}), ...(n ? { nota: n } : {}) })
  })
}

/** Borra un apunte de hucha y, si creó un movimiento, también ese movimiento. */
export async function borrarApartado(id: string) {
  await db.transaction('rw', db.apartados, db.movimientos, async () => {
    const a = await db.apartados.get(id)
    if (!a) return
    if (a.movimiento) await db.movimientos.delete(a.movimiento)
    await db.apartados.delete(id)
  })
}

// Objetivos

export async function guardarObjetivo(o: Pick<Objetivo, 'cuenta' | 'nombre' | 'meta' | 'icono' | 'color'> & { id?: string }) {
  const previo = o.id ? await db.objetivos.get(o.id) : undefined
  const orden = previo?.orden ?? (await db.objetivos.count())
  // La cuenta solo cambia si el objetivo está vacío (si no, el dinero cambiaría de cuenta sin explicación)
  const vacio = !previo || saldoHucha(await db.apartados.where('hucha').equals(huchaObjetivo(previo.id)).toArray()) === 0
  const cuenta = vacio ? o.cuenta : previo.cuenta
  await db.objetivos.put({ id: previo?.id ?? nuevoId(), cuenta, nombre: o.nombre.trim(), meta: o.meta, icono: o.icono, color: o.color, orden, creado: previo?.creado ?? Date.now() })
}

/** Borra el objetivo y su historial: el dinero apartado vuelve al disponible. */
export async function borrarObjetivo(id: string) {
  await db.transaction('rw', db.objetivos, db.apartados, async () => {
    await db.apartados.where('hucha').equals(huchaObjetivo(id)).delete()
    await db.objetivos.delete(id)
  })
}

// Activos de inversión

export async function guardarActivo(a: Pick<Activo, 'cuenta' | 'nombre' | 'icono' | 'color'> & { id?: string }, previo?: { importe: number; fecha: string }) {
  const actual = a.id ? await db.activos.get(a.id) : undefined
  const id = actual?.id ?? nuevoId()
  await db.transaction('rw', db.activos, db.apartados, async () => {
    const orden = actual?.orden ?? (await db.activos.count())
    // Igual que en los objetivos: la cuenta solo cambia con la inversión a 0 €
    const vacio = !actual || saldoHucha(await db.apartados.where('hucha').equals(huchaActivo(id)).toArray()) === 0
    const cuenta = vacio ? a.cuenta : actual.cuenta
    await db.activos.put({ id, cuenta, nombre: a.nombre.trim(), icono: a.icono, color: a.color, orden, creado: actual?.creado ?? Date.now() })
    if (previo) {
      const hucha = huchaActivo(id)
      const existente = (await db.apartados.where('hucha').equals(hucha).toArray()).find((x) => x.tipo === 'previo')
      if (previo.importe <= 0) {
        if (existente) await db.apartados.delete(existente.id)
      } else {
        await db.apartados.put({
          id: existente?.id ?? nuevoId(), hucha, tipo: 'previo', importe: previo.importe, fecha: previo.fecha,
          nota: 'Invertido antes de empezar', creado: existente?.creado ?? Date.now(),
        })
      }
    }
  })
}

/** Borra el activo y todo su historial (y los movimientos de sus ventas). */
export async function borrarActivo(id: string) {
  await db.transaction('rw', db.activos, db.apartados, db.movimientos, async () => {
    const aps = await db.apartados.where('hucha').equals(huchaActivo(id)).toArray()
    await db.movimientos.bulkDelete(aps.flatMap((a) => (a.movimiento ? [a.movimiento] : [])))
    await db.apartados.bulkDelete(aps.map((a) => a.id))
    await db.activos.delete(id)
  })
}
