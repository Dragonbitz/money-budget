import { useEffect, useState } from 'react'
import { ChartPie, House, List, Minus, PiggyBank, Plus, Settings } from 'lucide-react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import type { CuentaId, Movimiento, Tipo } from './db/types'
import { useDatos } from './lib/datos'
import { mesActual } from './lib/dates'
import { Inicio } from './screens/Inicio'
import { Movimientos } from './screens/Movimientos'
import { Ajustes } from './screens/Ajustes'
import { HojaMovimiento } from './components/HojaMovimiento'
import { HojaSueldo } from './components/HojaSueldo'
import { Categorias } from './screens/Categorias'
import { generarFijos } from './db/fijos'
import { Huchas } from './screens/Huchas'
import { calcularReservas } from './db/huchas'
import { borrarMovimiento } from './db/acciones'
import { Dialogo } from './components/Dialogo'

type Pestana = 'inicio' | 'movimientos' | 'categorias' | 'huchas' | 'ajustes'

type Hoja =
  | { clase: 'mov'; tipo: Tipo; movimiento?: Movimiento; atajo?: { cuenta: CuentaId; clave: string } }
  | { clase: 'sueldo'; movimiento?: Movimiento }

const PESTANAS: { id: Pestana; nombre: string; Icono: typeof House }[] = [
  { id: 'inicio', nombre: 'Inicio', Icono: House },
  { id: 'movimientos', nombre: 'Movimientos', Icono: List },
  { id: 'categorias', nombre: 'Análisis', Icono: ChartPie },
  { id: 'huchas', nombre: 'Huchas', Icono: PiggyBank },
  { id: 'ajustes', nombre: 'Ajustes', Icono: Settings },
]

export default function App() {
  const { cargado, cuentas, categorias, movimientos, reglas, objetivos, activos, apartados } = useDatos()
  const reservas = calcularReservas(apartados, objetivos, activos)
  const [vinculado, setVinculado] = useState<Movimiento | null>(null)
  const [pestana, setPestana] = useState<Pestana>('inicio')
  const [mes, setMes] = useState(mesActual())
  const [hoja, setHoja] = useState<Hoja | null>(null)

  // Gastos fijos: se apuntan al abrir la app y cada vez que vuelves a ella
  useEffect(() => {
    const revisar = () => { if (document.visibilityState === 'visible') generarFijos() }
    revisar()
    document.addEventListener('visibilitychange', revisar)
    return () => document.removeEventListener('visibilitychange', revisar)
  }, [])

  const ir = (p: Pestana) => {
    setPestana(p)
    window.scrollTo({ top: 0 })
  }
  const editar = (m: Movimiento) =>
    m.apartado ? setVinculado(m) : setHoja(m.transferencia ? { clase: 'sueldo', movimiento: m } : { clase: 'mov', tipo: m.tipo, movimiento: m })
  // Importe propuesto al pasar dinero a Personal: el del sueldo automático, si existe
  const sueldoSugerido = reglas.find((r) => r.tipo === 'sueldo' && r.activa)?.importe

  if (!cargado) return <div className="h-full bg-fondo" />

  return (
    <div className="min-h-full bg-fondo pt-segura">
      <main className="pb-[calc(170px+env(safe-area-inset-bottom))]" key={pestana} inert={!!hoja}>
        <div className="anim-entrar">
          {pestana === 'inicio' && (
            <Inicio
              mes={mes} setMes={setMes} cuentas={cuentas} categorias={categorias} movimientos={movimientos} reservas={reservas}
              onEditar={editar} onVerTodos={() => ir('movimientos')}
              onSueldo={() => setHoja({ clase: 'sueldo' })}
              onRodaje={() => setHoja({ clase: 'mov', tipo: 'ingreso', atajo: { cuenta: 'personal', clave: 'rodajes' } })}
            />
          )}
          {pestana === 'movimientos' && (
            <Movimientos mes={mes} setMes={setMes} cuentas={cuentas} categorias={categorias} movimientos={movimientos} onEditar={editar} />
          )}
          {pestana === 'categorias' && (
            <Categorias mes={mes} setMes={setMes} cuentas={cuentas} categorias={categorias} movimientos={movimientos} onEditar={editar} />
          )}
          {pestana === 'huchas' && <Huchas objetivos={objetivos} activos={activos} apartados={apartados} />}
          {pestana === 'ajustes' && <Ajustes cuentas={cuentas} categorias={categorias} movimientos={movimientos} reglas={reglas} />}
        </div>
      </main>

      {/* Barra inferior fija: botones de añadir + navegación */}
      <div inert={!!hoja} className="fixed inset-x-0 bottom-0 z-40 border-t border-white/5 bg-fondo/85 pb-segura backdrop-blur-xl">
        <div className="grid grid-cols-2 gap-3 px-4 pt-3">
          <button type="button" onClick={() => setHoja({ clase: 'mov', tipo: 'gasto' })} className="pulsable flex h-14 items-center justify-center gap-2 rounded-2xl bg-gasto text-[17px] font-semibold text-black shadow-lg shadow-gasto/20">
            <Minus size={20} strokeWidth={2.75} /> Gasto
          </button>
          <button type="button" onClick={() => setHoja({ clase: 'mov', tipo: 'ingreso' })} className="pulsable flex h-14 items-center justify-center gap-2 rounded-2xl bg-ingreso text-[17px] font-semibold text-black shadow-lg shadow-ingreso/20">
            <Plus size={20} strokeWidth={2.75} /> Ingreso
          </button>
        </div>
        <nav className="mt-1 grid grid-cols-5">
          {PESTANAS.map(({ id, nombre, Icono }) => (
            <button
              key={id}
              type="button"
              onClick={() => ir(id)}
              aria-current={pestana === id ? 'page' : undefined}
              className={`flex flex-col items-center gap-0.5 pt-2 pb-1 text-[11px] font-medium transition-colors ${pestana === id ? 'text-texto' : 'text-suave/70'}`}
            >
              <Icono size={22} strokeWidth={pestana === id ? 2.4 : 2} />
              {nombre}
            </button>
          ))}
        </nav>
      </div>

      {hoja?.clase === 'mov' && (
        <HojaMovimiento
          key={hoja.movimiento?.id ?? hoja.tipo}
          tipo={hoja.tipo}
          movimiento={hoja.movimiento}
          atajo={hoja.atajo}
          cuentas={cuentas}
          categorias={categorias}
          onCerrar={() => setHoja(null)}
        />
      )}
      {hoja?.clase === 'sueldo' && (
        <HojaSueldo movimiento={hoja.movimiento} importeSugerido={sueldoSugerido} onCerrar={() => setHoja(null)} />
      )}

      {vinculado && (
        <Dialogo
          titulo="Viene de una hucha"
          texto={<>Este movimiento se creó desde <b className="text-texto">Huchas</b> ({vinculado.nota}). Para corregirlo, ve a Huchas y toca el apunte en su historial. Si lo borras aquí, también se borra el apunte de la hucha.</>}
          confirmar="Borrar"
          peligro
          onConfirmar={async () => { await borrarMovimiento(vinculado.id); setVinculado(null) }}
          onCancelar={() => setVinculado(null)}
        />
      )}

      <AvisoActualizacion />
    </div>
  )
}

/** Cuando publico una versión nueva, aparece este aviso para actualizar cuando te venga bien. */
function AvisoActualizacion() {
  const { needRefresh: [hayNueva], updateServiceWorker } = useRegisterSW()
  if (!hayNueva) return null
  return (
    <div className="anim-entrar fixed inset-x-4 top-[calc(env(safe-area-inset-top)+8px)] z-[70] flex items-center gap-3 rounded-2xl bg-elevado p-3 pl-4 shadow-2xl">
      <span className="flex-1 text-[14px]">Hay una versión nueva de la app.</span>
      <button type="button" onClick={() => updateServiceWorker(true)} className="pulsable rounded-xl bg-acento px-3.5 py-2 text-[14px] font-semibold text-black">
        Actualizar
      </button>
    </div>
  )
}
