// Las fechas se guardan como texto "AAAA-MM-DD" en hora de España (la del teléfono).

const dos = (n: number) => String(n).padStart(2, '0')

export const aISO = (d: Date) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`
export const hoy = () => aISO(new Date())
export const deISO = (s: string) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** Mes como "AAAA-MM" */
export const mesDe = (iso: string) => iso.slice(0, 7)
export const mesActual = () => hoy().slice(0, 7)
export function sumarMeses(mes: string, n: number) {
  const [y, m] = mes.split('-').map(Number)
  const d = new Date(y, m - 1 + n, 1)
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}`
}
export const primerDia = (mes: string) => `${mes}-01`
export function ultimoDia(mes: string) {
  const [y, m] = mes.split('-').map(Number)
  return `${mes}-${dos(new Date(y, m, 0).getDate())}`
}

const fmtMes = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' })
const fmtMesCorto = new Intl.DateTimeFormat('es-ES', { month: 'long' })
const fmtDia = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })
const fmtCorta = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' })
const fmtLarga = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })

const mayus = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export function nombreMes(mes: string) {
  const d = deISO(primerDia(mes))
  return mayus(mes.slice(0, 4) === hoy().slice(0, 4) ? fmtMesCorto.format(d) : fmtMes.format(d).replace(' de ', ' '))
}

export function nombreDia(iso: string) {
  const h = hoy()
  if (iso === h) return 'Hoy'
  const ayer = new Date()
  ayer.setDate(ayer.getDate() - 1)
  if (iso === aISO(ayer)) return 'Ayer'
  return mayus(fmtDia.format(deISO(iso)))
}

export function fechaCorta(iso: string) {
  if (iso === hoy()) return 'Hoy'
  return fmtCorta.format(deISO(iso)).replace('.', '')
}

export const fechaLarga = (iso: string) => fmtLarga.format(deISO(iso))

export function diasDesde(ms: number) {
  return Math.floor((Date.now() - ms) / 86_400_000)
}
