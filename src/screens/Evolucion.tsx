import { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import type { Cuenta, Movimiento } from '../db/types'
import { mesActual, nombreMes } from '../lib/dates'
import { eur } from '../lib/money'
import {
  COLOR_GASTOS, COLOR_INGRESOS, mediaMesesCerrados, mesesHasta, primerMesConDatos, totalesPorMes, type Ambito,
} from '../lib/estadisticas'
import { GraficoColumnas, Leyenda } from '../components/GraficoColumnas'
import { Segmentos } from '../components/Pantalla'
import { Titulo } from '../components/Selectores'

interface Props {
  cuentas: Cuenta[]
  movimientos: Movimiento[]
  /** Abrir "Por categoría" en ese mes y cuenta */
  onVerMes: (mes: string, ambito: Ambito) => void
}

/** Cómo van los meses: ingresos, gastos y lo que queda (resultado). */
export function Evolucion({ cuentas, movimientos, onVerMes }: Props) {
  const [ambito, setAmbito] = useState<Ambito>('personal')
  const [rango, setRango] = useState<'6' | '12'>('6')
  const actual = mesActual()
  const desde = primerMesConDatos(movimientos, ambito)
  // El gráfico empieza en tu primer mes con datos: nada de meses vacíos de antes de usar la app
  const ventana = mesesHasta(actual, Number(rango))
  const meses = ventana.filter((m) => !desde || m >= desde)
  const historial = desde ? mesesHasta(actual, 120).filter((m) => m >= desde).length : 1
  const [selMes, setSelMes] = useState(actual)
  const i = Math.max(0, meses.indexOf(selMes) >= 0 ? meses.indexOf(selMes) : meses.length - 1)

  const totales = totalesPorMes(movimientos, ambito, meses)
  const ingresos = totales.map((t) => t.ingresos)
  const gastos = totales.map((t) => t.gastos)
  const series = [
    { nombre: 'Ingresos', color: COLOR_INGRESOS, valores: ingresos },
    { nombre: 'Gastos', color: COLOR_GASTOS, valores: gastos },
  ]
  const mI = mediaMesesCerrados(ingresos, meses, desde)
  const mG = mediaMesesCerrados(gastos, meses, desde)
  const t = totales[i]
  const resultado = t.ingresos - t.gastos

  // Este año (enero → hoy)
  const anio = actual.slice(0, 4)
  const delAnio = totalesPorMes(movimientos, ambito, mesesHasta(actual, Number(actual.slice(5, 7))))
  const anioI = delAnio.reduce((s, x) => s + x.ingresos, 0)
  const anioG = delAnio.reduce((s, x) => s + x.gastos, 0)

  const opcionesAmbito = [...cuentas.map((c) => ({ id: c.id as Ambito, nombre: c.nombre })), { id: 'todas' as Ambito, nombre: 'Juntas' }]
  const filas = [...totales].reverse()

  return (
    <>
      <Segmentos valor={ambito} opciones={opcionesAmbito} onChange={setAmbito} className="mt-3" />
      {ambito === 'todas' && <p className="mt-2 px-1 text-[12px] leading-snug text-suave">Juntas no cuenta el sueldo DOME → Personal: es tu dinero cambiando de bolsillo.</p>}

      <section className="mt-3 rounded-3xl bg-tarjeta p-5">
        <div className="flex items-center justify-between">
          <Leyenda series={series} />
          {historial > 6 && (
            <div className="flex shrink-0 rounded-full bg-elevado p-0.5 text-[12px] font-semibold">
              {(['6', '12'] as const).map((r) => (
                <button key={r} type="button" onClick={() => setRango(r)} aria-pressed={rango === r}
                  className={`whitespace-nowrap rounded-full px-2.5 py-1 ${rango === r ? 'bg-tarjeta text-texto' : 'text-suave'}`}>
                  {r === '6' ? '6 meses' : '12 meses'}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="mt-3">
          <GraficoColumnas meses={meses} series={series} sel={i} onSel={(k) => setSelMes(meses[k])} />
        </div>

        {/* Lectura del mes tocado: aquí están las cifras exactas */}
        <div className="mt-3 rounded-2xl bg-elevado/60 px-4 py-3">
          <p className="text-[13px] font-semibold">{nombreMes(meses[i])}{meses[i] === actual && <span className="font-normal text-suave"> · en curso</span>}</p>
          <div className="num mt-1.5 grid grid-cols-3 gap-2 text-[13px]">
            <Dato color={COLOR_INGRESOS} nombre="Ingresos" valor={eur(t.ingresos)} />
            <Dato color={COLOR_GASTOS} nombre="Gastos" valor={eur(t.gastos)} />
            <Dato nombre="Resultado" valor={eur(resultado, { sign: true })} tono={resultado < 0 ? 'text-gasto' : resultado > 0 ? 'text-ingreso' : ''} />
          </div>
          {ambito !== 'todas' && (
            <button type="button" onClick={() => onVerMes(meses[i], ambito)} className="pulsable mt-2 flex items-center gap-1 text-[13px] font-semibold text-acento">
              Ver en qué se fue <ChevronRight size={15} />
            </button>
          )}
        </div>
      </section>

      <Titulo>Media al mes</Titulo>
      {mI && mG ? (
        <>
          <div className="grid grid-cols-3 gap-2">
            <Tile nombre="Ingresos" valor={eur(mI.media, { decimals: false })} />
            <Tile nombre="Gastos" valor={eur(mG.media, { decimals: false })} />
            <Tile nombre="Ahorro" valor={eur(mI.media - mG.media, { decimals: false, sign: true })} tono={mI.media - mG.media < 0 ? 'text-gasto' : 'text-ingreso'} />
          </div>
          <p className="mt-2 px-1 text-[12px] text-suave">
            De {mI.meses === 1 ? '1 mes cerrado' : `los ${mI.meses} meses cerrados`} del gráfico (el mes en curso no cuenta porque aún está a medias).
          </p>
        </>
      ) : (
        <p className="rounded-2xl bg-tarjeta px-4 py-3 text-[14px] leading-snug text-suave">
          La media aparecerá cuando termine tu primer mes completo con la app.
        </p>
      )}

      <Titulo>En {anio}</Titulo>
      <div className="grid grid-cols-3 gap-2">
        <Tile nombre="Ingresos" valor={eur(anioI, { decimals: false })} />
        <Tile nombre="Gastos" valor={eur(anioG, { decimals: false })} />
        <Tile nombre="Resultado" valor={eur(anioI - anioG, { decimals: false, sign: true })} tono={anioI - anioG < 0 ? 'text-gasto' : 'text-ingreso'} />
      </div>

      {/* La misma información que el gráfico, en tabla (para leer cifras exactas o con VoiceOver) */}
      <Titulo>Mes a mes</Titulo>
      <div className="overflow-hidden rounded-3xl bg-tarjeta">
        <div className="grid grid-cols-[1fr_auto_auto_auto] gap-x-3 px-4 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wide text-suave">
          <span>Mes</span><span className="w-[72px] text-right">Ingresos</span><span className="w-[72px] text-right">Gastos</span><span className="w-[76px] text-right">Resultado</span>
        </div>
        {filas.map((x) => {
          const r = x.ingresos - x.gastos
          return (
            <div key={x.mes} className="num grid grid-cols-[1fr_auto_auto_auto] gap-x-3 border-t border-white/5 px-4 py-2.5 text-[13px]">
              <span className="truncate">{nombreMes(x.mes)}</span>
              <span className="w-[72px] text-right">{eur(x.ingresos, { decimals: false })}</span>
              <span className="w-[72px] text-right">{eur(x.gastos, { decimals: false })}</span>
              <span className={`w-[76px] text-right font-semibold ${r < 0 ? 'text-gasto' : r > 0 ? 'text-ingreso' : 'text-suave'}`}>{eur(r, { decimals: false, sign: true })}</span>
            </div>
          )
        })}
      </div>
    </>
  )
}

function Dato({ nombre, valor, color, tono = '' }: { nombre: string; valor: string; color?: string; tono?: string }) {
  return (
    <span>
      <span className="flex items-center gap-1 text-[11px] text-suave">
        {color && <span className="inline-block h-0.5 w-2.5 rounded-full" style={{ background: color }} />}{nombre}
      </span>
      <b className={`block ${tono}`}>{valor}</b>
    </span>
  )
}

function Tile({ nombre, valor, tono = '' }: { nombre: string; valor: string; tono?: string }) {
  return (
    <div className="rounded-2xl bg-tarjeta px-3 py-3">
      <p className="text-[12px] text-suave">{nombre}</p>
      <p className={`num mt-0.5 text-[16px] font-bold ${tono}`}>{valor}</p>
    </div>
  )
}
