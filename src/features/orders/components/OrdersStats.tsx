import { CircleDollarSign, ClipboardList, CookingPot, CheckCircle2 } from 'lucide-react'
import type { OrderStats } from '../types/order-types'
import { formatOrderPrice } from '../utils/order-utils'

interface OrdersStatsProps {
  stats?: OrderStats
  isLoading?: boolean
}

export function OrdersStats({ stats, isLoading = false }: OrdersStatsProps) {
  const cards = [
    { label: 'Pedidos registrados', value: stats?.totalOrders ?? 0, helper: 'Histórico disponible', icon: ClipboardList },
    { label: 'Pedidos activos', value: stats?.activeOrders ?? 0, helper: 'Pendientes de cierre', icon: CookingPot },
    { label: 'Listos para servir', value: stats?.readyOrders ?? 0, helper: 'Requieren atención', icon: CheckCircle2 },
    { label: 'Valor activo', value: formatOrderPrice(stats?.activeValue ?? 0), helper: `${stats?.servedOrders ?? 0} pedidos servidos`, icon: CircleDollarSign },
  ]

  return (
    <section aria-label="Resumen de pedidos" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(({ label, value, helper, icon: Icon }) => (
        <article key={label} className="rounded-2xl border border-[var(--color-gray-light)] bg-[var(--color-white)] p-4 shadow-[var(--shadow-soft)]">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-gray-medium)]">{label}</p>
              <p className="mt-2 truncate text-2xl font-semibold text-[var(--color-charcoal)]">{isLoading ? '—' : value}</p>
              <p className="mt-1 text-xs text-[var(--color-gray-medium)]">{helper}</p>
            </div>
            <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-[rgba(122,15,46,0.08)] text-[var(--color-burgundy)]">
              <Icon size={19} aria-hidden="true" />
            </span>
          </div>
        </article>
      ))}
    </section>
  )
}
