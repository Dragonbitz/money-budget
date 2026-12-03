import type { Categoria, Movimiento } from '../db/types'
import { IconoCategoria } from '../lib/icons'
import { eur } from '../lib/money'

export function FilaMovimiento({
  m, cat, nombreCuenta, onClick,
}: {
  m: Movimiento
  cat?: Categoria
  nombreCuenta?: string
  onClick: () => void
}) {
  const titulo = m.inicial ? 'Saldo inicial' : m.rodaje || cat?.nombre || 'Sin categoría'
  const sub = [nombreCuenta, m.inicial ? undefined : m.nota].filter(Boolean).join(' · ')
  return (
    <button type="button" onClick={onClick} className="pulsable flex w-full items-center gap-3 px-4 py-3 text-left active:bg-elevado">
      <IconoCategoria icono={m.inicial ? 'hucha' : cat?.icono ?? 'otros'} color={m.inicial ? '#34C77B' : cat?.color ?? '#8E8E93'} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-medium">{titulo}</span>
        {sub && <span className="block truncate text-[13px] text-suave">{sub}</span>}
      </span>
      <span className={`num shrink-0 text-[15px] font-semibold ${m.tipo === 'ingreso' ? 'text-ingreso' : 'text-texto'}`}>
        {eur(m.tipo === 'ingreso' ? m.importe : -m.importe, { sign: true })}
      </span>
    </button>
  )
}
