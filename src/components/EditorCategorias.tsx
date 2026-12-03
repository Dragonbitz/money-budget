import { useEffect, useState } from 'react'
import { ChevronDown, ChevronUp, Lock, Plus } from 'lucide-react'
import type { Categoria, CuentaId, Tipo } from '../db/types'
import { borrarCategoria, CLAVES_PROTEGIDAS, guardarCategoria, moverCategoria, usosCategoria } from '../db/acciones'
import { COLORES } from '../db/semilla'
import { ICONOS, Icono, IconoCategoria } from '../lib/icons'
import { Pantalla, Segmentos } from './Pantalla'
import { Dialogo } from './Dialogo'

const CUENTAS: { id: CuentaId; nombre: string }[] = [{ id: 'personal', nombre: 'Personal' }, { id: 'dome', nombre: 'DOME' }]
const TIPOS: { id: Tipo; nombre: string }[] = [{ id: 'gasto', nombre: 'Gastos' }, { id: 'ingreso', nombre: 'Ingresos' }]

/** Pantalla para crear, renombrar, ordenar, cambiar icono/color y borrar categorías. */
export function EditorCategorias({ categorias, cuentaInicial, tipoInicial, onCerrar }: {
  categorias: Categoria[]
  cuentaInicial: CuentaId
  tipoInicial: Tipo
  onCerrar: () => void
}) {
  const [cuenta, setCuenta] = useState(cuentaInicial)
  const [tipo, setTipo] = useState(tipoInicial)
  const [editando, setEditando] = useState<Categoria | 'nueva' | null>(null)
  const lista = categorias.filter((c) => c.cuenta === cuenta && c.tipo === tipo).sort((a, b) => a.orden - b.orden)

  return (
    <Pantalla
      titulo="Categorías"
      onCerrar={onCerrar}
      pie={
        <button type="button" onClick={() => setEditando('nueva')} className="pulsable flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-acento text-[17px] font-semibold text-black">
          <Plus size={20} strokeWidth={2.5} /> Nueva categoría
        </button>
      }
    >
      <Segmentos valor={cuenta} opciones={CUENTAS} onChange={setCuenta} className="mt-2" />
      <Segmentos valor={tipo} opciones={TIPOS} onChange={setTipo} className="mt-2" />
      <p className="mt-3 px-1 text-[13px] text-suave">Las flechas cambian el orden de los botones al apuntar un movimiento.</p>
      <div className="mt-2 overflow-hidden rounded-3xl bg-tarjeta">
        {lista.map((c, i) => (
          <div key={c.id} className="flex items-center gap-1 pr-2">
            <button type="button" onClick={() => setEditando(c)} className="pulsable flex min-w-0 flex-1 items-center gap-3 px-4 py-3 text-left active:bg-elevado">
              <IconoCategoria icono={c.icono} color={c.color} />
              <span className="truncate text-[16px] font-medium">{c.nombre}</span>
              {c.clave && CLAVES_PROTEGIDAS.includes(c.clave) && <Lock size={14} className="shrink-0 text-suave" aria-label="Necesaria para el sueldo" />}
            </button>
            <button type="button" aria-label={`Subir ${c.nombre}`} disabled={i === 0} onClick={() => moverCategoria(c.id, -1)} className="flex h-9 w-9 items-center justify-center rounded-full text-suave disabled:opacity-20">
              <ChevronUp size={20} />
            </button>
            <button type="button" aria-label={`Bajar ${c.nombre}`} disabled={i === lista.length - 1} onClick={() => moverCategoria(c.id, 1)} className="flex h-9 w-9 items-center justify-center rounded-full text-suave disabled:opacity-20">
              <ChevronDown size={20} />
            </button>
          </div>
        ))}
      </div>

      {editando && (
        <EditorCategoria
          categoria={editando === 'nueva' ? undefined : editando}
          cuenta={cuenta}
          tipo={tipo}
          hermanas={lista}
          onCerrar={() => setEditando(null)}
        />
      )}
    </Pantalla>
  )
}

function EditorCategoria({ categoria, cuenta, tipo, hermanas, onCerrar }: {
  categoria?: Categoria
  cuenta: CuentaId
  tipo: Tipo
  hermanas: Categoria[]
  onCerrar: () => void
}) {
  const [nombre, setNombre] = useState(categoria?.nombre ?? '')
  const [icono, setIcono] = useState(categoria?.icono ?? 'otros')
  const [color, setColor] = useState(categoria?.color ?? COLORES.azul)
  const [borrando, setBorrando] = useState(false)
  const protegida = !!categoria?.clave && CLAVES_PROTEGIDAS.includes(categoria.clave)
  const nombreOk = nombre.trim().length > 0

  async function guardar() {
    if (!nombreOk) return
    await guardarCategoria({ id: categoria?.id, cuenta, tipo, nombre, icono, color })
    onCerrar()
  }

  return (
    <Pantalla titulo={categoria ? 'Editar categoría' : 'Nueva categoría'} onCerrar={onCerrar} z={60}
      pie={
        <div className="flex gap-2">
          {categoria && !protegida && hermanas.length > 1 && (
            <button type="button" onClick={() => setBorrando(true)} className="pulsable h-14 rounded-2xl bg-gasto/15 px-5 font-semibold text-gasto">Borrar</button>
          )}
          <button type="button" disabled={!nombreOk} onClick={guardar} className="pulsable h-14 flex-1 rounded-2xl bg-acento text-[17px] font-semibold text-black disabled:opacity-35">Guardar</button>
        </div>
      }
    >
      <div className="mt-4 flex flex-col items-center gap-3">
        <IconoCategoria icono={icono} color={color} size={72} />
        <input
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          placeholder="Nombre"
          maxLength={30}
          autoFocus={!categoria}
          className="h-12 w-full rounded-2xl bg-tarjeta px-4 text-center text-lg font-semibold outline-none placeholder:text-suave"
        />
        {protegida && <p className="text-center text-[13px] text-suave">La usa el sueldo de DOME a Personal: se puede renombrar, pero no borrar.</p>}
      </div>

      <h2 className="mb-2 mt-6 px-1 text-[13px] font-semibold uppercase tracking-wide text-suave">Color</h2>
      <div className="grid grid-cols-6 gap-3 rounded-3xl bg-tarjeta p-4">
        {Object.values(COLORES).map((c) => (
          <button key={c} type="button" aria-label={`Color ${c}`} aria-pressed={c === color} onClick={() => setColor(c)}
            className="pulsable mx-auto h-10 w-10 rounded-full"
            style={{ background: c, boxShadow: c === color ? `0 0 0 3px #2a2a2d, 0 0 0 5px ${c}` : undefined }}
          />
        ))}
      </div>

      <h2 className="mb-2 mt-6 px-1 text-[13px] font-semibold uppercase tracking-wide text-suave">Icono</h2>
      <div className="grid grid-cols-6 gap-2 rounded-3xl bg-tarjeta p-3">
        {Object.keys(ICONOS).map((n) => (
          <button key={n} type="button" aria-label={`Icono ${n}`} aria-pressed={n === icono} onClick={() => setIcono(n)}
            className="pulsable flex aspect-square items-center justify-center rounded-2xl"
            style={n === icono ? { background: `${color}33`, color } : { color: '#c7c7cc' }}
          >
            <Icono nombre={n} size={22} />
          </button>
        ))}
      </div>

      {borrando && categoria && (
        <BorrarCategoria categoria={categoria} hermanas={hermanas.filter((h) => h.id !== categoria.id)} onHecho={onCerrar} onCancelar={() => setBorrando(false)} />
      )}
    </Pantalla>
  )
}

function BorrarCategoria({ categoria, hermanas, onHecho, onCancelar }: {
  categoria: Categoria
  hermanas: Categoria[]
  onHecho: () => void
  onCancelar: () => void
}) {
  const [usos, setUsos] = useState<{ movimientos: number; reglas: number } | null>(null)
  const [destino, setDestino] = useState(hermanas.find((h) => h.clave === 'otros')?.id ?? hermanas[0]?.id)
  useEffect(() => { usosCategoria(categoria.id).then(setUsos) }, [categoria.id])
  if (!usos) return null
  const enUso = usos.movimientos + usos.reglas > 0
  return (
    <Dialogo
      titulo={`¿Borrar «${categoria.nombre}»?`}
      texto={enUso
        ? <>Tiene <b className="text-texto">{usos.movimientos} movimientos</b>{usos.reglas > 0 && <> y <b className="text-texto">{usos.reglas} gastos fijos</b></>}. ¿A qué categoría los paso?</>
        : 'No tiene movimientos.'}
      confirmar="Borrar"
      peligro
      onConfirmar={async () => { await borrarCategoria(categoria.id, enUso ? destino : undefined); onHecho() }}
      onCancelar={onCancelar}
    >
      {enUso && (
        <div className="sin-scroll mt-3 flex max-h-56 flex-col gap-1 overflow-y-auto">
          {hermanas.map((h) => (
            <button key={h.id} type="button" onClick={() => setDestino(h.id)} aria-pressed={destino === h.id}
              className={`flex items-center gap-3 rounded-2xl px-3 py-2 text-left ${destino === h.id ? 'bg-elevado ring-2 ring-acento' : ''}`}>
              <IconoCategoria icono={h.icono} color={h.color} size={32} />
              <span className="text-[15px] font-medium">{h.nombre}</span>
            </button>
          ))}
        </div>
      )}
    </Dialogo>
  )
}
