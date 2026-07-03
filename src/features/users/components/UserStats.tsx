import { ChefHat, ShieldCheck, UserCheck, UserRoundCog, Users, UserX, WalletCards } from 'lucide-react'
import type { UsersStats } from '../types/user-types'

interface UserStatsProps {
  stats: UsersStats
}

export function UserStats({ stats }: UserStatsProps) {
  const items = [
    { label: 'Total', value: stats.total, icon: Users },
    { label: 'Activos', value: stats.active, icon: UserCheck },
    { label: 'Bloqueados', value: stats.blocked, icon: UserX },
    { label: 'Administradores', value: stats.admins, icon: ShieldCheck },
    { label: 'Recepción', value: stats.receptionists, icon: UserRoundCog },
    { label: 'Meseros', value: stats.waiters, icon: Users },
    { label: 'Cocina', value: stats.kitchen, icon: ChefHat },
    { label: 'Cajeros', value: stats.cashiers, icon: WalletCards },
    { label: 'Gerentes', value: stats.managers, icon: UserRoundCog },
  ]

  return (
    <section aria-label="Estadísticas de usuarios" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      {items.map((item) => (
        <article key={item.label} className="rounded-lg border border-[rgba(122,15,46,0.09)] bg-[var(--color-white)] p-4 shadow-[var(--shadow-soft)]">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-[var(--color-gray-medium)]">{item.label}</p>
              <p className="mt-1 text-2xl font-semibold text-[var(--color-burgundy-dark)]">{item.value}</p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[rgba(212,175,55,0.16)] text-[var(--color-burgundy)]">
              <item.icon size={20} aria-hidden="true" />
            </span>
          </div>
        </article>
      ))}
    </section>
  )
}
