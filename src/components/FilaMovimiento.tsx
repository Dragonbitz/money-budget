import { Repeat } from 'lucide-react'
import type { Categoria, Movimiento } from '../db/types'
import { IconoCategoria } from '../lib/icons'
import { eur } from '../lib/money'
import { fechaCorta } from '../lib/dates'

export function FilaMovimiento({
  m, cat, nombreCuenta, conFecha, onClick,
}: {
  m: Movimiento
  cat?: Categoria
  nombreCuenta?: string
  conFecha?: boolean
  onClick: () => void
}) {
  const titulo = m.inicial ? 'Saldo inicial' : m.rodaje || cat?.nombre || 'Sin categoría'
  const sub = [
    conFecha ? fechaCorta(m.fecha) : undefined,
    nombreCuenta,
    m.rodaje ? cat?.nombre : undefined,
    m.transferencia ? (m.cuenta === 'dome' ? '→ Personal' : '← DOME') : undefined,
    m.inicial ? undefined : m.nota,
  ].filter(Boolean).join(' · ')
  return (
    <button type="button" onClick={onClick} className="pulsable flex w-full items-center gap-3 px-4 py-3 text-left active:bg-elevado">
      <IconoCategoria icono={m.inicial ? 'hucha' : cat?.icono ?? 'otros'} color={m.inicial ? '#34C77B' : cat?.color ?? '#8E8E93'} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 truncate text-[15px] font-medium">
          {titulo}
          {m.regla && <Repeat size={13} className="shrink-0 text-suave" aria-label="Gasto fijo" />}
        </span>
        {sub && <span className="block truncate text-[13px] text-suave">{sub}</span>}
      </span>
      <span className={`num shrink-0 text-[15px] font-semibold ${m.tipo === 'ingreso' ? 'text-ingreso' : 'text-texto'}`}>
        {eur(m.tipo === 'ingreso' ? m.importe : -m.importe, { sign: true })}
      </span>
    </button>
  )
}
