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
