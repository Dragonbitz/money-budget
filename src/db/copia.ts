import { db, guardarAjuste } from './db'
import { hoy } from '../lib/dates'

// Copia de seguridad: un archivo .json con TODO lo que hay en la app.
// Es como fotocopiar la libreta entera.

const APP = 'money-budget'
const VERSION = 5

export async function crearCopia(): Promise<File> {
  const datos = {
    app: APP,
    version: VERSION,
    exportado: new Date().toISOString(),
    cuentas: await db.cuentas.toArray(),
    categorias: await db.categorias.toArray(),
    movimientos: await db.movimientos.toArray(),
    ajustes: (await db.ajustes.toArray()).filter((a) => !a.clave.startsWith('copia:')),
    reglas: await db.reglas.toArray(),
    generados: await db.generados.toArray(),
    objetivos: await db.objetivos.toArray(),
    activos: await db.activos.toArray(),
    apartados: await db.apartados.toArray(),
  }
  const json = JSON.stringify(datos, null, 1)
  return new File([json], `money-budget-copia-${hoy()}.json`, { type: 'application/json' })
}

/**
 * Guarda la copia. En el iPhone abre el menú "Compartir", donde eliges
 * "Guardar en Archivos" → iCloud Drive. Devuelve true si se guardó.
 */
export async function exportarCopia(): Promise<boolean> {
  const archivo = await crearCopia()
  if (navigator.canShare?.({ files: [archivo] })) {
    try {
      await navigator.share({ files: [archivo], title: 'Copia de Money Budget' })
    } catch (e) {
      if ((e as Error).name === 'AbortError') return false
      throw e
    }
  } else {
    const url = URL.createObjectURL(archivo)
    const a = document.createElement('a')
    a.href = url
    a.download = archivo.name
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 5000)
  }
  await guardarAjuste('copia:ultima', Date.now())
  return true
}

export interface InfoCopia {
  exportado: string
  movimientos: number
  categorias: number
}

/** Lee un archivo de copia y comprueba que es válido, SIN tocar nada todavía. */
export async function leerCopia(archivo: File): Promise<{ info: InfoCopia; datos: any }> {
  let datos: any
  try {
    datos = JSON.parse(await archivo.text())
  } catch {
    throw new Error('El archivo no es una copia válida (no se puede leer).')
  }
  if (datos?.app !== APP || typeof datos.version !== 'number') {
    throw new Error('Este archivo no es una copia de Money Budget.')
  }
  if (datos.version > VERSION) {
    throw new Error('La copia es de una versión más nueva de la app. Actualiza la app primero.')
  }
  for (const t of ['cuentas', 'categorias', 'movimientos', 'ajustes']) {
    if (!Array.isArray(datos[t])) throw new Error(`La copia está incompleta (falta "${t}").`)
  }
  // Las copias de la versión 1 no tenían gastos fijos
  datos.reglas ??= []
  datos.generados ??= []
  // …ni huchas (versión 2)
  datos.objetivos ??= []
  datos.activos ??= []
  datos.apartados ??= []
  // …ni cuenta en los objetivos (versión 3): eran todos de Personal
  for (const o of datos.objetivos) o.cuenta ??= 'personal'
  // …ni en los activos (versión 4)
  for (const a of datos.activos) a.cuenta ??= 'personal'
  return {
    datos,
    info: { exportado: datos.exportado, movimientos: datos.movimientos.length, categorias: datos.categorias.length },
  }
}

/** Sustituye TODOS los datos de la app por los de la copia. */
export async function restaurarCopia(datos: any) {
  await db.transaction('rw', [db.cuentas, db.categorias, db.movimientos, db.ajustes, db.reglas, db.generados, db.objetivos, db.activos, db.apartados], async () => {
    const ultimaCopia = await db.ajustes.get('copia:ultima')
    await Promise.all([db.cuentas.clear(), db.categorias.clear(), db.movimientos.clear(), db.ajustes.clear(), db.reglas.clear(), db.generados.clear(), db.objetivos.clear(), db.activos.clear(), db.apartados.clear()])
    await db.cuentas.bulkAdd(datos.cuentas)
    await db.categorias.bulkAdd(datos.categorias)
    await db.movimientos.bulkAdd(datos.movimientos)
    await db.ajustes.bulkAdd(datos.ajustes)
    await db.reglas.bulkAdd(datos.reglas)
    await db.generados.bulkAdd(datos.generados)
    await db.objetivos.bulkAdd(datos.objetivos)
    await db.activos.bulkAdd(datos.activos)
    await db.apartados.bulkAdd(datos.apartados)
    // La copia que acabas de restaurar ya es una copia: cuenta como la última si no había otra
    await db.ajustes.put(ultimaCopia ?? { clave: 'copia:ultima', valor: Date.parse(datos.exportado) || Date.now() })
  })
}
