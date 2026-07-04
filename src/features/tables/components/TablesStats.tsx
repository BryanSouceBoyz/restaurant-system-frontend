import { Armchair, Brush, CircleSlash, Percent, UsersRound, Utensils, CalendarClock } from 'lucide-react'
import type { TableStats as TableStatsType } from '../types/table-types'

interface TablesStatsProps {
  stats?: TableStatsType
}

const statsConfig = [
  { key: 'totalTables', label: 'Total de mesas', icon: Armchair, suffix: '' },
  { key: 'availableTables', label: 'Disponibles', icon: Utensils, suffix: '' },
  { key: 'occupiedTables', label: 'Ocupadas', icon: UsersRound, suffix: '' },
  { key: 'reservedTables', label: 'Reservadas', icon: CalendarClock, suffix: '' },
  { key: 'cleaningTables', label: 'En limpieza', icon: Brush, suffix: '' },
  { key: 'outOfServiceTables', label: 'Fuera de servicio', icon: CircleSlash, suffix: '' },
  { key: 'occupancyRate', label: 'Ocupación', icon: Percent, suffix: '%' },
] as const

export function TablesStats({ stats }: TablesStatsProps) {
  return (
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-7" aria-label="Estadísticas de mesas">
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
            <p className="mt-2 text-2xl font-semibold text-[var(--color-charcoal)]">{stats?.[item.key] ?? 0}{item.suffix}</p>
          </article>
        )
      })}
    </section>
  )
}
