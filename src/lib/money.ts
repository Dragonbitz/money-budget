// Todo el dinero se guarda en CÉNTIMOS (números enteros): 12,50 € = 1250.
// Así se evitan los errores de redondeo típicos de los ordenadores con decimales.

const agrupar = (n: string) => n.replace(/\B(?=(\d{3})+(?!\d))/g, '.')

/** 123456 → "1.234,56 €" */
export function eur(cents: number, opts: { sign?: boolean; decimals?: boolean } = {}): string {
  const neg = cents < 0
  const abs = Math.abs(Math.round(cents))
  const ent = agrupar(String(Math.floor(abs / 100)))
  const dec = String(abs % 100).padStart(2, '0')
  const cuerpo = opts.decimals === false && dec === '00' ? ent : `${ent},${dec}`
  const signo = neg ? '−' : opts.sign && cents > 0 ? '+' : ''
  return `${signo}${cuerpo} €`
}

/** Texto del teclado ("12,5") → céntimos (1250) */
export function textoACentimos(t: string): number {
  if (!t) return 0
  const [e, d = ''] = t.split(',')
  return Number(e || '0') * 100 + Number((d + '00').slice(0, 2))
}

/** Céntimos (1250) → texto de teclado ("12,5") */
export function centimosATexto(c: number): string {
  const e = Math.floor(c / 100)
  const d = c % 100
  if (d === 0) return String(e)
  return `${e},${String(d).padStart(2, '0').replace(/0$/, '')}`
}

/** Texto del teclado con separador de miles para mostrarlo grande: "1234,5" → "1.234,5" */
export function textoBonito(t: string): string {
  if (!t) return '0'
  const [e, d] = t.split(',')
  return agrupar(e || '0') + (d !== undefined ? ',' + d : '')
}

/** Lee un importe escrito a mano ("1.234,56", "1234.5", "80") → céntimos */
export function leerImporte(t: string): number {
  let s = t.replace(/[^\d.,]/g, '')
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.')
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '') // "1.234" = mil doscientos…
  const n = Number(s)
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : 0
}
