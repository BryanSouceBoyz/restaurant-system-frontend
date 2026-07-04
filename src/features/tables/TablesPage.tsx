import { Loader2, Plus, RefreshCw, SearchX, Settings2, SquareStack } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useAuthStore } from '../../store/auth-store'
import { TableAreasDrawer } from './components/TableAreasDrawer'
import { TableDetailsDrawer } from './components/TableDetailsDrawer'
import { TableFormDrawer } from './components/TableFormDrawer'
import { AssignWaiterDialog, OccupyTableDialog, ReserveTableDialog } from './components/TableOperationDialogs'
import { TablesBoard } from './components/TablesBoard'
import { TablesFilters } from './components/TablesFilters'
import { TablesStats } from './components/TablesStats'
import {
  useActiveWaiters,
  useAllTables,
  useAssignTableWaiter,
  useCancelTableReservation,
  useCreateTable,
  useCreateTableArea,
  useDeleteTable,
  useDeleteTableArea,
  useFinishTableCleaning,
  useOccupyTable,
  useReorderTableAreas,
  useReserveTable,
  useStartTableCleaning,
  useTableActivity,
  useTableAreas,
  useTableDetails,
  useTables,
  useTableStats,
  useUpdateTable,
  useUpdateTableArea,
  useUpdateTableAreaStatus,
  useUpdateTableStatus,
} from './hooks/useTables'
import { useTablesFilters } from './hooks/useTablesFilters'
import type { AssignWaiterFormValues, OccupyTableFormValues, ReserveTableFormValues, TableAreaFormValues, TableFormValues } from './schemas/table-schema'
import type {
  CreateTableAreaPayload,
  CreateTablePayload,
  RestaurantTable,
  TableArea,
  TableAreaStatus,
  UpdateTableAreaPayload,
  UpdateTablePayload,
} from './types/table-types'
import { getTableErrorMessage } from './utils/table-error-utils'
import { getAllowedOperationalActions, getTablePermissions, getTablesActionDeniedMessage } from './utils/table-utils'

interface ToastState {
  type: 'success' | 'error'
  message: string
}

interface FormDrawerState {
  mode: 'create' | 'edit'
  table?: RestaurantTable | null
}

type OperationDialogState =
  | { type: 'occupy'; table: RestaurantTable }
  | { type: 'reserve'; table: RestaurantTable }
  | { type: 'assignWaiter'; table: RestaurantTable }

type ConfirmAction =
  | { type: 'table-delete'; table: RestaurantTable }
  | { type: 'area-delete'; area: TableArea }
  | { type: 'area-status'; area: TableArea; nextStatus: TableAreaStatus }
  | { type: 'cancel-reservation'; table: RestaurantTable }
  | { type: 'start-cleaning'; table: RestaurantTable }
  | { type: 'mark-out-of-service'; table: RestaurantTable }

export function TablesPage() {
  const session = useAuthStore((state) => state.session)
  const permissions = useMemo(() => getTablePermissions(session?.user.role), [session?.user.role])
  const filters = useTablesFilters()
  const tablesQuery = useTables(filters.params)
  const allTablesQuery = useAllTables()
  const areasQuery = useTableAreas()
  const statsQuery = useTableStats()
  const waitersQuery = useActiveWaiters()
  const createTableMutation = useCreateTable()
  const updateTableMutation = useUpdateTable()
  const updateTableStatusMutation = useUpdateTableStatus()
  const assignWaiterMutation = useAssignTableWaiter()
  const occupyTableMutation = useOccupyTable()
  const reserveTableMutation = useReserveTable()
  const cancelReservationMutation = useCancelTableReservation()
  const startCleaningMutation = useStartTableCleaning()
  const finishCleaningMutation = useFinishTableCleaning()
  const deleteTableMutation = useDeleteTable()
  const createAreaMutation = useCreateTableArea()
  const updateAreaMutation = useUpdateTableArea()
  const updateAreaStatusMutation = useUpdateTableAreaStatus()
  const reorderAreasMutation = useReorderTableAreas()
  const deleteAreaMutation = useDeleteTableArea()

  const [formDrawer, setFormDrawer] = useState<FormDrawerState | null>(null)
  const [areasOpen, setAreasOpen] = useState(false)
  const [detailTableId, setDetailTableId] = useState<string | null>(null)
  const [operationDialog, setOperationDialog] = useState<OperationDialogState | null>(null)
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null)
  const [toast, setToast] = useState<ToastState | null>(null)
  const confirmReturnFocusRef = useRef<HTMLElement | null>(null)

  const tables = tablesQuery.data?.items ?? []
  const allTables = allTablesQuery.data?.items ?? tables
  const areas = areasQuery.data ?? []
  const waiters = waitersQuery.data?.items ?? []
  const detailQuery = useTableDetails(detailTableId)
  const activityQuery = useTableActivity(detailTableId)
  const isActionBusy =
    updateTableStatusMutation.isPending ||
    assignWaiterMutation.isPending ||
    occupyTableMutation.isPending ||
    reserveTableMutation.isPending ||
    cancelReservationMutation.isPending ||
    startCleaningMutation.isPending ||
    finishCleaningMutation.isPending ||
    deleteTableMutation.isPending ||
    updateAreaStatusMutation.isPending ||
    reorderAreasMutation.isPending ||
    deleteAreaMutation.isPending
  const isTableSubmitting = createTableMutation.isPending || updateTableMutation.isPending
  const isAreaSubmitting =
    createAreaMutation.isPending ||
    updateAreaMutation.isPending ||
    updateAreaStatusMutation.isPending ||
    reorderAreasMutation.isPending ||
    deleteAreaMutation.isPending
  const hasDataError = tablesQuery.isError || areasQuery.isError || statsQuery.isError || waitersQuery.isError

  useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(() => setToast(null), 4200)
    return () => window.clearTimeout(timer)
  }, [toast])

  const showToast = (type: ToastState['type'], message: string) => {
    setToast({ type, message })
  }

  const ensurePermission = (allowed: boolean) => {
    if (allowed) return true
    showToast('error', getTablesActionDeniedMessage())
    return false
  }

  const openConfirm = (action: ConfirmAction) => {
    confirmReturnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setConfirmAction(action)
  }

  const closeConfirm = () => {
    setConfirmAction(null)
    window.setTimeout(() => confirmReturnFocusRef.current?.focus(), 0)
  }

  const openCreateDrawer = () => {
    if (!ensurePermission(permissions.canManageStructure)) return
    setFormDrawer({ mode: 'create', table: null })
  }

  const openEditDrawer = (table: RestaurantTable) => {
    if (!ensurePermission(permissions.canManageStructure)) return
    setFormDrawer({ mode: 'edit', table })
  }

  const openDetailsDrawer = (table: RestaurantTable) => {
    if (!ensurePermission(permissions.canAccess)) return
    setDetailTableId(table.id)
  }

  const openAreasDrawer = () => {
    if (!ensurePermission(permissions.canManageAreas)) return
    setAreasOpen(true)
  }

  const submitTableForm = async (values: TableFormValues) => {
    try {
      if (!ensurePermission(permissions.canManageStructure)) return

      if (formDrawer?.mode === 'create') {
        const payload: CreateTablePayload = values
        await createTableMutation.mutateAsync(payload)
        showToast('success', 'Mesa creada correctamente.')
      } else if (formDrawer?.table) {
        const payload: UpdateTablePayload = values
        await updateTableMutation.mutateAsync({ id: formDrawer.table.id, payload })
        showToast('success', 'Mesa actualizada correctamente.')
      }

      setFormDrawer(null)
    } catch (error) {
      showToast('error', getTableErrorMessage(error))
    }
  }

  const submitAreaForm = async (mode: 'create' | 'edit', values: TableAreaFormValues, area?: TableArea) => {
    try {
      if (!ensurePermission(permissions.canManageAreas)) return

      if (mode === 'create') {
        const payload: CreateTableAreaPayload = values
        await createAreaMutation.mutateAsync(payload)
        showToast('success', 'Área creada correctamente.')
      } else if (area) {
        const payload: UpdateTableAreaPayload = values
        await updateAreaMutation.mutateAsync({ id: area.id, payload })
        showToast('success', 'Área actualizada correctamente.')
      }
    } catch (error) {
      showToast('error', getTableErrorMessage(error))
      throw error
    }
  }

  const requestReserve = (table: RestaurantTable) => {
    const actions = getAllowedOperationalActions(table, permissions)
    if (!ensurePermission(actions.canReserve)) return
    setOperationDialog({ type: 'reserve', table })
  }

  const requestOccupy = (table: RestaurantTable) => {
    const actions = getAllowedOperationalActions(table, permissions)
    if (!ensurePermission(actions.canOccupy)) return
    setOperationDialog({ type: 'occupy', table })
  }

  const requestAssignWaiter = (table: RestaurantTable) => {
    const actions = getAllowedOperationalActions(table, permissions)
    if (!ensurePermission(actions.canAssignWaiter)) return
    setOperationDialog({ type: 'assignWaiter', table })
  }

  const requestCancelReservation = (table: RestaurantTable) => {
    const actions = getAllowedOperationalActions(table, permissions)
    if (!ensurePermission(actions.canCancelReservation)) return
    openConfirm({ type: 'cancel-reservation', table })
  }

  const requestStartCleaning = (table: RestaurantTable) => {
    const actions = getAllowedOperationalActions(table, permissions)
    if (!ensurePermission(actions.canStartCleaning)) return
    if (table.activeOrderReferences > 0) {
      showToast('error', 'Esta mesa tiene pedidos activos. Finaliza o transfiere los pedidos antes de liberarla.')
      return
    }
    openConfirm({ type: 'start-cleaning', table })
  }

  const requestFinishCleaning = (table: RestaurantTable) => {
    const actions = getAllowedOperationalActions(table, permissions)
    if (!ensurePermission(actions.canFinishCleaning)) return

    void finishCleaningMutation.mutateAsync(table.id)
      .then(() => showToast('success', 'Mesa disponible nuevamente.'))
      .catch((error) => showToast('error', getTableErrorMessage(error)))
  }

  const requestMarkOutOfService = (table: RestaurantTable) => {
    const actions = getAllowedOperationalActions(table, permissions)
    if (!ensurePermission(actions.canMarkOutOfService)) return
    openConfirm({ type: 'mark-out-of-service', table })
  }

  const requestReactivate = (table: RestaurantTable) => {
    const actions = getAllowedOperationalActions(table, permissions)
    if (!ensurePermission(actions.canReactivate)) return

    void updateTableStatusMutation.mutateAsync({ id: table.id, payload: { status: 'available' } })
      .then(() => showToast('success', 'Mesa reactivada correctamente.'))
      .catch((error) => showToast('error', getTableErrorMessage(error)))
  }

  const requestDelete = (table: RestaurantTable) => {
    const actions = getAllowedOperationalActions(table, permissions)
    if (!ensurePermission(actions.canDelete)) return
    openConfirm({ type: 'table-delete', table })
  }

  const requestAreaStatusChange = (area: TableArea, nextStatus: TableAreaStatus) => {
    if (!ensurePermission(permissions.canManageAreas)) return

    if (nextStatus === 'inactive') {
      openConfirm({ type: 'area-status', area, nextStatus })
      return
    }

    void updateAreaStatusMutation.mutateAsync({ id: area.id, payload: { status: nextStatus } })
      .then(() => showToast('success', 'Estado de área actualizado correctamente.'))
      .catch((error) => showToast('error', getTableErrorMessage(error)))
  }

  const requestAreaDelete = (area: TableArea) => {
    if (!ensurePermission(permissions.canManageAreas)) return
    if (area.tableCount > 0) {
      showToast('error', 'No puedes eliminar un área que contiene mesas. Mueve o elimina sus mesas primero.')
      return
    }
    openConfirm({ type: 'area-delete', area })
  }

  const reorderAreas = (orderedIds: string[]) => {
    if (!ensurePermission(permissions.canManageAreas)) return

    void reorderAreasMutation.mutateAsync({ orderedIds })
      .then(() => showToast('success', 'Orden de áreas actualizado correctamente.'))
      .catch((error) => showToast('error', getTableErrorMessage(error)))
  }

  const submitOccupy = async (values: OccupyTableFormValues) => {
    if (operationDialog?.type !== 'occupy') return

    try {
      await occupyTableMutation.mutateAsync({ id: operationDialog.table.id, payload: values })
      setOperationDialog(null)
      showToast('success', 'Mesa ocupada correctamente.')
    } catch (error) {
      showToast('error', getTableErrorMessage(error))
    }
  }

  const submitReserve = async (values: ReserveTableFormValues) => {
    if (operationDialog?.type !== 'reserve') return

    try {
      await reserveTableMutation.mutateAsync({ id: operationDialog.table.id, payload: values })
      setOperationDialog(null)
      showToast('success', 'Reserva registrada correctamente.')
    } catch (error) {
      showToast('error', getTableErrorMessage(error))
    }
  }

  const submitAssignWaiter = async (values: AssignWaiterFormValues) => {
    if (operationDialog?.type !== 'assignWaiter') return

    try {
      await assignWaiterMutation.mutateAsync({ id: operationDialog.table.id, payload: values })
      setOperationDialog(null)
      showToast('success', 'Mesero asignado correctamente.')
    } catch (error) {
      showToast('error', getTableErrorMessage(error))
    }
  }

  const confirmRequestedAction = async () => {
    if (!confirmAction) return

    try {
      if (confirmAction.type === 'table-delete') {
        await deleteTableMutation.mutateAsync(confirmAction.table.id)
        if (detailTableId === confirmAction.table.id) setDetailTableId(null)
        showToast('success', 'Mesa eliminada correctamente.')
      }

      if (confirmAction.type === 'area-delete') {
        await deleteAreaMutation.mutateAsync(confirmAction.area.id)
        showToast('success', 'Área eliminada correctamente.')
      }

      if (confirmAction.type === 'area-status') {
        await updateAreaStatusMutation.mutateAsync({
          id: confirmAction.area.id,
          payload: { status: confirmAction.nextStatus },
        })
        showToast('success', 'Estado de área actualizado correctamente.')
      }

      if (confirmAction.type === 'cancel-reservation') {
        await cancelReservationMutation.mutateAsync(confirmAction.table.id)
        showToast('success', 'Reserva cancelada correctamente.')
      }

      if (confirmAction.type === 'start-cleaning') {
        await startCleaningMutation.mutateAsync(confirmAction.table.id)
        showToast('success', 'Mesa enviada a limpieza.')
      }

      if (confirmAction.type === 'mark-out-of-service') {
        await updateTableStatusMutation.mutateAsync({
          id: confirmAction.table.id,
          payload: { status: 'outOfService' },
        })
        showToast('success', 'Mesa marcada fuera de servicio.')
      }

      closeConfirm()
    } catch (error) {
      showToast('error', getTableErrorMessage(error))
    }
  }

  return (
    <div className="space-y-6 overflow-x-hidden">
      <header className="flex flex-col gap-4 rounded-lg border border-[rgba(122,15,46,0.08)] bg-[var(--color-white)] p-5 shadow-[var(--shadow-soft)] xl:flex-row xl:items-start xl:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-burgundy)]">Operación de salón</p>
          <h1 className="mt-1 text-2xl font-semibold text-[var(--color-charcoal)] sm:text-3xl">Gestión de mesas</h1>
          <p className="mt-2 max-w-3xl text-sm text-[var(--color-gray-medium)]">Controla áreas, estados, reservas básicas, ocupación, limpieza y asignación de meseros.</p>
        </div>

        {permissions.canManageStructure && (
          <div className="flex flex-col gap-2 sm:flex-row">
            {permissions.canManageAreas && (
              <button
                type="button"
                onClick={openAreasDrawer}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--color-gray-light)] px-4 py-2.5 text-sm font-semibold text-[var(--color-burgundy)] transition hover:bg-[rgba(122,15,46,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)]"
              >
                <Settings2 size={18} aria-hidden="true" />
                Administrar áreas
              </button>
            )}
            <button
              type="button"
              onClick={openCreateDrawer}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--color-burgundy)] px-4 py-2.5 text-sm font-semibold text-[var(--color-white)] shadow-sm transition hover:bg-[var(--color-burgundy-dark)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)] focus-visible:ring-offset-2"
            >
              <Plus size={18} aria-hidden="true" />
              Nueva mesa
            </button>
          </div>
        )}
      </header>

      <TablesStats stats={statsQuery.data} />

      <TablesFilters
        areas={areas}
        waiters={waiters}
        searchInput={filters.searchInput}
        areaId={filters.areaId}
        status={filters.status}
        capacity={filters.capacity}
        assignedWaiterId={filters.assignedWaiterId}
        sortBy={filters.sortBy}
        sortDirection={filters.sortDirection}
        activeFiltersCount={filters.activeFiltersCount}
        hasActiveFilters={filters.hasActiveFilters}
        setSearchInput={filters.setSearchInput}
        setAreaId={filters.setAreaId}
        setStatus={filters.setStatus}
        setCapacity={filters.setCapacity}
        setAssignedWaiterId={filters.setAssignedWaiterId}
        setSortBy={filters.setSortBy}
        setSortDirection={filters.setSortDirection}
        clearFilters={filters.clearFilters}
      />

      {(tablesQuery.isLoading || areasQuery.isLoading || waitersQuery.isLoading) && <LoadingSkeleton />}

      {hasDataError && (
        <ErrorState
          message="No pudimos cargar las mesas simuladas."
          onRetry={() => {
            void tablesQuery.refetch()
            void areasQuery.refetch()
            void statsQuery.refetch()
            void waitersQuery.refetch()
          }}
        />
      )}

      {!tablesQuery.isLoading && !hasDataError && tables.length === 0 && <EmptyState hasFilters={filters.hasActiveFilters} />}

      {!tablesQuery.isLoading && !hasDataError && tables.length > 0 && (
        <TablesBoard
          areas={areas}
          tables={tables}
          waiters={waiters}
          permissions={permissions}
          isBusy={isActionBusy}
          onView={openDetailsDrawer}
          onEdit={openEditDrawer}
          onReserve={requestReserve}
          onOccupy={requestOccupy}
          onAssignWaiter={requestAssignWaiter}
          onCancelReservation={requestCancelReservation}
          onStartCleaning={requestStartCleaning}
          onFinishCleaning={requestFinishCleaning}
          onMarkOutOfService={requestMarkOutOfService}
          onReactivate={requestReactivate}
          onDelete={requestDelete}
        />
      )}

      <TableFormDrawer
        open={Boolean(formDrawer)}
        mode={formDrawer?.mode ?? 'create'}
        table={formDrawer?.table}
        tables={allTables}
        areas={areas}
        isSubmitting={isTableSubmitting}
        onClose={() => setFormDrawer(null)}
        onSubmit={submitTableForm}
      />

      <TableAreasDrawer
        open={areasOpen && permissions.canManageAreas}
        areas={areas}
        isSubmitting={isAreaSubmitting}
        onClose={() => setAreasOpen(false)}
        onSubmit={submitAreaForm}
        onStatusChange={requestAreaStatusChange}
        onDelete={requestAreaDelete}
        onReorder={reorderAreas}
      />

      <TableDetailsDrawer
        open={Boolean(detailTableId)}
        table={detailQuery.data}
        areas={areas}
        waiters={waiters}
        activity={activityQuery.data ?? []}
        permissions={permissions}
        isLoading={detailQuery.isLoading || activityQuery.isLoading}
        isBusy={isActionBusy}
        onClose={() => setDetailTableId(null)}
        onEdit={(table) => {
          setDetailTableId(null)
          openEditDrawer(table)
        }}
        onReserve={requestReserve}
        onOccupy={requestOccupy}
        onAssignWaiter={requestAssignWaiter}
        onCancelReservation={requestCancelReservation}
        onStartCleaning={requestStartCleaning}
        onFinishCleaning={requestFinishCleaning}
        onMarkOutOfService={requestMarkOutOfService}
        onReactivate={requestReactivate}
        onDelete={requestDelete}
      />

      <ReserveTableDialog
        table={operationDialog?.type === 'reserve' ? operationDialog.table : null}
        waiters={waiters}
        isSubmitting={reserveTableMutation.isPending}
        onClose={() => setOperationDialog(null)}
        onSubmit={submitReserve}
      />

      <OccupyTableDialog
        table={operationDialog?.type === 'occupy' ? operationDialog.table : null}
        waiters={waiters}
        isSubmitting={occupyTableMutation.isPending}
        onClose={() => setOperationDialog(null)}
        onSubmit={submitOccupy}
      />

      <AssignWaiterDialog
        table={operationDialog?.type === 'assignWaiter' ? operationDialog.table : null}
        waiters={waiters}
        isSubmitting={assignWaiterMutation.isPending}
        onClose={() => setOperationDialog(null)}
        onSubmit={submitAssignWaiter}
      />

      <ConfirmDialog
        action={confirmAction}
        isLoading={isActionBusy}
        onCancel={closeConfirm}
        onConfirm={confirmRequestedAction}
      />

      {toast && <Toast type={toast.type} message={toast.message} />}
    </div>
  )
}

function LoadingSkeleton() {
  return (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3" role="status" aria-label="Cargando mesas">
      {Array.from({ length: 6 }, (_, index) => (
        <div key={index} className="h-64 animate-pulse rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] shadow-[var(--shadow-soft)]" />
      ))}
    </div>
  )
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <section className="rounded-lg border border-[rgba(220,38,38,0.22)] bg-[var(--color-white)] p-8 text-center shadow-[var(--shadow-soft)]" role="alert">
      <RefreshCw size={32} className="mx-auto text-[var(--color-red)]" aria-hidden="true" />
      <h2 className="mt-3 text-lg font-semibold text-[var(--color-charcoal)]">Error al cargar</h2>
      <p className="mt-1 text-sm text-[var(--color-gray-medium)]">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--color-gray-light)] px-4 py-2 text-sm font-semibold text-[var(--color-burgundy)] transition hover:bg-[rgba(122,15,46,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)]"
      >
        Reintentar consulta
      </button>
    </section>
  )
}

function EmptyState({ hasFilters }: { hasFilters: boolean }) {
  return (
    <section className="rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] p-8 text-center shadow-[var(--shadow-soft)]">
      {hasFilters ? <SearchX size={34} className="mx-auto text-[var(--color-burgundy)]" aria-hidden="true" /> : <SquareStack size={34} className="mx-auto text-[var(--color-burgundy)]" aria-hidden="true" />}
      <h2 className="mt-3 text-lg font-semibold text-[var(--color-charcoal)]">{hasFilters ? 'Sin resultados' : 'Aún no hay mesas'}</h2>
      <p className="mt-1 text-sm text-[var(--color-gray-medium)]">
        {hasFilters ? 'No encontramos mesas que coincidan con la búsqueda o filtros actuales.' : 'Cuando se creen mesas aparecerán agrupadas por área.'}
      </p>
    </section>
  )
}

function ConfirmDialog({
  action,
  isLoading,
  onCancel,
  onConfirm,
}: {
  action: ConfirmAction | null
  isLoading: boolean
  onCancel: () => void
  onConfirm: () => void
}) {
  if (!action) return null

  const copy = getConfirmCopy(action)
  const destructiveClass = copy.destructive
    ? 'bg-[var(--color-red)] hover:bg-red-700 focus-visible:ring-[var(--color-red)]'
    : 'bg-[var(--color-burgundy)] hover:bg-[var(--color-burgundy-dark)] focus-visible:ring-[var(--color-burgundy)]'

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[rgba(31,31,31,0.5)] p-4" role="presentation">
      <section role="alertdialog" aria-modal="true" aria-labelledby="tables-confirm-title" aria-describedby="tables-confirm-description" className="w-full max-w-md rounded-lg bg-[var(--color-white)] p-5 shadow-2xl">
        <h2 id="tables-confirm-title" className="text-lg font-semibold text-[var(--color-charcoal)]">{copy.title}</h2>
        <div id="tables-confirm-description" className="mt-3 space-y-2 text-sm text-[var(--color-gray-medium)]">
          <p>Registro: <span className="font-semibold text-[var(--color-charcoal)]">{copy.entityName}</span></p>
          <p>{copy.description}</p>
        </div>
        <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" onClick={onCancel} className="rounded-lg border border-[var(--color-gray-light)] px-4 py-2 text-sm font-semibold text-[var(--color-charcoal)] transition hover:bg-[var(--color-gray-light)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)]">Cancelar</button>
          <button type="button" disabled={isLoading} onClick={onConfirm} className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-[var(--color-white)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70 ${destructiveClass}`}>
            {isLoading && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
            {copy.actionLabel}
          </button>
        </div>
      </section>
    </div>
  )
}

function getConfirmCopy(action: ConfirmAction) {
  if (action.type === 'table-delete') {
    return {
      title: 'Eliminar mesa',
      entityName: action.table.code,
      description: 'Esta acción eliminará la mesa del estado simulado de MSW.',
      actionLabel: 'Eliminar',
      destructive: true,
    }
  }

  if (action.type === 'area-delete') {
    return {
      title: 'Eliminar área',
      entityName: action.area.name,
      description: 'Esta acción eliminará el área vacía del estado simulado de MSW.',
      actionLabel: 'Eliminar',
      destructive: true,
    }
  }

  if (action.type === 'area-status') {
    return {
      title: 'Confirmar desactivación',
      entityName: action.area.name,
      description: 'El área quedará fuera de la operación para nuevas mesas mientras esté inactiva.',
      actionLabel: 'Confirmar',
      destructive: false,
    }
  }

  if (action.type === 'cancel-reservation') {
    return {
      title: 'Cancelar reserva',
      entityName: action.table.code,
      description: 'La mesa volverá a estar disponible para operación.',
      actionLabel: 'Cancelar reserva',
      destructive: false,
    }
  }

  if (action.type === 'start-cleaning') {
    return {
      title: 'Enviar a limpieza',
      entityName: action.table.code,
      description: 'La ocupación actual se cerrará y la mesa quedará en limpieza.',
      actionLabel: 'Enviar a limpieza',
      destructive: false,
    }
  }

  return {
    title: 'Marcar fuera de servicio',
    entityName: action.table.code,
    description: 'La mesa saldrá de la operación hasta que sea reactivada por un rol autorizado.',
    actionLabel: 'Marcar fuera de servicio',
    destructive: false,
  }
}

function Toast({ type, message }: ToastState) {
  const className = type === 'success'
    ? 'border-[rgba(21,128,61,0.25)] bg-[var(--color-white)] text-[var(--color-green)]'
    : 'border-[rgba(220,38,38,0.25)] bg-[var(--color-white)] text-[var(--color-red)]'

  return (
    <div role="status" aria-live="polite" className={`fixed bottom-4 right-4 z-[80] max-w-sm rounded-lg border px-4 py-3 text-sm font-semibold shadow-2xl ${className}`}>
      {message}
    </div>
  )
}
