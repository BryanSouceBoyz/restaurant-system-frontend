import { Brush, CalendarClock, CircleSlash, Eye, Pencil, Power, Trash2, UserRoundCheck, UsersRound } from 'lucide-react'
import type { RestaurantTable } from '../types/table-types'
import type { TablePermissions } from '../types/table-types'
import { getAllowedOperationalActions } from '../utils/table-utils'

interface TableActionsProps {
  table: RestaurantTable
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

const actionButtonClass = 'inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--color-gray-light)] text-[var(--color-burgundy)] transition hover:bg-[rgba(122,15,46,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)] disabled:cursor-not-allowed disabled:opacity-50'

export function TableActions({
  table,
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
}: TableActionsProps) {
  const actions = getAllowedOperationalActions(table, permissions)

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex items-center gap-1.5">
        <button type="button" title={`Ver ${table.code}`} aria-label={`Ver ${table.code}`} onClick={() => onView(table)} className={actionButtonClass}>
          <Eye size={16} aria-hidden="true" />
        </button>
        {actions.canEdit && (
          <button type="button" title={`Editar ${table.code}`} aria-label={`Editar ${table.code}`} onClick={() => onEdit(table)} className={actionButtonClass}>
            <Pencil size={16} aria-hidden="true" />
          </button>
        )}
      </div>
      <div className="flex items-center gap-1.5">
        {actions.canReserve && (
          <button type="button" title={`Reservar ${table.code}`} aria-label={`Reservar ${table.code}`} disabled={isBusy} onClick={() => onReserve(table)} className={actionButtonClass}>
            <CalendarClock size={16} aria-hidden="true" />
          </button>
        )}
        {actions.canCancelReservation && (
          <button type="button" title={`Cancelar reserva ${table.code}`} aria-label={`Cancelar reserva ${table.code}`} disabled={isBusy} onClick={() => onCancelReservation(table)} className={actionButtonClass}>
            <CalendarClock size={16} aria-hidden="true" />
          </button>
        )}
        {actions.canOccupy && (
          <button type="button" title={`Sentar clientes ${table.code}`} aria-label={`Sentar clientes ${table.code}`} disabled={isBusy} onClick={() => onOccupy(table)} className={actionButtonClass}>
            <UsersRound size={16} aria-hidden="true" />
          </button>
        )}
        {actions.canAssignWaiter && (
          <button type="button" title={`Asignar mesero ${table.code}`} aria-label={`Asignar mesero ${table.code}`} disabled={isBusy} onClick={() => onAssignWaiter(table)} className={actionButtonClass}>
            <UserRoundCheck size={16} aria-hidden="true" />
          </button>
        )}
        {actions.canStartCleaning && (
          <button type="button" title={`Enviar a limpieza ${table.code}`} aria-label={`Enviar a limpieza ${table.code}`} disabled={isBusy} onClick={() => onStartCleaning(table)} className={actionButtonClass}>
            <Brush size={16} aria-hidden="true" />
          </button>
        )}
        {actions.canFinishCleaning && (
          <button type="button" title={`Finalizar limpieza ${table.code}`} aria-label={`Finalizar limpieza ${table.code}`} disabled={isBusy} onClick={() => onFinishCleaning(table)} className={actionButtonClass}>
            <Brush size={16} aria-hidden="true" />
          </button>
        )}
        {actions.canMarkOutOfService && (
          <button type="button" title={`Marcar fuera de servicio ${table.code}`} aria-label={`Marcar fuera de servicio ${table.code}`} disabled={isBusy} onClick={() => onMarkOutOfService(table)} className={actionButtonClass}>
            <CircleSlash size={16} aria-hidden="true" />
          </button>
        )}
        {actions.canReactivate && (
          <button type="button" title={`Reactivar ${table.code}`} aria-label={`Reactivar ${table.code}`} disabled={isBusy} onClick={() => onReactivate(table)} className={actionButtonClass}>
            <Power size={16} aria-hidden="true" />
          </button>
        )}
      </div>
      {actions.canDelete && (
        <div className="flex items-center border-l border-[var(--color-gray-light)] pl-2">
          <button type="button" title={`Eliminar ${table.code}`} aria-label={`Eliminar ${table.code}`} disabled={isBusy} onClick={() => onDelete(table)} className={`${actionButtonClass} text-[var(--color-red)]`}>
            <Trash2 size={16} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  )
}
