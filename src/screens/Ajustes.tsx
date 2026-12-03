import { useEffect, useRef, useState } from 'react'
import { ChevronRight, CloudDownload, CloudUpload, HardDrive, PiggyBank, Repeat } from 'lucide-react'
import type { Categoria, Cuenta, CuentaId, Movimiento, Regla } from '../db/types'
import { exportarCopia, leerCopia, restaurarCopia, type InfoCopia } from '../db/copia'
import { fijarSaldoInicial } from '../db/acciones'
import { pedirAlmacenamientoPersistente } from '../db/db'
import { useAjuste } from '../lib/datos'
import { diasDesde, fechaLarga, hoy } from '../lib/dates'
import { centimosATexto, eur, leerImporte } from '../lib/money'
import { Dialogo } from '../components/Dialogo'
import { GastosFijos } from '../components/GastosFijos'

interface Props {
  cuentas: Cuenta[]
  categorias: Categoria[]
  movimientos: Movimiento[]
  reglas: Regla[]
}

export function Ajustes({ cuentas, categorias, movimientos, reglas }: Props) {
  const [verFijos, setVerFijos] = useState(false)
  const ultima = useAjuste<number | null>('copia:ultima', null)
  const [mensaje, setMensaje] = useState<{ ok: boolean; texto: string } | null>(null)
  const [pendiente, setPendiente] = useState<{ info: InfoCopia; datos: unknown } | null>(null)
  const [persistente, setPersistente] = useState<boolean | null>(null)
  const [editarInicial, setEditarInicial] = useState<CuentaId | null>(null)
  const archivo = useRef<HTMLInputElement>(null)

  useEffect(() => {
    pedirAlmacenamientoPersistente().then(setPersistente)
  }, [])

  async function exportar() {
    setMensaje(null)
    try {
      if (await exportarCopia()) setMensaje({ ok: true, texto: 'Copia guardada. ¡Bien hecho!' })
    } catch (e) {
      setMensaje({ ok: false, texto: `No se pudo crear la copia: ${(e as Error).message}` })
    }
  }

  async function elegirArchivo(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    setMensaje(null)
    try {
      setPendiente(await leerCopia(f))
    } catch (err) {
      setMensaje({ ok: false, texto: (err as Error).message })
    }
  }

  async function restaurar() {
    if (!pendiente) return
    try {
      await restaurarCopia(pendiente.datos)
      setMensaje({ ok: true, texto: `Copia restaurada: ${pendiente.info.movimientos} movimientos.` })
    } catch (e) {
      setMensaje({ ok: false, texto: `No se pudo restaurar: ${(e as Error).message}` })
    }
    setPendiente(null)
  }

  const dias = ultima ? diasDesde(ultima) : null

  return (
    <div className="px-4">
      <h1 className="pt-2 font-display text-[28px] font-bold">Ajustes</h1>

      <button type="button" onClick={() => setVerFijos(true)} className="pulsable mt-4 flex w-full items-center gap-3 rounded-3xl bg-tarjeta px-5 py-4 text-left">
        <Repeat size={22} className="text-acento" />
        <span className="flex-1">
          <span className="block text-[16px] font-medium">Gastos fijos</span>
          <span className="block text-[13px] text-suave">
            {reglas.filter((r) => r.activa).length} activos · se apuntan solos cada mes
          </span>
        </span>
        <ChevronRight size={20} className="text-suave" />
      </button>

      <h2 className="mb-2 mt-6 px-1 text-[13px] font-semibold uppercase tracking-wide text-suave">Copia de seguridad</h2>
      <div className="rounded-3xl bg-tarjeta p-5">
        <p className="text-[15px] leading-snug text-suave">
          Tus datos solo están en este iPhone. Haz una copia cada semana y guárdala en <b className="text-texto">iCloud Drive</b>{' '}
          (en el menú que aparece, elige <b className="text-texto">«Guardar en Archivos»</b>).
        </p>
        <p className={`mt-3 text-[15px] font-medium ${dias === null || dias >= 7 ? 'text-aviso' : 'text-ingreso'}`}>
          {dias === null ? 'Todavía no has hecho ninguna copia.' : dias === 0 ? 'Última copia: hoy.' : `Última copia: hace ${dias} ${dias === 1 ? 'día' : 'días'}.`}
        </p>
        <button type="button" onClick={exportar} className="pulsable mt-4 flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-acento py-3.5 text-[16px] font-semibold text-black">
          <CloudUpload size={20} /> Hacer copia ahora
        </button>
        <button type="button" onClick={() => archivo.current?.click()} className="pulsable mt-2 flex w-full items-center justify-center gap-2 rounded-2xl bg-elevado py-3.5 text-[16px] font-medium">
          <CloudDownload size={20} /> Restaurar desde una copia
        </button>
        <input ref={archivo} type="file" accept=".json,application/json" className="hidden" onChange={elegirArchivo} />
        {mensaje && <p className={`mt-3 text-[14px] ${mensaje.ok ? 'text-ingreso' : 'text-gasto'}`}>{mensaje.texto}</p>}
      </div>

      <h2 className="mb-2 mt-6 px-1 text-[13px] font-semibold uppercase tracking-wide text-suave">Saldo inicial</h2>
      <div className="overflow-hidden rounded-3xl bg-tarjeta">
        {cuentas.map((c) => {
          const ini = movimientos.find((m) => m.cuenta === c.id && m.inicial)
          return (
            <button key={c.id} type="button" onClick={() => setEditarInicial(c.id)} className="pulsable flex w-full items-center gap-3 px-5 py-4 text-left active:bg-elevado">
              <PiggyBank size={22} className="text-ingreso" />
              <span className="flex-1 text-[16px] font-medium">{c.nombre}</span>
              <span className="num text-[16px] text-suave">{ini ? eur(ini.importe) : 'Sin saldo inicial'}</span>
            </button>
          )
        })}
      </div>
      <p className="mt-2 px-1 text-[13px] leading-snug text-suave">
        El dinero que ya tenías antes de empezar a usar la app. Suma al saldo, pero no cuenta como ingreso del mes.
      </p>

      <h2 className="mb-2 mt-6 px-1 text-[13px] font-semibold uppercase tracking-wide text-suave">Almacenamiento</h2>
      <div className="flex items-start gap-3 rounded-3xl bg-tarjeta p-5">
        <HardDrive size={22} className={persistente ? 'text-ingreso' : 'text-aviso'} />
        <p className="text-[14px] leading-snug text-suave">
          {persistente === null
            ? 'Comprobando…'
            : persistente
              ? 'El iPhone ha marcado los datos como permanentes: no los borrará para ganar espacio.'
              : 'El iPhone no ha confirmado que los datos sean permanentes. Asegúrate de usar la app instalada en la pantalla de inicio y de hacer copias.'}
          <br />
          <span className="text-[13px]">{movimientos.length} movimientos guardados.</span>
        </p>
      </div>

      <p className="mb-4 mt-6 text-center text-[12px] text-suave/70">Money Budget · versión {__APP_VERSION__}</p>

      {pendiente && (
        <Dialogo
          titulo="¿Restaurar esta copia?"
          texto={
            <>
              Copia del <b className="text-texto">{fechaLarga(pendiente.info.exportado.slice(0, 10))}</b> con{' '}
              <b className="text-texto">{pendiente.info.movimientos} movimientos</b>.
              <br /><br />
              <span className="text-gasto">Se sustituirán todos los datos actuales de la app.</span>
            </>
          }
          confirmar="Restaurar"
          peligro
          onConfirmar={restaurar}
          onCancelar={() => setPendiente(null)}
        />
      )}

      {verFijos && <GastosFijos reglas={reglas} categorias={categorias} onCerrar={() => setVerFijos(false)} />}

      {editarInicial && (
        <EditorSaldoInicial
          cuenta={cuentas.find((c) => c.id === editarInicial)!}
          actual={movimientos.find((m) => m.cuenta === editarInicial && m.inicial)}
          onCerrar={() => setEditarInicial(null)}
        />
      )}
    </div>
  )
}

function EditorSaldoInicial({ cuenta, actual, onCerrar }: { cuenta: Cuenta; actual?: Movimiento; onCerrar: () => void }) {
  const [texto, setTexto] = useState(actual ? centimosATexto(actual.importe) : '')
  const [fecha, setFecha] = useState(actual?.fecha ?? hoy())
  return (
    <Dialogo
      titulo={`Saldo inicial · ${cuenta.nombre}`}
      texto="Déjalo vacío para quitarlo."
      confirmar="Guardar"
      onConfirmar={async () => { await fijarSaldoInicial(cuenta.id, leerImporte(texto), fecha); onCerrar() }}
      onCancelar={onCerrar}
    >
      <div className="mt-4 space-y-2">
        <label className="flex items-center rounded-2xl bg-elevado px-4">
          <input
            autoFocus
            inputMode="decimal"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="0"
            className="num h-12 min-w-0 flex-1 bg-transparent text-xl font-semibold outline-none"
          />
          <span className="text-xl text-suave">€</span>
        </label>
        <label className="flex items-center justify-between rounded-2xl bg-elevado px-4 py-3 text-[15px]">
          <span className="text-suave">Fecha</span>
          <input type="date" value={fecha} onChange={(e) => e.target.value && setFecha(e.target.value)} className="bg-transparent text-right outline-none" />
        </label>
      </div>
    </Dialogo>
  )
}
