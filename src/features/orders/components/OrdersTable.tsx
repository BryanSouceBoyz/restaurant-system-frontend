import { Eye, Pencil } from 'lucide-react'
import type { RestaurantTable } from '../../tables/types/table-types'
import type { User } from '../../users/types/user-types'
import type { RestaurantOrder } from '../types/order-types'
import { formatOrderDateTime, formatOrderPrice, getOrderStatusBadgeClass, orderStatusLabels } from '../utils/order-utils'

interface OrdersTableProps {
  orders: RestaurantOrder[]
  tables: RestaurantTable[]
  waiters: User[]
  canEditDraft: boolean
  onView: (order: RestaurantOrder) => void
  onEdit: (order: RestaurantOrder) => void
}

const tableName = (tables: RestaurantTable[], tableId: string) => tables.find((table) => table.id === tableId)?.code ?? 'Mesa no disponible'
const waiterName = (waiters: User[], waiterId: string) => {
  const waiter = waiters.find((entry) => entry.id === waiterId)
  return waiter ? `${waiter.firstName} ${waiter.lastName}` : 'Mesero no disponible'
}

export function OrdersTable({ orders, tables, waiters, canEditDraft, onView, onEdit }: OrdersTableProps) {
  return (
    <section className="overflow-hidden rounded-2xl border border-[var(--color-gray-light)] bg-[var(--color-white)] shadow-[var(--shadow-soft)]">
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[900px] border-collapse text-left text-sm">
          <thead className="bg-[rgba(251,247,242,0.75)] text-xs uppercase tracking-wide text-[var(--color-gray-medium)]">
            <tr>
              <th className="px-4 py-3 font-semibold">Pedido</th>
              <th className="px-4 py-3 font-semibold">Mesa</th>
              <th className="px-4 py-3 font-semibold">Mesero</th>
              <th className="px-4 py-3 font-semibold">Estado</th>
              <th className="px-4 py-3 font-semibold">Artículos</th>
              <th className="px-4 py-3 font-semibold">Total</th>
              <th className="px-4 py-3 font-semibold">Actualizado</th>
              <th className="px-4 py-3 text-right font-semibold">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-gray-light)]">
            {orders.map((order) => (
              <tr key={order.id} className="transition hover:bg-[rgba(251,247,242,0.55)]">
                <td className="px-4 py-4">
                  <p className="font-semibold text-[var(--color-charcoal)]">{order.code}</p>
                  <p className="mt-1 max-w-44 truncate text-xs text-[var(--color-gray-medium)]">{order.guestName || 'Sin nombre de cliente'}</p>
                </td>
                <td className="px-4 py-4 font-medium text-[var(--color-charcoal)]">{tableName(tables, order.tableId)}</td>
                <td className="px-4 py-4 text-[var(--color-gray-medium)]">{waiterName(waiters, order.waiterId)}</td>
                <td className="px-4 py-4">
                  <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${getOrderStatusBadgeClass(order.status)}`}>{orderStatusLabels[order.status]}</span>
                </td>
                <td className="px-4 py-4 text-[var(--color-charcoal)]">{order.items.reduce((sum, item) => sum + item.quantity, 0)}</td>
                <td className="px-4 py-4 font-semibold text-[var(--color-charcoal)]">{formatOrderPrice(order.total)}</td>
                <td className="px-4 py-4 text-xs text-[var(--color-gray-medium)]">{formatOrderDateTime(order.updatedAt)}</td>
                <td className="px-4 py-4">
                  <div className="flex justify-end gap-2">
                    <button type="button" aria-label={`Ver ${order.code}`} onClick={() => onView(order)} className="rounded-lg border border-[var(--color-gray-light)] p-2 text-[var(--color-burgundy)] transition hover:bg-[rgba(122,15,46,0.06)]"><Eye size={16} /></button>
                    {canEditDraft && order.status === 'draft' && (
                      <button type="button" aria-label={`Editar ${order.code}`} onClick={() => onEdit(order)} className="rounded-lg border border-[var(--color-gray-light)] p-2 text-[var(--color-charcoal)] transition hover:bg-[var(--color-gray-light)]"><Pencil size={16} /></button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="divide-y divide-[var(--color-gray-light)] md:hidden">
        {orders.map((order) => (
          <article key={order.id} className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-[var(--color-charcoal)]">{order.code} · {tableName(tables, order.tableId)}</p>
                <p className="mt-1 truncate text-xs text-[var(--color-gray-medium)]">{order.guestName || waiterName(waiters, order.waiterId)}</p>
              </div>
              <span className={`inline-flex flex-shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${getOrderStatusBadgeClass(order.status)}`}>{orderStatusLabels[order.status]}</span>
            </div>
            <div className="mt-3 flex items-center justify-between text-sm">
              <span className="text-[var(--color-gray-medium)]">{order.items.reduce((sum, item) => sum + item.quantity, 0)} artículos</span>
              <span className="font-semibold text-[var(--color-charcoal)]">{formatOrderPrice(order.total)}</span>
            </div>
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={() => onView(order)} className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-[var(--color-gray-light)] px-3 py-2 text-sm font-semibold text-[var(--color-burgundy)]"><Eye size={16} /> Ver</button>
              {canEditDraft && order.status === 'draft' && <button type="button" onClick={() => onEdit(order)} className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-[var(--color-gray-light)] px-3 py-2 text-sm font-semibold text-[var(--color-charcoal)]"><Pencil size={16} /> Editar</button>}
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
