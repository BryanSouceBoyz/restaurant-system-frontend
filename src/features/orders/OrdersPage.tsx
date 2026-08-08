import { ClipboardPlus, Loader2, RefreshCw, SearchX } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useAllMenuItems } from '../menu/hooks/useMenu'
import { useActiveWaiters, useAllTables } from '../tables/hooks/useTables'
import { useAuthStore } from '../../store/auth-store'
import { OrderDetailsDrawer } from './components/OrderDetailsDrawer'
import { OrderFormDrawer } from './components/OrderFormDrawer'
import { OrdersFilters } from './components/OrdersFilters'
import { OrdersStats } from './components/OrdersStats'
import { OrdersTable } from './components/OrdersTable'
import {
  useCreateOrder,
  useOrderDetails,
  useOrders,
  useOrderStats,
  useUpdateOrder,
  useUpdateOrderStatus,
} from './hooks/useOrders'
import { useOrderFilters } from './hooks/useOrderFilters'
import type { OrderFormValues } from './schemas/order-schema'
import type { CreateOrderPayload, OrderStatus, RestaurantOrder, UpdateOrderPayload } from './types/order-types'
import { getOrderErrorMessage } from './utils/order-error-utils'
import { getOrderActionDeniedMessage, getOrderPermissions } from './utils/order-utils'

interface ToastState {
  type: 'success' | 'error'
  message: string
}

interface FormDrawerState {
  mode: 'create' | 'edit'
  order?: RestaurantOrder | null
}

export function OrdersPage() {
  const session = useAuthStore((state) => state.session)
  const permissions = getOrderPermissions(session?.user.role)
  const waiterScopeId = session?.user.role === 'waiter' ? session.user.id : undefined
  const filters = useOrderFilters(waiterScopeId)
  const ordersQuery = useOrders(filters.params)
  const statsQuery = useOrderStats()
  const tablesQuery = useAllTables()
  const waitersQuery = useActiveWaiters()
  const menuQuery = useAllMenuItems()
  const createMutation = useCreateOrder()
  const updateMutation = useUpdateOrder()
  const statusMutation = useUpdateOrderStatus()
  const [formDrawer, setFormDrawer] = useState<FormDrawerState | null>(null)
  const [detailOrderId, setDetailOrderId] = useState<string | null>(null)
  const [toast, setToast] = useState<ToastState | null>(null)
  const detailQuery = useOrderDetails(detailOrderId)

  const orders = ordersQuery.data?.items ?? []
  const tables = tablesQuery.data?.items ?? []
  const waiters = waitersQuery.data?.items ?? []
  const menuItems = menuQuery.data?.items ?? []
  const isSubmitting = createMutation.isPending || updateMutation.isPending
  const hasDataError = ordersQuery.isError || statsQuery.isError || tablesQuery.isError || waitersQuery.isError || menuQuery.isError

  useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(() => setToast(null), 4200)
    return () => window.clearTimeout(timer)
  }, [toast])

  const showToast = (type: ToastState['type'], message: string) => setToast({ type, message })

  const ensurePermission = (allowed: boolean) => {
    if (allowed) return true
    showToast('error', getOrderActionDeniedMessage())
    return false
  }

  const openCreate = () => {
    if (!ensurePermission(permissions.canCreate)) return
    setFormDrawer({ mode: 'create', order: null })
  }

  const openEdit = (order: RestaurantOrder) => {
    if (!ensurePermission(permissions.canEditDraft) || order.status !== 'draft') return
    setDetailOrderId(null)
    setFormDrawer({ mode: 'edit', order })
  }

  const submitOrder = async (values: OrderFormValues) => {
    try {
      if (formDrawer?.mode === 'create') {
        const payload: CreateOrderPayload = values
        const created = await createMutation.mutateAsync(payload)
        setFormDrawer(null)
        setDetailOrderId(created.id)
        showToast('success', `${created.code} creado correctamente en borrador.`)
        return
      }

      if (formDrawer?.mode === 'edit' && formDrawer.order) {
        const payload: UpdateOrderPayload = values
        const updated = await updateMutation.mutateAsync({ id: formDrawer.order.id, payload })
        setFormDrawer(null)
        setDetailOrderId(updated.id)
        showToast('success', `${updated.code} actualizado correctamente.`)
      }
    } catch (error) {
      showToast('error', getOrderErrorMessage(error))
    }
  }

  const changeStatus = async (order: RestaurantOrder, status: OrderStatus) => {
    const isCancellation = status === 'cancelled'
    if (isCancellation && !window.confirm(`¿Seguro que deseas cancelar ${order.code}? Esta acción cerrará el pedido.`)) return

    const allowed = status === 'sent'
      ? permissions.canSend
      : status === 'preparing' || status === 'ready'
        ? permissions.canAdvancePreparation
        : status === 'served'
          ? permissions.canServe
          : permissions.canCancel

    if (!ensurePermission(allowed)) return

    try {
      const updated = await statusMutation.mutateAsync({
        id: order.id,
        payload: { status, actorUserId: session?.user.id },
      })
      showToast('success', `${updated.code}: estado actualizado correctamente.`)
    } catch (error) {
      showToast('error', getOrderErrorMessage(error))
    }
  }

  const refreshAll = () => {
    void Promise.all([
      ordersQuery.refetch(),
      statsQuery.refetch(),
      tablesQuery.refetch(),
      waitersQuery.refetch(),
      menuQuery.refetch(),
    ])
  }

  const isInitialLoading = ordersQuery.isLoading || tablesQuery.isLoading || waitersQuery.isLoading || menuQuery.isLoading

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-burgundy)]">Operación de salón</p>
          <h1 className="mt-1 text-2xl font-semibold text-[var(--color-charcoal)] sm:text-3xl">Gestión de pedidos</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--color-gray-medium)]">
            Crea comandas por mesa, agrega platos, controla su avance y conserva trazabilidad desde el borrador hasta el servicio.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={refreshAll} className="flex h-10 items-center gap-2 rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] px-3 text-sm font-semibold text-[var(--color-charcoal)] transition hover:bg-[var(--color-gray-light)]">
            <RefreshCw size={16} className={ordersQuery.isFetching ? 'animate-spin' : ''} />
            Actualizar
          </button>
          {permissions.canCreate && (
            <button type="button" onClick={openCreate} className="flex h-10 items-center gap-2 rounded-lg bg-[var(--color-burgundy)] px-4 text-sm font-semibold text-[var(--color-white)] transition hover:bg-[var(--color-burgundy-dark)]">
              <ClipboardPlus size={17} />
              Nuevo pedido
            </button>
          )}
        </div>
      </header>

      <OrdersStats stats={statsQuery.data} isLoading={statsQuery.isLoading} />

      <OrdersFilters
        search={filters.search}
        status={filters.status}
        tableId={filters.tableId}
        sortBy={filters.sortBy}
        sortDirection={filters.sortDirection}
        tables={tables}
        onSearchChange={filters.setSearch}
        onStatusChange={filters.setStatus}
        onTableChange={filters.setTableId}
        onSortByChange={filters.setSortBy}
        onSortDirectionChange={filters.setSortDirection}
        onReset={filters.reset}
      />

      {hasDataError ? (
        <section className="rounded-2xl border border-[rgba(220,38,38,0.2)] bg-[var(--color-white)] p-8 text-center shadow-[var(--shadow-soft)]">
          <p className="font-semibold text-[var(--color-red)]">No se pudo cargar la información de pedidos.</p>
          <p className="mt-2 text-sm text-[var(--color-gray-medium)]">Actualiza la vista para volver a intentar la consulta mock.</p>
          <button type="button" onClick={refreshAll} className="mt-4 rounded-lg bg-[var(--color-burgundy)] px-4 py-2 text-sm font-semibold text-[var(--color-white)]">Reintentar</button>
        </section>
      ) : isInitialLoading ? (
        <section className="flex min-h-64 items-center justify-center rounded-2xl border border-[var(--color-gray-light)] bg-[var(--color-white)] shadow-[var(--shadow-soft)]">
          <div className="flex items-center gap-3 text-sm font-medium text-[var(--color-gray-medium)]"><Loader2 size={20} className="animate-spin" /> Cargando pedidos...</div>
        </section>
      ) : orders.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-[var(--color-gray-light)] bg-[var(--color-white)] px-6 py-14 text-center shadow-[var(--shadow-soft)]">
          <SearchX size={30} className="mx-auto text-[var(--color-burgundy)]" />
          <h2 className="mt-3 font-semibold text-[var(--color-charcoal)]">No encontramos pedidos</h2>
          <p className="mt-1 text-sm text-[var(--color-gray-medium)]">Prueba con otros filtros o crea un nuevo pedido para una mesa ocupada.</p>
        </section>
      ) : (
        <OrdersTable
          orders={orders}
          tables={tables}
          waiters={waiters}
          canEditDraft={permissions.canEditDraft}
          onView={(order) => setDetailOrderId(order.id)}
          onEdit={openEdit}
        />
      )}

      <OrderFormDrawer
        key={formDrawer ? `${formDrawer.mode}-${formDrawer.order?.id ?? 'new'}` : 'closed'}
        open={Boolean(formDrawer)}
        mode={formDrawer?.mode ?? 'create'}
        order={formDrawer?.order}
        tables={tables}
        waiters={waiters}
        menuItems={menuItems}
        lockedWaiterId={waiterScopeId}
        isSubmitting={isSubmitting}
        onClose={() => setFormDrawer(null)}
        onSubmit={submitOrder}
      />

      <OrderDetailsDrawer
        open={Boolean(detailOrderId)}
        order={detailQuery.data}
        tables={tables}
        waiters={waiters}
        permissions={permissions}
        isBusy={statusMutation.isPending}
        onClose={() => setDetailOrderId(null)}
        onEdit={openEdit}
        onStatusChange={changeStatus}
      />

      {toast && (
        <div role="status" className={`fixed bottom-5 right-5 z-[70] max-w-sm rounded-xl border px-4 py-3 text-sm font-semibold shadow-xl ${toast.type === 'success' ? 'border-[rgba(21,128,61,0.2)] bg-[var(--color-white)] text-[var(--color-green)]' : 'border-[rgba(220,38,38,0.2)] bg-[var(--color-white)] text-[var(--color-red)]'}`}>
          {toast.message}
        </div>
      )}
    </div>
  )
}
