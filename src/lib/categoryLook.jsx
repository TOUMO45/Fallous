// Each spending category has its own icon and colour, used everywhere money
// is shown (list, picker, report) so the farmer recognises it at a glance.
import {
  Bird, Wheat, Pill, Syringe, HardHat, Layers, Flame, Zap, Droplet, Stethoscope, Sparkles, Truck, Home, MoreHorizontal,
} from 'lucide-react'

export const CATEGORY_LOOK = {
  chicks: { icon: Bird, color: '#D99E0C' },
  feed: { icon: Wheat, color: '#B7791F' },
  medicine: { icon: Pill, color: '#0284C7' },
  vaccine: { icon: Syringe, color: '#6366F1' },
  labor: { icon: HardHat, color: '#059669' },
  litter: { icon: Layers, color: '#92400E' },
  heating: { icon: Flame, color: '#F28C45' },
  electricity: { icon: Zap, color: '#CA8A04' },
  water: { icon: Droplet, color: '#0891B2' },
  vet: { icon: Stethoscope, color: '#7C3AED' },
  cleaning: { icon: Sparkles, color: '#0D9488' },
  transport: { icon: Truck, color: '#475569' },
  rent: { icon: Home, color: '#78716C' },
  other: { icon: MoreHorizontal, color: '#64756D' },
}

export const lookOf = (category) => CATEGORY_LOOK[category] || CATEGORY_LOOK.other

// A rounded square tinted with the category colour, holding its icon.
export function CategoryIcon({ category, size = 'md' }) {
  const { icon: Icon, color } = lookOf(category)
  const box = size === 'lg' ? 'w-14 h-14 rounded-2xl' : size === 'sm' ? 'w-8 h-8 rounded-lg' : 'w-11 h-11 rounded-xl'
  const ic = size === 'lg' ? 'w-8 h-8' : size === 'sm' ? 'w-4 h-4' : 'w-6 h-6'
  return (
    <span className={`${box} shrink-0 inline-flex items-center justify-center`} style={{ backgroundColor: `${color}1F`, color }} aria-hidden="true">
      <Icon className={ic} />
    </span>
  )
}
