import type { User } from '../../users/types/user-types'
import type { RestaurantTable, TableArea, TablePermissions } from '../types/table-types'
import { TableCard } from './TableCard'

interface TablesBoardProps {
  areas: TableArea[]
  tables: RestaurantTable[]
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

export function TablesBoard({
  areas,
  tables,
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
}: TablesBoardProps) {
  const sortedAreas = [...areas].sort((first, second) => first.displayOrder - second.displayOrder)

  return (
    <div className="space-y-5" aria-label="Tablero de mesas">
      {sortedAreas.map((area) => {
        const areaTables = tables
          .filter((table) => table.areaId === area.id)
          .sort((first, second) => first.displayOrder - second.displayOrder)

        if (areaTables.length === 0) return null

        return (
          <section key={area.id} className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold text-[var(--color-charcoal)]">{area.name}</h2>
                  <span className="rounded-full bg-[rgba(122,15,46,0.08)] px-2.5 py-1 text-xs font-semibold text-[var(--color-burgundy)]">{area.status === 'active' ? 'Activa' : 'Inactiva'}</span>
                </div>
                <p className="mt-1 text-sm text-[var(--color-gray-medium)]">
                  {areaTables.length} mesa{areaTables.length === 1 ? '' : 's'} · {area.occupiedCount} ocupada{area.occupiedCount === 1 ? '' : 's'} · {area.reservedCount} reservada{area.reservedCount === 1 ? '' : 's'}
                </p>
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {areaTables.map((table) => (
                <TableCard
                  key={table.id}
                  table={table}
                  waiters={waiters}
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
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}
