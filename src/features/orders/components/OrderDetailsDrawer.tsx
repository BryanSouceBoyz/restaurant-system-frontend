import { Clock3, Loader2, Send, Utensils, X, XCircle, CheckCircle2 } from 'lucide-react'
import type { RestaurantTable } from '../../tables/types/table-types'
import type { User } from '../../users/types/user-types'
import type { OrderPermissions, OrderStatus, RestaurantOrder } from '../types/order-types'
import { formatOrderDateTime, formatOrderPrice, getOrderStatusBadgeClass, orderStatusLabels } from '../utils/order-utils'

interface OrderDetailsDrawerProps {
  open: boolean
  order?: RestaurantOrder | null
  tables: RestaurantTable[]
  waiters: User[]
  permissions: OrderPermissions
  isBusy: boolean
  onClose: () => void
  onEdit: (order: RestaurantOrder) => void
  onStatusChange: (order: RestaurantOrder, status: OrderStatus) => void
}

export function OrderDetailsDrawer({ open, order, tables, waiters, permissions, isBusy, onClose, onEdit, onStatusChange }: OrderDetailsDrawerProps) {
  if (!open || !order) return null

  const table = tables.find((entry) => entry.id === order.tableId)
  const waiter = waiters.find((entry) => entry.id === order.waiterId)
  const waiterName = waiter ? `${waiter.firstName} ${waiter.lastName}` : 'Mesero no disponible'

  const actions: Array<{ status: OrderStatus; label: string; icon: typeof Send; allowed: boolean; danger?: boolean }> = [
    { status: 'sent', label: 'Enviar a cocina', icon: Send, allowed: order.status === 'draft' && permissions.canSend },
    { status: 'preparing', label: 'Marcar en preparación', icon: Utensils, allowed: order.status === 'sent' && permissions.canAdvancePreparation },
    { status: 'ready', label: 'Marcar como listo', icon: CheckCircle2, allowed: order.status === 'preparing' && permissions.canAdvancePreparation },
    { status: 'served', label: 'Marcar como servido', icon: CheckCircle2, allowed: order.status === 'ready' && permissions.canServe },
    { status: 'cancelled', label: 'Cancelar pedido', icon: XCircle, allowed: ['draft', 'sent', 'preparing'].includes(order.status) && permissions.canCancel, danger: true },
  ]

  return (
    <div className="fixed inset-0 z-50 bg-[rgba(31,31,31,0.45)]" role="presentation">
      <div role="dialog" aria-modal="true" aria-labelledby="order-detail-title" className="ml-auto flex h-full w-full max-w-2xl flex-col bg-[var(--color-white)] shadow-2xl sm:w-[94vw] md:w-[680px]">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--color-gray-light)] px-5 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-burgundy)]">Detalle de pedido</p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <h2 id="order-detail-title" className="text-xl font-semibold text-[var(--color-charcoal)]">{order.code}</h2>
              <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${getOrderStatusBadgeClass(order.status)}`}>{orderStatusLabels[order.status]}</span>
            </div>
          </div>
          <button type="button" aria-label="Cerrar detalle de pedido" onClick={onClose} className="rounded-lg p-2 text-[var(--color-gray-medium)] hover:bg-[var(--color-gray-light)]"><X size={20} /></button>
        </div>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5">
          <section className="grid gap-3 sm:grid-cols-2">
            <Info label="Mesa" value={table ? `${table.code}${table.name ? ` · ${table.name}` : ''}` : 'Mesa no disponible'} />
            <Info label="Mesero" value={waiterName} />
            <Info label="Cliente" value={order.guestName || 'Sin referencia'} />
            <Info label="Creado" value={formatOrderDateTime(order.createdAt)} />
          </section>

          <section className="rounded-2xl border border-[var(--color-gray-light)]">
            <div className="border-b border-[var(--color-gray-light)] px-4 py-3">
              <h3 className="font-semibold text-[var(--color-charcoal)]">Artículos</h3>
            </div>
            <div className="divide-y divide-[var(--color-gray-light)]">
              {order.items.map((item) => (
                <div key={item.id} className="flex gap-3 px-4 py-3">
                  <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-[rgba(122,15,46,0.08)] text-sm font-semibold text-[var(--color-burgundy)]">{item.quantity}×</div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-medium text-[var(--color-charcoal)]">{item.itemName}</p>
                      <p className="flex-shrink-0 font-semibold text-[var(--color-charcoal)]">{formatOrderPrice(item.lineTotal)}</p>
                    </div>
                    <p className="mt-1 text-xs text-[var(--color-gray-medium)]">{formatOrderPrice(item.unitPrice)} c/u{item.notes ? ` · ${item.notes}` : ''}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between border-t border-[var(--color-gray-light)] bg-[rgba(251,247,242,0.55)] px-4 py-4">
              <span className="text-sm font-semibold text-[var(--color-gray-medium)]">Total</span>
              <span className="text-lg font-semibold text-[var(--color-charcoal)]">{formatOrderPrice(order.total)}</span>
            </div>
          </section>

          {(order.notes || order.guestName) && (
            <section className="rounded-2xl border border-[var(--color-gray-light)] bg-[rgba(251,247,242,0.45)] p-4">
              <h3 className="text-sm font-semibold text-[var(--color-charcoal)]">Notas</h3>
              <p className="mt-2 text-sm leading-6 text-[var(--color-gray-medium)]">{order.notes || 'Sin notas generales.'}</p>
            </section>
          )}

          <section>
            <div className="mb-3 flex items-center gap-2">
              <Clock3 size={17} className="text-[var(--color-burgundy)]" />
              <h3 className="font-semibold text-[var(--color-charcoal)]">Actividad</h3>
            </div>
            <div className="space-y-3">
              {order.activity.map((entry) => (
                <div key={entry.id} className="rounded-xl border border-[var(--color-gray-light)] px-4 py-3">
                  <p className="text-sm font-medium text-[var(--color-charcoal)]">{entry.description}</p>
                  <p className="mt-1 text-xs text-[var(--color-gray-medium)]">{formatOrderDateTime(entry.createdAt)}</p>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="border-t border-[var(--color-gray-light)] px-5 py-4">
          <div className="flex flex-wrap justify-end gap-2">
            {order.status === 'draft' && permissions.canEditDraft && (
              <button type="button" onClick={() => onEdit(order)} disabled={isBusy} className="rounded-lg border border-[var(--color-gray-light)] px-4 py-2.5 text-sm font-semibold text-[var(--color-charcoal)] hover:bg-[var(--color-gray-light)] disabled:opacity-50">Editar borrador</button>
            )}
            {actions.filter((action) => action.allowed).map((action) => {
              const Icon = action.icon
              return (
                <button
                  key={action.status}
                  type="button"
                  onClick={() => onStatusChange(order, action.status)}
                  disabled={isBusy}
                  className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition disabled:opacity-50 ${action.danger ? 'border border-[rgba(220,38,38,0.25)] text-[var(--color-red)] hover:bg-[rgba(220,38,38,0.06)]' : 'bg-[var(--color-burgundy)] text-[var(--color-white)] hover:bg-[var(--color-burgundy-dark)]'}`}
                >
                  {isBusy ? <Loader2 size={16} className="animate-spin" /> : <Icon size={16} />}
                  {action.label}
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[var(--color-gray-light)] bg-[rgba(251,247,242,0.42)] px-4 py-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-gray-medium)]">{label}</p>
      <p className="mt-1 text-sm font-semibold text-[var(--color-charcoal)]">{value}</p>
    </div>
  )
}
