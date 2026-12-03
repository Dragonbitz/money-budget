import type { Categoria, Cuenta, CuentaId, Tipo } from './types'

export const CUENTAS: Cuenta[] = [
  { id: 'personal', nombre: 'Personal', orden: 0 },
  { id: 'dome', nombre: 'DOME', orden: 1 },
]

export const COLORES = {
  azul: '#5E9EFF', naranja: '#FF9F43', verde: '#34C77B', coral: '#FF6B6B', lila: '#A78BFA',
  turquesa: '#2DD4BF', rosa: '#F472B6', amarillo: '#FACC15', indigo: '#818CF8', cielo: '#38BDF8',
  gris: '#8E8E93',
}

type Def = [nombre: string, icono: string, color: string, clave?: string]

const C = COLORES
const DEFS: Record<CuentaId, Record<Tipo, Def[]>> = {
  personal: {
    gasto: [
      ['Alquiler casa', 'casa', C.azul, 'alquiler'],
      ['Supermercado', 'carrito', C.verde],
      ['Gasto coche', 'coche', C.naranja],
      ['Restaurantes', 'cubiertos', C.coral],
      ['Suscripciones', 'tele', C.lila, 'suscripciones'],
      ['Gimnasio', 'pesas', C.turquesa],
      ['Educación', 'estudios', C.indigo],
      ['Vacaciones', 'avion', C.cielo],
      ['Ropa', 'camiseta', C.rosa],
      ['Salud', 'salud', C.coral],
      ['Seguros', 'escudo', C.amarillo],
      ['Otros', 'otros', C.gris, 'otros'],
    ],
    ingreso: [
      ['Salario', 'cartera', C.verde, 'salario'],
      ['Rodajes', 'claqueta', C.naranja, 'rodajes'],
      ['Inversiones', 'grafica', C.azul, 'inversiones'],
      ['Otros', 'otros', C.gris, 'otros'],
    ],
  },
  dome: {
    gasto: [
      ['Alquiler', 'tienda', C.azul, 'alquiler'],
      ['Material', 'pincel', C.naranja],
      ['Suministros', 'rayo', C.amarillo],
      ['Gestoría', 'documento', C.indigo],
      ['Publicidad', 'megafono', C.rosa],
      ['Impuestos', 'hacienda', C.coral, 'impuestos'],
      ['Suscripciones', 'pantallas', C.cielo, 'suscripciones'],
      ['Seguros', 'escudo', C.turquesa],
      ['Autónomo', 'carnet', C.lila],
      ['Sueldo', 'sueldo', C.verde, 'sueldo'],
      ['Otros', 'otros', C.gris, 'otros'],
    ],
    ingreso: [
      ['Cash', 'billete', C.verde],
      ['Bizum', 'movil', C.cielo],
      ['Alquiler box', 'sillon', C.naranja],
      ['Otros', 'otros', C.gris, 'otros'],
    ],
  },
}

export function categoriasPorDefecto(): Categoria[] {
  const out: Categoria[] = []
  for (const cuenta of ['personal', 'dome'] as CuentaId[]) {
    for (const tipo of ['gasto', 'ingreso'] as Tipo[]) {
      DEFS[cuenta][tipo].forEach(([nombre, icono, color, clave], orden) => {
        out.push({ id: crypto.randomUUID(), cuenta, tipo, nombre, icono, color, orden, ...(clave ? { clave } : {}) })
      })
    }
  }
  return out
}
