export type CuentaId = 'personal' | 'dome'
export type Tipo = 'gasto' | 'ingreso'

export interface Cuenta {
  id: CuentaId
  nombre: string
  orden: number
}

export interface Categoria {
  id: string
  cuenta: CuentaId
  tipo: Tipo
  nombre: string
  icono: string
  color: string
  orden: number
  /** Marca interna para categorías con un papel especial (sueldo, salario, rodajes, impuestos…) */
  clave?: string
}

export interface Movimiento {
  id: string
  cuenta: CuentaId
  tipo: Tipo
  /** En céntimos, siempre positivo */
  importe: number
  categoria: string
  /** "AAAA-MM-DD" */
  fecha: string
  nota?: string
  /** Fase 2: nombre del rodaje */
  rodaje?: string
  /** Fase 2: une el gasto en DOME y el ingreso en Personal del salario */
  transferencia?: string
  /** Fase 2: gasto fijo que lo generó */
  regla?: string
  /** Viene de una hucha (pago a Hacienda, venta de inversión): se borra junto con ella */
  apartado?: string
  /** Saldo inicial de la cuenta: cuenta para el saldo, pero no como ingreso del mes */
  inicial?: boolean
  creado: number
  editado: number
}

export interface Ajuste {
  clave: string
  valor: unknown
}

/** Tipo de gasto fijo: "sueldo" = traspaso automático de DOME a Personal */
export type TipoRegla = Tipo | 'sueldo'

/** Gasto (o ingreso) fijo mensual que la app apunta sola */
export interface Regla {
  id: string
  nombre: string
  tipo: TipoRegla
  /** Para "sueldo" se ignora: siempre de DOME a Personal */
  cuenta: CuentaId
  /** Para "sueldo" se ignora: usa Sueldo (DOME) y Salario (Personal) */
  categoria: string
  importe: number
  /** Día del mes (1–31). Si el mes es más corto, se usa el último día */
  dia: number
  activa: boolean
  /** Primer mes ("AAAA-MM") que se puede apuntar */
  desde: string
  creado: number
  editado: number
}

/** Registro de "esta regla ya se apuntó este mes", para no duplicar nunca */
export interface Generado {
  clave: string
  regla: string
  mes: string
}

/** Objetivo de ahorro: viaje, ordenador, máquina nueva para el estudio… */
export interface Objetivo {
  id: string
  /** Cuenta de la que sale el dinero que aportas */
  cuenta: CuentaId
  nombre: string
  /** Importe meta en céntimos */
  meta: number
  icono: string
  color: string
  orden: number
  creado: number
}

/** Activo en el que inviertes (Bitcoin, una acción…) */
export interface Activo {
  id: string
  /** Cuenta con la que inviertes (de ella salen las aportaciones y a ella vuelven las ventas) */
  cuenta: CuentaId
  nombre: string
  icono: string
  color: string
  orden: number
  creado: number
}

/**
 * Movimiento de una hucha. hucha = "impuestos" | "obj:<id>" | "inv:<id>"
 * - aporte: meter dinero (baja el disponible)
 * - retirada: sacar dinero de un objetivo (vuelve al disponible)
 * - pago: pago a Hacienda (baja la hucha y crea el gasto "Impuestos")
 * - previo: ya invertido antes de empezar (suma al saldo y a la hucha)
 * - venta: venta de una inversión (importe = lo recibido; ganancia = lo que dice el broker)
 */
export type TipoApartado = 'aporte' | 'retirada' | 'pago' | 'previo' | 'venta'
export type Concepto = 'IVA' | 'IRPF' | 'Otro'

export interface Apartado {
  id: string
  hucha: string
  tipo: TipoApartado
  importe: number
  fecha: string
  nota?: string
  /** Solo pagos a Hacienda */
  concepto?: Concepto
  /** Solo ventas: ganancia (positiva) o pérdida (negativa), en céntimos */
  ganancia?: number
  /** Movimiento creado a la vez (gasto Impuestos, ingreso/gasto de inversión) */
  movimiento?: string
  creado: number
}
