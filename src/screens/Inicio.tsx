import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Clapperboard, CloudUpload } from 'lucide-react'
import type { Categoria, Cuenta, Movimiento } from '../db/types'
import { resumenCuenta } from '../db/resumen'
import { eur } from '../lib/money'
import { diasDesde } from '../lib/dates'
import { mapaCategorias, ordenarMovimientos, useAjuste } from '../lib/datos'
import { SelectorMes } from '../components/SelectorMes'
import { FilaMovimiento } from '../components/FilaMovimiento'

interface Props {
  mes: string
  setMes: (m: string) => void
  cuentas: Cuenta[]
  categorias: Categoria[]
  movimientos: Movimiento[]
  onEditar: (m: Movimiento) => void
  onVerTodos: () => void
  onIrAjustes: () => void
  onSueldo: () => void
  onRodaje: () => void
}

export function Inicio({ mes, setMes, cuentas, categorias, movimientos, onEditar, onVerTodos, onIrAjustes, onSueldo, onRodaje }: Props) {
  const total = resumenCuenta(movimientos, 'todas', mes)
  const cats = mapaCategorias(categorias)
  const ultimos = ordenarMovimientos(movimientos).slice(0, 5)
  const nombres = new Map(cuentas.map((c) => [c.id, c.nombre]))

  return (
    <div className="px-4">
      <header className="flex items-start justify-between pt-2">
        <div>
          <p className="text-[13px] font-medium uppercase tracking-wide text-suave">Disponible total</p>
          <p className={`num font-display text-[40px] font-bold leading-tight ${total.disponible < 0 ? 'text-gasto' : ''}`}>
            {eur(total.disponible)}
          </p>
        </div>
      </header>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" onClick={onSueldo} className="pulsable flex h-11 items-center justify-center gap-2 rounded-2xl bg-tarjeta text-[14px] font-semibold">
          <ArrowLeftRight size={17} className="text-acento" /> Pasar a Personal
        </button>
        <button type="button" onClick={onRodaje} className="pulsable flex h-11 items-center justify-center gap-2 rounded-2xl bg-tarjeta text-[14px] font-semibold">
          <Clapperboard size={17} className="text-aviso" /> Rodaje
        </button>
      </div>

      <AvisoCopia hayDatos={movimientos.length > 0} onClick={onIrAjustes} />

      <div className="mb-3 mt-4 flex items-center justify-between">
        <h2 className="text-xl font-bold">Cuentas</h2>
        <SelectorMes mes={mes} onChange={setMes} />
      </div>

      <div className="space-y-3">
        {cuentas.map((c, i) => (
          <TarjetaCuenta key={c.id} cuenta={c} r={resumenCuenta(movimientos, c.id, mes)} retraso={i * 60} />
        ))}
      </div>

      <div className="mb-2 mt-6 flex items-center justify-between">
        <h2 className="text-xl font-bold">Últimos movimientos</h2>
        {movimientos.length > 0 && (
          <button type="button" onClick={onVerTodos} className="text-[15px] font-medium text-acento">Ver todos</button>
        )}
      </div>
      {ultimos.length === 0 ? (
        <p className="rounded-3xl bg-tarjeta p-6 text-center text-[15px] text-suave">
          Aún no hay movimientos. Pulsa <b className="text-gasto">+ Gasto</b> o <b className="text-ingreso">+ Ingreso</b> para empezar.
        </p>
      ) : (
        <div className="overflow-hidden rounded-3xl bg-tarjeta">
          {ultimos.map((m) => (
            <FilaMovimiento key={m.id} m={m} cat={cats.get(m.categoria)} nombreCuenta={nombres.get(m.cuenta)} onClick={() => onEditar(m)} />
          ))}
        </div>
      )}
    </div>
  )
}

function TarjetaCuenta({ cuenta, r, retraso }: { cuenta: Cuenta; r: ReturnType<typeof resumenCuenta>; retraso: number }) {
  const pct = r.ingresosMes > 0 ? Math.round((r.gastosMes / r.ingresosMes) * 100) : r.gastosMes > 0 ? 100 : 0
  const barra = Math.min(pct, 100)
  const ahorro = r.ingresosMes - r.gastosMes
  return (
    <section className="anim-entrar rounded-3xl bg-tarjeta p-5 shadow-[0_1px_0_rgba(255,255,255,.04)_inset,0_8px_24px_rgba(0,0,0,.25)]" style={{ animationDelay: `${retraso}ms` }}>
      <div className="flex items-baseline justify-between">
        <h3 className="text-[17px] font-semibold">{cuenta.nombre}</h3>
        <span className="text-[13px] text-suave">Disponible</span>
      </div>
      <p className={`num mt-1 font-display text-[34px] font-bold leading-tight ${r.disponible < 0 ? 'text-gasto' : ''}`}>{eur(r.disponible)}</p>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-ingreso/10 px-3 py-2.5">
          <span className="flex items-center gap-1 text-[13px] text-ingreso"><ArrowDownLeft size={15} /> Ingresos</span>
          <span className="num block text-[18px] font-semibold">{eur(r.ingresosMes)}</span>
        </div>
        <div className="rounded-2xl bg-gasto/10 px-3 py-2.5">
          <span className="flex items-center gap-1 text-[13px] text-gasto"><ArrowUpRight size={15} /> Gastos</span>
          <span className="num block text-[18px] font-semibold">{eur(r.gastosMes)}</span>
        </div>
      </div>

      <div className="mt-4">
        <div className="h-2.5 overflow-hidden rounded-full bg-ingreso/25">
          <div className="h-full rounded-full bg-gasto transition-[width] duration-500" style={{ width: `${barra}%` }} />
        </div>
        <p className="mt-2 text-[13px] text-suave">
          {r.ingresosMes === 0 && r.gastosMes === 0
            ? 'Sin movimientos este mes'
            : r.ingresosMes === 0
              ? 'Este mes aún no hay ingresos'
              : ahorro >= 0
                ? <>Gastado el {pct}% · te quedan <b className="num text-ingreso">{eur(ahorro)}</b></>
                : <>Gastado el {pct}% · <b className="num text-gasto">{eur(ahorro)}</b> por encima</>}
        </p>
      </div>
    </section>
  )
}

function AvisoCopia({ hayDatos, onClick }: { hayDatos: boolean; onClick: () => void }) {
  const ultima = useAjuste<number | null>('copia:ultima', null)
  if (!hayDatos) return null
  const dias = ultima ? diasDesde(ultima) : null
  if (dias !== null && dias < 7) return null
  return (
    <button type="button" onClick={onClick} className="pulsable mt-3 flex w-full items-center gap-3 rounded-2xl bg-aviso/15 px-4 py-3 text-left">
      <CloudUpload size={22} className="shrink-0 text-aviso" />
      <span className="text-[14px] leading-snug">
        <b className="text-aviso">{dias === null ? 'Aún no has hecho ninguna copia' : `Hace ${dias} días de tu última copia`}</b>
        <br />
        <span className="text-suave">Toca para guardarla en iCloud</span>
      </span>
    </button>
  )
}
