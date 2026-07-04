import { Clock3, Loader2, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { KeyboardEvent } from 'react'
import type { User } from '../../users/types/user-types'
import type { RestaurantTable, TableActivity, TableArea, TablePermissions } from '../types/table-types'
import { getAreaName, getTableStatusBadgeClass, getWaiterName, tableShapeLabels, tableStatusLabels } from '../utils/table-utils'
import { TableActions } from './TableActions'

interface TableDetailsDrawerProps {
  open: boolean
  table?: RestaurantTable
  areas: TableArea[]
  waiters: User[]
  activity: TableActivity[]
  permissions: TablePermissions
  isLoading: boolean
  isBusy: boolean
  onClose: () => void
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

const formatDate = (value?: string) => value ? new Intl.DateTimeFormat('es-DO', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : 'Sin registro'

export function TableDetailsDrawer({
  open,
  table,
  areas,
  waiters,
  activity,
  permissions,
  isLoading,
  isBusy,
  onClose,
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
}: TableDetailsDrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open) return undefined
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      onCloseRef.current()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open])

  if (!open) return null

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') onClose()
  }

  return (
    <div className="fixed inset-0 z-50 bg-[rgba(31,31,31,0.45)]" role="presentation">
      <aside ref={drawerRef} role="dialog" aria-modal="true" aria-labelledby="table-details-title" onKeyDown={handleKeyDown} className="ml-auto flex h-full w-full max-w-xl flex-col bg-[var(--color-white)] shadow-2xl sm:w-[92vw] md:w-[600px]">
        <div className="flex flex-shrink-0 items-start justify-between gap-4 border-b border-[var(--color-gray-light)] px-5 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-burgundy)]">Detalle de mesa</p>
            <h2 id="table-details-title" className="text-xl font-semibold text-[var(--color-charcoal)]">{table?.code ?? 'Cargando mesa'}</h2>
          </div>
          <button type="button" aria-label="Cerrar detalle de mesa" onClick={onClose} className="rounded-lg p-2 text-[var(--color-gray-medium)] transition hover:bg-[var(--color-gray-light)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)]">
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
          {isLoading || !table ? (
            <div className="flex min-h-80 items-center justify-center gap-2 text-sm text-[var(--color-gray-medium)]">
              <Loader2 size={18} className="animate-spin" aria-hidden="true" />
              Cargando información
            </div>
          ) : (
            <div className="space-y-6">
              <section className="rounded-lg border border-[var(--color-gray-light)] bg-[rgba(251,247,242,0.72)] p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold text-[var(--color-charcoal)]">{table.code}</h3>
                    <p className="mt-1 text-sm text-[var(--color-gray-medium)]">{table.name || getAreaName(areas, table.areaId)}</p>
                  </div>
                  <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${getTableStatusBadgeClass(table.status)}`}>{tableStatusLabels[table.status]}</span>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <Info label="Área" value={getAreaName(areas, table.areaId)} />
                  <Info label="Capacidad" value={`${table.capacity} personas`} />
                  <Info label="Forma" value={tableShapeLabels[table.shape]} />
                  <Info label="Mesero" value={getWaiterName(waiters, table.assignedWaiterId)} />
                  <Info label="Grupo actual" value={table.currentPartySize ? `${table.currentPartySize} personas` : 'Sin grupo sentado'} />
                  <Info label="Pedidos activos" value={String(table.activeOrderReferences)} />
                  <Info label="Ocupada desde" value={formatDate(table.occupiedAt)} />
                  <Info label="Limpieza iniciada" value={formatDate(table.cleaningStartedAt)} />
                </div>
                {table.notes && <p className="mt-4 text-sm leading-6 text-[var(--color-charcoal)]">{table.notes}</p>}
              </section>

              {table.reservation && (
                <section className="rounded-lg border border-[var(--color-gray-light)] p-4">
                  <h3 className="text-sm font-semibold text-[var(--color-charcoal)]">Reserva operativa</h3>
                  <div className="mt-3 grid gap-2 text-sm text-[var(--color-gray-medium)]">
                    <p>Cliente: <span className="font-medium text-[var(--color-charcoal)]">{table.reservation.guestName}</span></p>
                    <p>Teléfono: <span className="font-medium text-[var(--color-charcoal)]">{table.reservation.guestPhone}</span></p>
                    <p>Personas: <span className="font-medium text-[var(--color-charcoal)]">{table.reservation.partySize}</span></p>
                    <p>Fecha: <span className="font-medium text-[var(--color-charcoal)]">{formatDate(table.reservation.scheduledAt)}</span></p>
                  </div>
                </section>
              )}

              <section>
                <h3 className="mb-3 text-sm font-semibold text-[var(--color-charcoal)]">Acciones disponibles</h3>
                <div className="rounded-lg border border-[var(--color-gray-light)] p-2">
                  <TableActions
                    table={table}
                    permissions={permissions}
                    isBusy={isBusy}
                    onView={() => undefined}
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
              </section>

              <section>
                <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-[var(--color-charcoal)]">
                  <Clock3 size={16} className="text-[var(--color-burgundy)]" aria-hidden="true" />
                  Actividad reciente
                </h3>
                <div className="space-y-2">
                  {activity.length > 0 ? activity.map((entry) => (
                    <div key={entry.id} className="rounded-lg border border-[var(--color-gray-light)] p-3">
                      <p className="text-sm font-medium text-[var(--color-charcoal)]">{entry.description}</p>
                      <p className="mt-1 text-xs text-[var(--color-gray-medium)]">{formatDate(entry.createdAt)}</p>
                    </div>
                  )) : <p className="text-sm text-[var(--color-gray-medium)]">Sin actividad registrada.</p>}
                </div>
              </section>
            </div>
          )}
        </div>
      </aside>
    </div>
  )
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-gray-medium)]">{label}</p>
      <p className="mt-1 text-sm font-medium text-[var(--color-charcoal)]">{value}</p>
    </div>
  )
}
