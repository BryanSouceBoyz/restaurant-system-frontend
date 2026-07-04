import { BookOpen, CheckCircle2, Clock3, FolderOpen, Star } from 'lucide-react'
import type { MenuStats as MenuStatsType } from '../types/menu-types'

interface MenuStatsProps {
  stats?: MenuStatsType
}

const statsConfig = [
  { key: 'totalItems', label: 'Total de platos', icon: BookOpen },
  { key: 'availableItems', label: 'Disponibles', icon: CheckCircle2 },
  { key: 'unavailableItems', label: 'No disponibles', icon: Clock3 },
  { key: 'activeCategories', label: 'Categorías activas', icon: FolderOpen },
  { key: 'featuredItems', label: 'Destacados', icon: Star },
] as const

export function MenuStats({ stats }: MenuStatsProps) {
  return (
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5" aria-label="Estadísticas de menú">
      {statsConfig.map((item) => {
        const Icon = item.icon
        return (
          <article key={item.key} className="rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] p-4 shadow-[var(--shadow-soft)]">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-gray-medium)]">{item.label}</p>
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[rgba(122,15,46,0.08)] text-[var(--color-burgundy)]">
                <Icon size={18} aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-semibold text-[var(--color-charcoal)]">{stats?.[item.key] ?? 0}</p>
          </article>
        )
      })}
    </section>
  )
}
