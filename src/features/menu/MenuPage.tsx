import { ChevronLeft, ChevronRight, Loader2, Plus, RefreshCw, SearchX, Settings2, UtensilsCrossed } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useAuthStore } from '../../store/auth-store'
import { MenuCategoriesDrawer } from './components/MenuCategoriesDrawer'
import { MenuFilters } from './components/MenuFilters'
import { MenuItemDetailsDrawer } from './components/MenuItemDetailsDrawer'
import { MenuItemFormDrawer } from './components/MenuItemFormDrawer'
import { MenuItemsTable } from './components/MenuItemsTable'
import { MenuMobileList } from './components/MenuMobileList'
import { MenuStats } from './components/MenuStats'
import {
  useAllMenuItems,
  useCreateMenuCategory,
  useCreateMenuItem,
  useDeleteMenuCategory,
  useDeleteMenuItem,
  useMenuCategories,
  useMenuItemDetails,
  useMenuItems,
  useMenuStats,
  useReorderMenuCategories,
  useUpdateMenuCategory,
  useUpdateMenuCategoryStatus,
  useUpdateMenuItem,
  useUpdateMenuItemAvailability,
  useUpdateMenuItemFeatured,
  useUpdateMenuItemStatus,
} from './hooks/useMenu'
import { useMenuFilters } from './hooks/useMenuFilters'
import type { MenuCategoryFormValues, MenuItemFormValues } from './schemas/menu-schema'
import type {
  CreateMenuCategoryPayload,
  CreateMenuItemPayload,
  MenuCategory,
  MenuCategoryStatus,
  MenuItem,
  MenuItemAvailability,
  MenuItemStatus,
  UpdateMenuCategoryPayload,
  UpdateMenuItemPayload,
} from './types/menu-types'
import { canManageMenu, getMenuActionDeniedMessage } from './utils/menu-utils'
import { getMenuErrorMessage } from './utils/menu-error-utils'

interface ToastState {
  type: 'success' | 'error'
  message: string
}

interface FormDrawerState {
  mode: 'create' | 'edit'
  item?: MenuItem | null
}

type ConfirmAction =
  | { type: 'item-status'; item: MenuItem; nextStatus: MenuItemStatus }
  | { type: 'item-delete'; item: MenuItem }
  | { type: 'category-status'; category: MenuCategory; nextStatus: MenuCategoryStatus }
  | { type: 'category-delete'; category: MenuCategory }

export function MenuPage() {
  const session = useAuthStore((state) => state.session)
  const filters = useMenuFilters()
  const menuItemsQuery = useMenuItems(filters.params)
  const allMenuItemsQuery = useAllMenuItems()
  const categoriesQuery = useMenuCategories()
  const statsQuery = useMenuStats()
  const createItemMutation = useCreateMenuItem()
  const updateItemMutation = useUpdateMenuItem()
  const updateItemStatusMutation = useUpdateMenuItemStatus()
  const updateItemAvailabilityMutation = useUpdateMenuItemAvailability()
  const updateItemFeaturedMutation = useUpdateMenuItemFeatured()
  const deleteItemMutation = useDeleteMenuItem()
  const createCategoryMutation = useCreateMenuCategory()
  const updateCategoryMutation = useUpdateMenuCategory()
  const updateCategoryStatusMutation = useUpdateMenuCategoryStatus()
  const reorderCategoriesMutation = useReorderMenuCategories()
  const deleteCategoryMutation = useDeleteMenuCategory()

  const [formDrawer, setFormDrawer] = useState<FormDrawerState | null>(null)
  const [detailItemId, setDetailItemId] = useState<string | null>(null)
  const [categoriesOpen, setCategoriesOpen] = useState(false)
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null)
  const [toast, setToast] = useState<ToastState | null>(null)
  const confirmReturnFocusRef = useRef<HTMLElement | null>(null)

  const canManage = canManageMenu(session?.user.role)
  const items = menuItemsQuery.data?.items ?? []
  const allItems = allMenuItemsQuery.data?.items ?? items
  const categories = categoriesQuery.data ?? []
  const detailQuery = useMenuItemDetails(detailItemId)
  const isActionBusy =
    updateItemStatusMutation.isPending ||
    updateItemAvailabilityMutation.isPending ||
    updateItemFeaturedMutation.isPending ||
    deleteItemMutation.isPending ||
    updateCategoryStatusMutation.isPending ||
    reorderCategoriesMutation.isPending ||
    deleteCategoryMutation.isPending
  const isItemSubmitting = createItemMutation.isPending || updateItemMutation.isPending
  const isCategorySubmitting =
    createCategoryMutation.isPending ||
    updateCategoryMutation.isPending ||
    updateCategoryStatusMutation.isPending ||
    reorderCategoriesMutation.isPending ||
    deleteCategoryMutation.isPending

  useEffect(() => {
    if (!toast) return undefined

    const timer = window.setTimeout(() => setToast(null), 4200)
    return () => window.clearTimeout(timer)
  }, [toast])

  const showToast = (type: ToastState['type'], message: string) => {
    setToast({ type, message })
  }

  const ensureCanManage = () => {
    if (canManage) return true
    showToast('error', getMenuActionDeniedMessage())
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
    if (!ensureCanManage()) return
    setFormDrawer({ mode: 'create', item: null })
  }

  const openEditDrawer = (item: MenuItem) => {
    if (!ensureCanManage()) return
    setFormDrawer({ mode: 'edit', item })
  }

  const openDetailsDrawer = (item: MenuItem) => {
    setDetailItemId(item.id)
  }

  const submitItemForm = async (values: MenuItemFormValues) => {
    try {
      if (formDrawer?.mode === 'create') {
        const payload: CreateMenuItemPayload = values
        await createItemMutation.mutateAsync(payload)
        showToast('success', 'Plato creado correctamente.')
      } else if (formDrawer?.item) {
        const payload: UpdateMenuItemPayload = values
        await updateItemMutation.mutateAsync({ id: formDrawer.item.id, payload })
        showToast('success', 'Plato actualizado correctamente.')
      }

      setFormDrawer(null)
    } catch (error) {
      showToast('error', getMenuErrorMessage(error))
    }
  }

  const submitCategoryForm = async (mode: 'create' | 'edit', values: MenuCategoryFormValues, category?: MenuCategory) => {
    try {
      if (mode === 'create') {
        const payload: CreateMenuCategoryPayload = values
        await createCategoryMutation.mutateAsync(payload)
        showToast('success', 'Categoría creada correctamente.')
      } else if (category) {
        const payload: UpdateMenuCategoryPayload = values
        await updateCategoryMutation.mutateAsync({ id: category.id, payload })
        showToast('success', 'Categoría actualizada correctamente.')
      }
    } catch (error) {
      showToast('error', getMenuErrorMessage(error))
      throw error
    }
  }

  const requestItemStatusChange = (item: MenuItem, nextStatus: MenuItemStatus) => {
    if (!ensureCanManage()) return
    if (nextStatus === 'inactive') {
      openConfirm({ type: 'item-status', item, nextStatus })
      return
    }

    void updateItemStatusMutation.mutateAsync({ id: item.id, payload: { status: nextStatus } })
      .then(() => showToast('success', 'Estado del plato actualizado correctamente.'))
      .catch((error) => showToast('error', getMenuErrorMessage(error)))
  }

  const requestItemAvailabilityChange = (item: MenuItem, availability: MenuItemAvailability) => {
    if (!ensureCanManage()) return

    void updateItemAvailabilityMutation.mutateAsync({ id: item.id, payload: { availability } })
      .then(() => showToast('success', 'Disponibilidad actualizada correctamente.'))
      .catch((error) => showToast('error', getMenuErrorMessage(error)))
  }

  const requestItemFeaturedChange = (item: MenuItem, featured: boolean) => {
    if (!ensureCanManage()) return

    void updateItemFeaturedMutation.mutateAsync({ id: item.id, payload: { featured } })
      .then(() => showToast('success', featured ? 'Plato destacado correctamente.' : 'Plato retirado de destacados.'))
      .catch((error) => showToast('error', getMenuErrorMessage(error)))
  }

  const requestItemDelete = (item: MenuItem) => {
    if (!ensureCanManage()) return
    if (item.activeOrderReferences > 0) {
      showToast('error', 'Este plato está asociado a pedidos activos. Finaliza los pedidos o desactiva el plato antes de eliminarlo.')
      return
    }
    openConfirm({ type: 'item-delete', item })
  }

  const requestCategoryStatusChange = (category: MenuCategory, nextStatus: MenuCategoryStatus) => {
    if (!ensureCanManage()) return
    if (nextStatus === 'inactive') {
      openConfirm({ type: 'category-status', category, nextStatus })
      return
    }

    void updateCategoryStatusMutation.mutateAsync({ id: category.id, payload: { status: nextStatus } })
      .then(() => showToast('success', 'Estado de categoría actualizado correctamente.'))
      .catch((error) => showToast('error', getMenuErrorMessage(error)))
  }

  const requestCategoryDelete = (category: MenuCategory) => {
    if (!ensureCanManage()) return
    if (category.itemCount > 0) {
      showToast('error', 'No puedes eliminar una categoría que contiene platos. Mueve o elimina sus platos primero.')
      return
    }
    openConfirm({ type: 'category-delete', category })
  }

  const reorderCategories = (orderedIds: string[]) => {
    if (!ensureCanManage()) return
    void reorderCategoriesMutation.mutateAsync({ orderedIds })
      .then(() => showToast('success', 'Orden de categorías actualizado correctamente.'))
      .catch((error) => showToast('error', getMenuErrorMessage(error)))
  }

  const confirmRequestedAction = async () => {
    if (!confirmAction) return

    try {
      if (confirmAction.type === 'item-status') {
        await updateItemStatusMutation.mutateAsync({
          id: confirmAction.item.id,
          payload: { status: confirmAction.nextStatus },
        })
        showToast('success', 'Estado del plato actualizado correctamente.')
      }

      if (confirmAction.type === 'item-delete') {
        await deleteItemMutation.mutateAsync(confirmAction.item.id)
        if (detailItemId === confirmAction.item.id) setDetailItemId(null)
        showToast('success', 'Plato eliminado correctamente.')
      }

      if (confirmAction.type === 'category-status') {
        await updateCategoryStatusMutation.mutateAsync({
          id: confirmAction.category.id,
          payload: { status: confirmAction.nextStatus },
        })
        showToast('success', 'Estado de categoría actualizado correctamente.')
      }

      if (confirmAction.type === 'category-delete') {
        await deleteCategoryMutation.mutateAsync(confirmAction.category.id)
        showToast('success', 'Categoría eliminada correctamente.')
      }

      closeConfirm()
    } catch (error) {
      showToast('error', getMenuErrorMessage(error))
    }
  }

  const totalPages = menuItemsQuery.data?.totalPages ?? 0
  const totalItems = menuItemsQuery.data?.totalItems ?? 0
  const hasDataError = menuItemsQuery.isError || categoriesQuery.isError || statsQuery.isError

  return (
    <div className="space-y-6 overflow-x-hidden">
      <header className="flex flex-col gap-4 rounded-lg border border-[rgba(122,15,46,0.08)] bg-[var(--color-white)] p-5 shadow-[var(--shadow-soft)] xl:flex-row xl:items-start xl:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-burgundy)]">Administración</p>
          <h1 className="mt-1 text-2xl font-semibold text-[var(--color-charcoal)] sm:text-3xl">Gestión del menú</h1>
          <p className="mt-2 max-w-3xl text-sm text-[var(--color-gray-medium)]">Administra categorías, platos, precios, disponibilidad e imágenes del menú operativo.</p>
        </div>

        {canManage && (
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => setCategoriesOpen(true)}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--color-gray-light)] px-4 py-2.5 text-sm font-semibold text-[var(--color-burgundy)] transition hover:bg-[rgba(122,15,46,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)]"
            >
              <Settings2 size={18} aria-hidden="true" />
              Administrar categorías
            </button>
            <button
              type="button"
              onClick={openCreateDrawer}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--color-burgundy)] px-4 py-2.5 text-sm font-semibold text-[var(--color-white)] shadow-sm transition hover:bg-[var(--color-burgundy-dark)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)] focus-visible:ring-offset-2"
            >
              <Plus size={18} aria-hidden="true" />
              Nuevo plato
            </button>
          </div>
        )}
      </header>

      <MenuStats stats={statsQuery.data} />

      <MenuFilters
        categories={categories}
        searchInput={filters.searchInput}
        categoryId={filters.categoryId}
        status={filters.status}
        availability={filters.availability}
        featured={filters.featured}
        sortBy={filters.sortBy}
        sortDirection={filters.sortDirection}
        activeFiltersCount={filters.activeFiltersCount}
        hasActiveFilters={filters.hasActiveFilters}
        setSearchInput={filters.setSearchInput}
        setCategoryId={filters.setCategoryId}
        setStatus={filters.setStatus}
        setAvailability={filters.setAvailability}
        setFeatured={filters.setFeatured}
        setSortBy={filters.setSortBy}
        setSortDirection={filters.setSortDirection}
        clearFilters={filters.clearFilters}
      />

      {(menuItemsQuery.isLoading || categoriesQuery.isLoading) && <LoadingSkeleton />}

      {hasDataError && (
        <ErrorState
          message="No pudimos cargar el menú simulado."
          onRetry={() => {
            void menuItemsQuery.refetch()
            void categoriesQuery.refetch()
            void statsQuery.refetch()
          }}
        />
      )}

      {!menuItemsQuery.isLoading && !hasDataError && items.length === 0 && <EmptyState hasFilters={filters.hasActiveFilters} />}

      {!menuItemsQuery.isLoading && !hasDataError && items.length > 0 && (
        <>
          <MenuItemsTable
            items={items}
            categories={categories}
            canManage={canManage}
            isActionBusy={isActionBusy}
            onView={openDetailsDrawer}
            onEdit={openEditDrawer}
            onStatusChange={requestItemStatusChange}
            onAvailabilityChange={requestItemAvailabilityChange}
            onFeaturedChange={requestItemFeaturedChange}
            onDelete={requestItemDelete}
          />

          <MenuMobileList
            items={items}
            categories={categories}
            canManage={canManage}
            isActionBusy={isActionBusy}
            onView={openDetailsDrawer}
            onEdit={openEditDrawer}
            onStatusChange={requestItemStatusChange}
            onAvailabilityChange={requestItemAvailabilityChange}
            onFeaturedChange={requestItemFeaturedChange}
            onDelete={requestItemDelete}
          />

          <Pagination
            page={filters.page}
            pageSize={filters.pageSize}
            totalPages={totalPages}
            totalItems={totalItems}
            onPageChange={filters.setPage}
            onPageSizeChange={filters.setPageSize}
          />
        </>
      )}

      <MenuItemFormDrawer
        open={Boolean(formDrawer)}
        mode={formDrawer?.mode ?? 'create'}
        item={formDrawer?.item}
        categories={categories}
        items={allItems}
        isSubmitting={isItemSubmitting}
        onClose={() => setFormDrawer(null)}
        onSubmit={submitItemForm}
      />

      <MenuItemDetailsDrawer
        open={Boolean(detailItemId)}
        item={detailQuery.data}
        categories={categories}
        canManage={canManage}
        isLoading={detailQuery.isLoading}
        isActionBusy={isActionBusy}
        onClose={() => setDetailItemId(null)}
        onEdit={(item) => {
          setDetailItemId(null)
          openEditDrawer(item)
        }}
        onStatusChange={requestItemStatusChange}
        onAvailabilityChange={requestItemAvailabilityChange}
        onFeaturedChange={requestItemFeaturedChange}
        onDelete={requestItemDelete}
      />

      <MenuCategoriesDrawer
        open={categoriesOpen && canManage}
        categories={categories}
        isSubmitting={isCategorySubmitting}
        onClose={() => setCategoriesOpen(false)}
        onSubmit={submitCategoryForm}
        onStatusChange={requestCategoryStatusChange}
        onDelete={requestCategoryDelete}
        onReorder={reorderCategories}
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
    <div className="rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] p-4 shadow-[var(--shadow-soft)]" role="status" aria-label="Cargando menú">
      <div className="space-y-3">
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className="h-16 animate-pulse rounded-lg bg-[var(--color-gray-light)]" />
        ))}
      </div>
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
      {hasFilters ? <SearchX size={34} className="mx-auto text-[var(--color-burgundy)]" aria-hidden="true" /> : <UtensilsCrossed size={34} className="mx-auto text-[var(--color-burgundy)]" aria-hidden="true" />}
      <h2 className="mt-3 text-lg font-semibold text-[var(--color-charcoal)]">{hasFilters ? 'Sin resultados' : 'Aún no hay platos'}</h2>
      <p className="mt-1 text-sm text-[var(--color-gray-medium)]">
        {hasFilters ? 'No encontramos platos que coincidan con la búsqueda o filtros actuales.' : 'Cuando se creen platos aparecerán en este listado.'}
      </p>
    </section>
  )
}

function Pagination({
  page,
  pageSize,
  totalPages,
  totalItems,
  onPageChange,
  onPageSizeChange,
}: {
  page: number
  pageSize: number
  totalPages: number
  totalItems: number
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
}) {
  const pages = getVisiblePages(page, totalPages)

  return (
    <nav className="flex flex-col gap-3 rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] p-4 shadow-[var(--shadow-soft)] lg:flex-row lg:items-center lg:justify-between" aria-label="Paginación de platos">
      <p className="text-sm text-[var(--color-gray-medium)]">
        Página <span className="font-semibold text-[var(--color-charcoal)]">{page}</span> de{' '}
        <span className="font-semibold text-[var(--color-charcoal)]">{Math.max(totalPages, 1)}</span> -{' '}
        <span className="font-semibold text-[var(--color-charcoal)]">{totalItems}</span> resultados
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <label className="text-sm font-medium text-[var(--color-charcoal)]" htmlFor="menu-page-size">Registros</label>
        <select id="menu-page-size" value={pageSize} onChange={(event) => onPageSizeChange(Number(event.target.value))} className="h-10 rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] px-3 text-sm text-[var(--color-charcoal)] focus:border-[var(--color-burgundy)] focus:outline-none focus:ring-2 focus:ring-[rgba(122,15,46,0.16)]">
          {[10, 20, 30].map((size) => <option key={size} value={size}>{size}</option>)}
        </select>
        <button type="button" aria-label="Página anterior" disabled={page <= 1} onClick={() => onPageChange(page - 1)} className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--color-gray-light)] text-[var(--color-burgundy)] transition hover:bg-[rgba(122,15,46,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)] disabled:cursor-not-allowed disabled:opacity-50">
          <ChevronLeft size={18} aria-hidden="true" />
        </button>
        {pages.map((pageNumber) => (
          <button key={pageNumber} type="button" aria-label={`Ir a página ${pageNumber}`} aria-current={pageNumber === page ? 'page' : undefined} onClick={() => onPageChange(pageNumber)} className={`h-10 min-w-10 rounded-lg border px-3 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)] ${pageNumber === page ? 'border-[var(--color-burgundy)] bg-[var(--color-burgundy)] text-[var(--color-white)]' : 'border-[var(--color-gray-light)] text-[var(--color-burgundy)] hover:bg-[rgba(122,15,46,0.06)]'}`}>
            {pageNumber}
          </button>
        ))}
        <button type="button" aria-label="Página siguiente" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)} className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--color-gray-light)] text-[var(--color-burgundy)] transition hover:bg-[rgba(122,15,46,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)] disabled:cursor-not-allowed disabled:opacity-50">
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      </div>
    </nav>
  )
}

function getVisiblePages(page: number, totalPages: number) {
  if (totalPages <= 5) return Array.from({ length: totalPages }, (_, index) => index + 1)
  const start = Math.max(1, Math.min(page - 2, totalPages - 4))
  return Array.from({ length: 5 }, (_, index) => start + index)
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

  const isDelete = action.type === 'item-delete' || action.type === 'category-delete'
  const entityName = action.type === 'item-status' || action.type === 'item-delete'
    ? action.item.name
    : action.category.name
  const title = isDelete ? 'Eliminar registro' : 'Confirmar desactivación'
  const description = isDelete ? 'Esta acción eliminará el registro del estado simulado de MSW.' : 'Confirma la desactivación para continuar.'
  const actionLabel = isDelete ? 'Eliminar' : 'Confirmar'
  const destructiveClass = isDelete ? 'bg-[var(--color-red)] hover:bg-red-700 focus-visible:ring-[var(--color-red)]' : 'bg-[var(--color-burgundy)] hover:bg-[var(--color-burgundy-dark)] focus-visible:ring-[var(--color-burgundy)]'

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[rgba(31,31,31,0.5)] p-4" role="presentation">
      <section role="alertdialog" aria-modal="true" aria-labelledby="menu-confirm-title" aria-describedby="menu-confirm-description" className="w-full max-w-md rounded-lg bg-[var(--color-white)] p-5 shadow-2xl">
        <h2 id="menu-confirm-title" className="text-lg font-semibold text-[var(--color-charcoal)]">{title}</h2>
        <div id="menu-confirm-description" className="mt-3 space-y-2 text-sm text-[var(--color-gray-medium)]">
          <p>Registro: <span className="font-semibold text-[var(--color-charcoal)]">{entityName}</span></p>
          <p>{description}</p>
        </div>
        <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" onClick={onCancel} className="rounded-lg border border-[var(--color-gray-light)] px-4 py-2 text-sm font-semibold text-[var(--color-charcoal)] transition hover:bg-[var(--color-gray-light)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)]">Cancelar</button>
          <button type="button" disabled={isLoading} onClick={onConfirm} className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-[var(--color-white)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70 ${destructiveClass}`}>
            {isLoading && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
            {actionLabel}
          </button>
        </div>
      </section>
    </div>
  )
}

function Toast({ type, message }: ToastState) {
  const className = type === 'success'
    ? 'border-[rgba(21,128,61,0.25)] bg-[var(--color-white)] text-[var(--color-green)]'
    : 'border-[rgba(220,38,38,0.25)] bg-[var(--color-white)] text-[var(--color-red)]'

  return (
    <div role="status" className={`fixed bottom-4 right-4 z-[70] max-w-sm rounded-lg border px-4 py-3 text-sm font-semibold shadow-2xl ${className}`}>
      {message}
    </div>
  )
}
