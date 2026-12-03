import { ChevronLeft, ChevronRight } from 'lucide-react'
import { mesActual, nombreMes, sumarMeses } from '../lib/dates'

export function SelectorMes({ mes, onChange }: { mes: string; onChange: (m: string) => void }) {
  const esActual = mes === mesActual()
  return (
    <div className="flex items-center gap-1">
      <button type="button" aria-label="Mes anterior" onClick={() => onChange(sumarMeses(mes, -1))} className="pulsable flex h-9 w-9 items-center justify-center rounded-full bg-tarjeta">
        <ChevronLeft size={18} />
      </button>
      <button
        type="button"
        onClick={() => onChange(mesActual())}
        className="min-w-28 px-2 text-center text-[15px] font-semibold"
        aria-label={esActual ? undefined : 'Volver al mes actual'}
      >
        {nombreMes(mes)}
      </button>
      <button type="button" aria-label="Mes siguiente" onClick={() => onChange(sumarMeses(mes, 1))} className="pulsable flex h-9 w-9 items-center justify-center rounded-full bg-tarjeta">
        <ChevronRight size={18} />
      </button>
    </div>
  )
}
