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
