import { db } from './db'
import { crearSueldo } from './acciones'
import type { Regla } from './types'
import { hoy, mesActual, mesDe, sumarMeses, ultimoDia } from '../lib/dates'

// Gastos fijos automáticos.
// Una web no puede hacer nada con la app cerrada, así que al ABRIR la app se revisa
// cada regla y se apuntan los meses que falten, cada uno con su fecha correcta.
// Para no duplicar nunca, se anota "regla + mes" en la tabla "generados", como
// tachar en un calendario el recibo que ya has pagado.

/** Fecha del cargo de una regla en un mes. Día 31 en febrero → 28 (o 29). */
export function fechaRegla(mes: string, dia: number) {
  const ultimo = Number(ultimoDia(mes).slice(8))
  return `${mes}-${String(Math.min(dia, ultimo)).padStart(2, '0')}`
}

/** Primer mes en que se apuntará una regla que se crea (o se reactiva) hoy. */
export function primerMes(dia: number, h = hoy()) {
  const mes = mesDe(h)
  return fechaRegla(mes, dia) >= h ? mes : sumarMeses(mes, 1)
}

/** Fecha del próximo movimiento que apuntará una regla. */
export function proximaFecha(r: Pick<Regla, 'dia' | 'desde'>, h = hoy()) {
  const desdeHoy = primerMes(r.dia, h)
  return fechaRegla(r.desde > desdeHoy ? r.desde : desdeHoy, r.dia)
}

const MAX_MESES = 24

let enCurso: Promise<number> | null = null

/** Apunta lo que falte. Devuelve cuántos movimientos ha creado. */
export function generarFijos(): Promise<number> {
  enCurso ??= generar().finally(() => { enCurso = null })
  return enCurso
}

async function generar() {
  const h = hoy()
  const limite = mesActual()
  const reglas = (await db.reglas.toArray()).filter((r) => r.activa)
  let creados = 0
  for (const r of reglas) {
    let mes = r.desde
    if (sumarMeses(mes, MAX_MESES) < limite) mes = sumarMeses(limite, -MAX_MESES)
    for (; mes <= limite; mes = sumarMeses(mes, 1)) {
      const fecha = fechaRegla(mes, r.dia)
      if (fecha > h) break
      const clave = `${r.id}:${mes}`
      await db.transaction('rw', db.movimientos, db.generados, db.categorias, async () => {
        if (await db.generados.get(clave)) return
        await db.generados.add({ clave, regla: r.id, mes })
        const ahora = Date.now()
        if (r.tipo === 'sueldo') {
          await crearSueldo({ importe: r.importe, fecha, nota: r.nombre }, r.id, `fijo-${clave}`)
        } else {
          await db.movimientos.add({
            id: `fijo-${clave}`, cuenta: r.cuenta, tipo: r.tipo, importe: r.importe, categoria: r.categoria,
            fecha, nota: r.nombre, regla: r.id, creado: ahora, editado: ahora,
          })
        }
        creados++
      })
    }
  }
  return creados
}
