import { Delete } from 'lucide-react'

const TECLAS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', 'borrar'] as const

/** Teclado numérico grande, pensado para el pulgar. */
export function Teclado({ valor, onChange }: { valor: string; onChange: (v: string) => void }) {
  const pulsar = (t: (typeof TECLAS)[number]) => {
    navigator.vibrate?.(8)
    if (t === 'borrar') return onChange(valor.slice(0, -1))
    if (t === ',') {
      if (valor.includes(',')) return
      return onChange((valor || '0') + ',')
    }
    const [ent, dec] = valor.split(',')
    if (dec !== undefined && dec.length >= 2) return
    if (dec === undefined && ent.length >= 7) return
    if (valor === '0') return onChange(t)
    onChange(valor + t)
  }
  return (
    <div className="grid grid-cols-3 gap-2">
      {TECLAS.map((t) => (
        <button
          key={t}
          type="button"
          onClick={() => pulsar(t)}
          aria-label={t === 'borrar' ? 'Borrar cifra' : t === ',' ? 'Coma decimal' : t}
          className="pulsable flex h-14 items-center justify-center rounded-2xl bg-tarjeta text-2xl font-medium active:bg-elevado"
        >
          {t === 'borrar' ? <Delete size={24} /> : t}
        </button>
      ))}
    </div>
  )
}
