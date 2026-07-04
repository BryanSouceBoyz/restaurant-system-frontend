import { Armchair, Clock3, UsersRound } from 'lucide-react'
import type { User } from '../../users/types/user-types'
import type { RestaurantTable, TablePermissions } from '../types/table-types'
import { getTableStatusBadgeClass, getWaiterName, tableShapeLabels, tableStatusLabels } from '../utils/table-utils'
import { TableActions } from './TableActions'

interface TableCardProps {
  table: RestaurantTable
  waiters: User[]
  permissions: TablePermissions
  isBusy: boolean
  onView: (table: RestaurantTable) => void
  onEdit: (table: RestaurantTable) => void
  onReserve: (table: RestaurantTable) => void
  onOccupy: (table: RestaurantTable) => void
  onAssignWaiter: (table: RestaurantTable) => void
  onCancelReservation: (table: RestaurantTable) => void
  onStartCleaning: (table: RestaurantTable) => void
  onFinishCleaning: (table: RestaurantTable) => void
  onMarkOutOfService: (table: RestaurantTable) => void
  onReactivate: (table: RestaurantTable) => void
  onDelete: (table: RestaurantTable) => void
}

const formatElapsed = (date?: string) => {
  if (!date) return ''
  const minutes = Math.max(1, Math.floor((Date.now() - new Date(date).getTime()) / 60000))
  if (minutes < 60) return `${minutes} min`
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`
}

export function TableCard({
  table,
  waiters,
  permissions,
  isBusy,
  onView,
  onEdit,
  onReserve,
  onOccupy,
  onAssignWaiter,
  onCancelReservation,
  onStartCleaning,
  onFinishCleaning,
  onMarkOutOfService,
  onReactivate,
  onDelete,
}: TableCardProps) {
  return (
    <article tabIndex={0} className="flex min-h-[17rem] flex-col rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] p-4 shadow-[var(--shadow-soft)] outline-none transition hover:-translate-y-0.5 hover:shadow-lg focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)]" aria-label={`Mesa ${table.code}, ${tableStatusLabels[table.status]}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-[rgba(122,15,46,0.08)] text-[var(--color-burgundy)]">
              <Armchair size={20} aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-lg font-semibold text-[var(--color-charcoal)]">{table.code}</h3>
              {table.name && <p className="text-xs font-medium text-[var(--color-gray-medium)]">{table.name}</p>}
            </div>
          </div>
        </div>
        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${getTableStatusBadgeClass(table.status)}`}>
          {tableStatusLabels[table.status]}
        </span>
      </div>

      <div className="mt-4 grid gap-2 text-sm text-[var(--color-gray-medium)]">
        <p className="flex items-center gap-2">
          <UsersRound size={15} aria-hidden="true" />
          Capacidad: <span className="font-semibold text-[var(--color-charcoal)]">{table.capacity}</span> · {tableShapeLabels[table.shape]}
        </p>
        <p>Mesero: <span className="font-medium text-[var(--color-charcoal)]">{getWaiterName(waiters, table.assignedWaiterId)}</span></p>
        {table.currentPartySize && <p>Grupo actual: <span className="font-medium text-[var(--color-charcoal)]">{table.currentPartySize} personas</span></p>}
        {table.reservation && <p>Reserva: <span className="font-medium text-[var(--color-charcoal)]">{table.reservation.guestName} · {table.reservation.partySize} personas</span></p>}
        {table.occupiedAt && (
          <p className="flex items-center gap-2">
            <Clock3 size={15} aria-hidden="true" />
            Ocupada hace {formatElapsed(table.occupiedAt)}
          </p>
        )}
        {table.activeOrderReferences > 0 && <p className="font-semibold text-[var(--color-red)]">{table.activeOrderReferences} pedidos activos</p>}
        {table.notes && <p className="line-clamp-2 text-xs">{table.notes}</p>}
      </div>

      <div className="mt-auto border-t border-[var(--color-gray-light)] pt-3">
        <TableActions
          table={table}
          permissions={permissions}
          isBusy={isBusy}
          onView={onView}
          onEdit={onEdit}
          onReserve={onReserve}
          onOccupy={onOccupy}
          onAssignWaiter={onAssignWaiter}
          onCancelReservation={onCancelReservation}
          onStartCleaning={onStartCleaning}
          onFinishCleaning={onFinishCleaning}
          onMarkOutOfService={onMarkOutOfService}
          onReactivate={onReactivate}
          onDelete={onDelete}
        />
      </div>
    </article>
  )
}
