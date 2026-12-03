import { deISO } from '../lib/dates'

export interface Serie {
  nombre: string
  color: string
  valores: number[]
}

interface Props {
  /** Meses "AAAA-MM", del más antiguo al más reciente */
  meses: string[]
  series: Serie[]
  /** Mes tocado (índice) */
  sel: number
  onSel: (i: number) => void
  alto?: number
}

const ANCHO = 340
const IZQ = 38 // sitio para las cifras del eje
const ABAJO = 20 // sitio para los meses
const fmtMes = new Intl.DateTimeFormat('es-ES', { month: 'short' })
const mesCorto = (mes: string) => fmtMes.format(deISO(`${mes}-01`)).replace('.', '').slice(0, 3)

/** Escala "redonda": 0, 500, 1.000, 1.500… según el máximo. */
function escala(max: number) {
  if (max <= 0) return { tope: 100_00, paso: 50_00 }
  const bruto = max / 3
  const pot = 10 ** Math.floor(Math.log10(bruto))
  const paso = [1, 2, 2.5, 5, 10].map((f) => f * pot).find((p) => p >= bruto)!
  return { tope: paso * Math.ceil(max / paso), paso }
}

/** Cifra del eje en euros, sin decimales: 2.000 · 15k */
function eje(cents: number) {
  const e = Math.round(cents / 100)
  if (e >= 10_000) return `${Math.round(e / 1000)}k`
  return e.toLocaleString('es-ES', { useGrouping: 'always' } as Intl.NumberFormatOptions)
}

/** Columna con el extremo de arriba redondeado (4px) y la base recta. */
function columna(x: number, y: number, w: number, h: number) {
  if (h <= 0) return ''
  const r = Math.min(4, w / 2, h)
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`
}

/**
 * Columnas por mes (una o varias series lado a lado).
 * Tocar un mes lo selecciona; la cifra exacta se lee fuera del gráfico.
 */
export function GraficoColumnas({ meses, series, sel, onSel, alto = 170 }: Props) {
  const n = meses.length
  const max = Math.max(0, ...series.flatMap((s) => s.valores))
  const { tope, paso } = escala(max)
  const h = alto - ABAJO
  const y = (v: number) => 6 + (h - 6) * (1 - v / tope)
  const ranura = (ANCHO - IZQ) / n
  const k = series.length
  const hueco = 2
  const ancho = Math.min(24, Math.max(4, (ranura * 0.72 - hueco * (k - 1)) / k))
  const grupo = ancho * k + hueco * (k - 1)
  const marcas = Array.from({ length: Math.round(tope / paso) + 1 }, (_, i) => i * paso)

  return (
    <svg viewBox={`0 0 ${ANCHO} ${alto}`} width="100%" className="block select-none" role="group" aria-label="Gráfico por meses">
      {marcas.map((v) => (
        <g key={v}>
          <line x1={IZQ} x2={ANCHO} y1={y(v)} y2={y(v)} stroke="var(--color-elevado)" strokeWidth={1} />
          <text x={IZQ - 6} y={y(v) + 3.5} textAnchor="end" fontSize={10} fill="var(--color-suave)" className="num">{eje(v)}</text>
        </g>
      ))}
      {meses.map((mes, i) => {
        const x0 = IZQ + ranura * i
        const xg = x0 + (ranura - grupo) / 2
        const activo = i === sel
        const etiqueta = series.map((s) => `${s.nombre} ${(s.valores[i] / 100).toLocaleString('es-ES', { maximumFractionDigits: 2 })} euros`).join(', ')
        return (
          <g key={mes} role="button" tabIndex={0} aria-pressed={activo} aria-label={`${mesCorto(mes)}: ${etiqueta}`}
            onClick={() => onSel(i)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onSel(i)} className="cursor-pointer outline-none">
            {/* zona de toque: toda la columna del mes, más grande que las barras */}
            <rect x={x0 + 1} y={0} width={ranura - 2} height={alto} rx={8} fill={activo && n > 1 ? 'var(--color-elevado)' : 'transparent'} opacity={activo ? 0.55 : 1} />
            {series.map((s, j) => (
              <path key={s.nombre} d={columna(xg + j * (ancho + hueco), y(s.valores[i]), ancho, y(0) - y(s.valores[i]))} fill={s.color}
                opacity={activo ? 1 : 0.85} />
            ))}
            <text x={x0 + ranura / 2} y={alto - 5} textAnchor="middle" fontSize={10.5} fontWeight={activo ? 700 : 400}
              fill={activo ? 'var(--color-texto)' : 'var(--color-suave)'}>{mesCorto(mes)}</text>
          </g>
        )
      })}
    </svg>
  )
}

/** Leyenda: una muestra de color + nombre (el texto nunca va del color de la serie). */
export function Leyenda({ series }: { series: Pick<Serie, 'nombre' | 'color'>[] }) {
  return (
    <div className="flex gap-4 text-[13px] text-suave">
      {series.map((s) => (
        <span key={s.nombre} className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-[3px]" style={{ background: s.color }} />{s.nombre}
        </span>
      ))}
    </div>
  )
}
