import {
  Armchair, Banknote, Brush, Car, Clapperboard, Dumbbell, Ellipsis, FileText, GraduationCap,
  HandCoins, HeartPulse, House, IdCard, Landmark, Megaphone, MonitorSmartphone, PiggyBank, Plane,
  Shirt, ShieldCheck, ShoppingCart, Smartphone, Store, TrendingUp, Tv, UtensilsCrossed, Wallet, Zap,
  type LucideIcon,
} from 'lucide-react'

// Catálogo de iconos que pueden usar las categorías (en la fase 2 podrás elegir entre ellos).
export const ICONOS: Record<string, LucideIcon> = {
  casa: House, carrito: ShoppingCart, coche: Car, cubiertos: UtensilsCrossed, tele: Tv,
  pesas: Dumbbell, estudios: GraduationCap, avion: Plane, camiseta: Shirt, salud: HeartPulse,
  escudo: ShieldCheck, otros: Ellipsis, tienda: Store, pincel: Brush, rayo: Zap, documento: FileText,
  megafono: Megaphone, hacienda: Landmark, pantallas: MonitorSmartphone, carnet: IdCard,
  sueldo: HandCoins, billete: Banknote, movil: Smartphone, sillon: Armchair, cartera: Wallet,
  claqueta: Clapperboard, grafica: TrendingUp, hucha: PiggyBank,
}

export function Icono({ nombre, size = 20, className }: { nombre: string; size?: number; className?: string }) {
  const C = ICONOS[nombre] ?? Ellipsis
  return <C size={size} strokeWidth={2} className={className} />
}

/** Círculo de color con el icono de la categoría */
export function IconoCategoria({ icono, color, size = 40 }: { icono: string; color: string; size?: number }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full"
      style={{ width: size, height: size, background: `${color}26`, color }}
    >
      <Icono nombre={icono} size={Math.round(size * 0.5)} />
    </span>
  )
}
