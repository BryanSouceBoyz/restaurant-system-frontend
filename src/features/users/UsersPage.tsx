import { ChevronLeft, ChevronRight, Loader2, Plus, RefreshCw, SearchX, UsersRound } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { isAxiosError } from 'axios'
import { useAuthStore } from '../../store/auth-store'
import { UserDetailsDrawer } from './components/UserDetailsDrawer'
import { UserFormDrawer } from './components/UserFormDrawer'
import { UserStats } from './components/UserStats'
import { UsersFilters } from './components/UsersFilters'
import { UsersMobileList } from './components/UsersMobileList'
import { UsersTable } from './components/UsersTable'
import {
  useAllUsers,
  useCreateUser,
  useDeleteUser,
  useUpdateUser,
  useUpdateUserStatus,
  useUserDetails,
  useUsers,
} from './hooks/useUsers'
import { useUsersFilters } from './hooks/useUsersFilters'
import type { UserFormValues } from './schemas/user-schema'
import type { CreateUserPayload, UpdateUserPayload, User, UserStatus } from './types/user-types'
import {
  calculateUsersStats,
  canMutateUser,
  getUserFullName,
  roleLabels,
  statusLabels,
  type UserMutationAction,
} from './utils/user-utils'

interface ToastState {
  type: 'success' | 'error'
  message: string
}

interface FormDrawerState {
  mode: 'create' | 'edit'
  user?: User | null
}

interface ConfirmAction {
  action: Extract<UserMutationAction, 'activate' | 'deactivate' | 'block' | 'unblock' | 'delete'>
  user: User
  nextStatus?: UserStatus
}

const getErrorMessage = (error: unknown) => {
  if (isAxiosError<{ message?: string }>(error)) {
    if (error.response?.data?.message) return error.response.data.message
    if (error.response?.status) return `No se pudo completar la operación. Código HTTP ${error.response.status}.`
    return error.message || 'No se pudo completar la operación.'
  }

  if (error instanceof Error) return error.message

  return 'No se pudo completar la operación.'
}

const statusActionByNextStatus = (user: User, nextStatus: UserStatus): ConfirmAction['action'] => {
  if (nextStatus === 'blocked') return 'block'
  if (nextStatus === 'inactive') return 'deactivate'
  if (user.status === 'blocked') return 'unblock'
  return 'activate'
}

export function UsersPage() {
  const session = useAuthStore((state) => state.session)
  const filters = useUsersFilters()
  const usersQuery = useUsers(filters.params)
  const allUsersQuery = useAllUsers()
  const createUserMutation = useCreateUser()
  const updateUserMutation = useUpdateUser()
  const updateStatusMutation = useUpdateUserStatus()
  const deleteUserMutation = useDeleteUser()

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [formDrawer, setFormDrawer] = useState<FormDrawerState | null>(null)
  const [detailUserId, setDetailUserId] = useState<string | null>(null)
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null)
  const [toast, setToast] = useState<ToastState | null>(null)

  const detailQuery = useUserDetails(detailUserId)
  const canManage = session?.user.role === 'admin'
  const users = usersQuery.data?.items ?? []
  const allUsers = allUsersQuery.data?.items ?? users
  const stats = useMemo(() => calculateUsersStats(allUsers), [allUsers])
  const existingEmails = useMemo(() => allUsers.map((user) => user.email), [allUsers])
  const isActionBusy = updateStatusMutation.isPending || deleteUserMutation.isPending
  const isFormSubmitting = createUserMutation.isPending || updateUserMutation.isPending

  useEffect(() => {
    if (!toast) return undefined

    const timer = window.setTimeout(() => setToast(null), 4200)
    return () => window.clearTimeout(timer)
  }, [toast])

  const showToast = (type: ToastState['type'], message: string) => {
    setToast({ type, message })
  }

  const ensureCanMutate = (action: UserMutationAction, targetUser?: User) => {
    const result = canMutateUser({
      actorRole: session?.user.role,
      sessionUserId: session?.user.id,
      action,
      targetUser,
      users: allUsers,
    })

    if (!result.allowed) {
      showToast('error', result.reason)
      return false
    }

    return true
  }

  const openCreateDrawer = () => {
    if (!ensureCanMutate('create')) return
    setFormDrawer({ mode: 'create', user: null })
  }

  const openEditDrawer = (user: User) => {
    if (!ensureCanMutate('edit', user)) return
    setFormDrawer({ mode: 'edit', user })
  }

  const openDetailsDrawer = (user: User) => {
    setDetailUserId(user.id)
  }

  const requestStatusChange = (user: User, nextStatus: UserStatus) => {
    const action = statusActionByNextStatus(user, nextStatus)
    if (!ensureCanMutate(action, user)) return
    setConfirmAction({ action, user, nextStatus })
  }

  const requestDelete = (user: User) => {
    if (!ensureCanMutate('delete', user)) return
    setConfirmAction({ action: 'delete', user })
  }

  const submitForm = async (values: UserFormValues) => {
    try {
      if (formDrawer?.mode === 'create') {
        const payload: CreateUserPayload = {
          photoUrl: values.photoUrl,
          firstName: values.firstName,
          lastName: values.lastName,
          email: values.email,
          phone: values.phone,
          role: values.role,
          status: values.status,
          temporaryPassword: values.temporaryPassword ?? '',
        }

        await createUserMutation.mutateAsync(payload)
        showToast('success', 'Usuario creado correctamente.')
      } else if (formDrawer?.user) {
        if (!ensureCanMutate('edit', formDrawer.user)) return

        const payload: UpdateUserPayload = {
          photoUrl: values.photoUrl,
          firstName: values.firstName,
          lastName: values.lastName,
          email: values.email,
          phone: values.phone,
          role: values.role,
          status: values.status,
        }

        await updateUserMutation.mutateAsync({ id: formDrawer.user.id, payload })
        showToast('success', 'Usuario actualizado correctamente.')
      }

      setFormDrawer(null)
    } catch (error) {
      showToast('error', getErrorMessage(error))
    }
  }

  const confirmRequestedAction = async () => {
    if (!confirmAction) return

    try {
      if (!ensureCanMutate(confirmAction.action, confirmAction.user)) return

      if (confirmAction.action === 'delete') {
        await deleteUserMutation.mutateAsync(confirmAction.user.id)
        if (detailUserId === confirmAction.user.id) {
          setDetailUserId(null)
        }
        showToast('success', 'Usuario eliminado correctamente.')
      } else if (confirmAction.nextStatus) {
        await updateStatusMutation.mutateAsync({
          id: confirmAction.user.id,
          payload: { status: confirmAction.nextStatus },
        })
        showToast('success', 'Estado actualizado correctamente.')
      }

      setConfirmAction(null)
    } catch (error) {
      showToast('error', getErrorMessage(error))
    }
  }

  const toggleUserSelection = (id: string) => {
    setSelectedIds((current) => {
      const next = new Set(current)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  const toggleAllVisibleUsers = (checked: boolean) => {
    setSelectedIds((current) => {
      const next = new Set(current)
      users.forEach((user) => {
        if (checked) {
          next.add(user.id)
        } else {
          next.delete(user.id)
        }
      })
      return next
    })
  }

  const totalPages = usersQuery.data?.totalPages ?? 0
  const totalItems = usersQuery.data?.totalItems ?? 0

  return (
    <div className="space-y-6 overflow-x-hidden">
      <header className="flex flex-col gap-4 rounded-lg border border-[rgba(122,15,46,0.08)] bg-[var(--color-white)] p-5 shadow-[var(--shadow-soft)] sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-burgundy)]">Administración</p>
          <h1 className="mt-1 text-2xl font-semibold text-[var(--color-charcoal)] sm:text-3xl">Gestión de usuarios</h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--color-gray-medium)]">Administra el personal, sus roles y permisos dentro del sistema.</p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={openCreateDrawer}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--color-burgundy)] px-4 py-2.5 text-sm font-semibold text-[var(--color-white)] shadow-sm transition hover:bg-[var(--color-burgundy-dark)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)] focus-visible:ring-offset-2"
          >
            <Plus size={18} aria-hidden="true" />
            Nuevo usuario
          </button>
        )}
      </header>

      <UserStats stats={stats} />

      <UsersFilters
        searchInput={filters.searchInput}
        role={filters.role}
        status={filters.status}
        sortBy={filters.sortBy}
        sortDirection={filters.sortDirection}
        activeFiltersCount={filters.activeFiltersCount}
        hasActiveFilters={filters.hasActiveFilters}
        setSearchInput={filters.setSearchInput}
        setRole={filters.setRole}
        setStatus={filters.setStatus}
        setSortBy={filters.setSortBy}
        setSortDirection={filters.setSortDirection}
        clearFilters={filters.clearFilters}
      />

      {usersQuery.isLoading && <LoadingSkeleton />}

      {usersQuery.isError && (
        <ErrorState
          message="No pudimos cargar los usuarios simulados."
          onRetry={() => {
            void usersQuery.refetch()
          }}
        />
      )}

      {!usersQuery.isLoading && !usersQuery.isError && users.length === 0 && (
        <EmptyState hasFilters={filters.hasActiveFilters} />
      )}

      {!usersQuery.isLoading && !usersQuery.isError && users.length > 0 && (
        <>
          <UsersTable
            users={users}
            selectedIds={selectedIds}
            canManage={canManage}
            isActionBusy={isActionBusy}
            onToggleUser={toggleUserSelection}
            onToggleAll={toggleAllVisibleUsers}
            onView={openDetailsDrawer}
            onEdit={openEditDrawer}
            onStatusChange={requestStatusChange}
            onDelete={requestDelete}
          />

          <UsersMobileList
            users={users}
            canManage={canManage}
            isActionBusy={isActionBusy}
            onView={openDetailsDrawer}
            onEdit={openEditDrawer}
            onStatusChange={requestStatusChange}
            onDelete={requestDelete}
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

      <UserFormDrawer
        open={Boolean(formDrawer)}
        mode={formDrawer?.mode ?? 'create'}
        user={formDrawer?.user}
        existingEmails={existingEmails}
        isSubmitting={isFormSubmitting}
        onClose={() => setFormDrawer(null)}
        onSubmit={submitForm}
      />

      <UserDetailsDrawer
        open={Boolean(detailUserId)}
        user={detailQuery.data}
        canManage={canManage}
        isLoading={detailQuery.isLoading}
        isActionBusy={isActionBusy}
        onClose={() => setDetailUserId(null)}
        onEdit={(user) => {
          setDetailUserId(null)
          openEditDrawer(user)
        }}
        onStatusChange={requestStatusChange}
        onDelete={requestDelete}
      />

      <ConfirmDialog
        action={confirmAction}
        isLoading={isActionBusy}
        onCancel={() => setConfirmAction(null)}
        onConfirm={confirmRequestedAction}
      />

      {toast && <Toast type={toast.type} message={toast.message} />}
    </div>
  )
}

function LoadingSkeleton() {
  return (
    <div className="rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] p-4 shadow-[var(--shadow-soft)]" role="status" aria-label="Cargando usuarios">
      <div className="space-y-3">
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className="h-14 animate-pulse rounded-lg bg-[var(--color-gray-light)]" />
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
      {hasFilters ? <SearchX size={34} className="mx-auto text-[var(--color-burgundy)]" aria-hidden="true" /> : <UsersRound size={34} className="mx-auto text-[var(--color-burgundy)]" aria-hidden="true" />}
      <h2 className="mt-3 text-lg font-semibold text-[var(--color-charcoal)]">{hasFilters ? 'Sin resultados' : 'Aún no hay usuarios'}</h2>
      <p className="mt-1 text-sm text-[var(--color-gray-medium)]">
        {hasFilters ? 'No encontramos usuarios que coincidan con la búsqueda o filtros actuales.' : 'Cuando se creen usuarios aparecerán en este listado.'}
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
    <nav
      className="flex flex-col gap-3 rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] p-4 shadow-[var(--shadow-soft)] lg:flex-row lg:items-center lg:justify-between"
      aria-label="Paginación de usuarios"
    >
      <p className="text-sm text-[var(--color-gray-medium)]">
        Página <span className="font-semibold text-[var(--color-charcoal)]">{page}</span> de{' '}
        <span className="font-semibold text-[var(--color-charcoal)]">{Math.max(totalPages, 1)}</span> ·{' '}
        <span className="font-semibold text-[var(--color-charcoal)]">{totalItems}</span> resultados
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <label className="text-sm font-medium text-[var(--color-charcoal)]" htmlFor="users-page-size">
          Registros
        </label>
        <select
          id="users-page-size"
          value={pageSize}
          onChange={(event) => onPageSizeChange(Number(event.target.value))}
          className="h-10 rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] px-3 text-sm text-[var(--color-charcoal)] focus:border-[var(--color-burgundy)] focus:outline-none focus:ring-2 focus:ring-[rgba(122,15,46,0.16)]"
        >
          {[10, 20, 30].map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>

        <button
          type="button"
          aria-label="Página anterior"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--color-gray-light)] text-[var(--color-burgundy)] transition hover:bg-[rgba(122,15,46,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ChevronLeft size={18} aria-hidden="true" />
        </button>

        {pages.map((pageNumber) => (
          <button
            key={pageNumber}
            type="button"
            aria-label={`Ir a página ${pageNumber}`}
            aria-current={pageNumber === page ? 'page' : undefined}
            onClick={() => onPageChange(pageNumber)}
            className={`h-10 min-w-10 rounded-lg border px-3 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)] ${
              pageNumber === page
                ? 'border-[var(--color-burgundy)] bg-[var(--color-burgundy)] text-[var(--color-white)]'
                : 'border-[var(--color-gray-light)] text-[var(--color-burgundy)] hover:bg-[rgba(122,15,46,0.06)]'
            }`}
          >
            {pageNumber}
          </button>
        ))}

        <button
          type="button"
          aria-label="Página siguiente"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--color-gray-light)] text-[var(--color-burgundy)] transition hover:bg-[rgba(122,15,46,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      </div>
    </nav>
  )
}

function getVisiblePages(page: number, totalPages: number) {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index + 1)
  }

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

  const isDelete = action.action === 'delete'
  const title = isDelete ? 'Eliminar usuario' : `${statusLabels[action.nextStatus ?? action.user.status]} usuario`
  const actionLabel = isDelete ? 'Eliminar' : 'Confirmar'
  const destructiveClass = isDelete ? 'bg-[var(--color-red)] hover:bg-red-700 focus-visible:ring-[var(--color-red)]' : 'bg-[var(--color-burgundy)] hover:bg-[var(--color-burgundy-dark)] focus-visible:ring-[var(--color-burgundy)]'

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[rgba(31,31,31,0.5)] p-4" role="presentation">
      <section
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-description"
        className="w-full max-w-md rounded-lg bg-[var(--color-white)] p-5 shadow-2xl"
      >
        <h2 id="confirm-dialog-title" className="text-lg font-semibold text-[var(--color-charcoal)]">
          {title}
        </h2>
        <div id="confirm-dialog-description" className="mt-3 space-y-2 text-sm text-[var(--color-gray-medium)]">
          <p>
            Usuario: <span className="font-semibold text-[var(--color-charcoal)]">{getUserFullName(action.user)}</span>
          </p>
          <p>
            Rol: <span className="font-semibold text-[var(--color-charcoal)]">{roleLabels[action.user.role]}</span>
          </p>
          {isDelete ? (
            <p>Esta acción eliminará el usuario del estado simulado de MSW.</p>
          ) : (
            <p>Confirma el cambio de estado para continuar.</p>
          )}
          {action.user.activeOperations > 0 && (
            <p className="rounded-lg bg-[rgba(217,119,6,0.12)] p-3 font-medium text-[var(--color-orange)]">
              Este usuario tiene {action.user.activeOperations} operación{action.user.activeOperations === 1 ? '' : 'es'} activa
              {action.user.activeOperations === 1 ? '' : 's'} simulada{action.user.activeOperations === 1 ? '' : 's'}.
            </p>
          )}
        </div>
        <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-[var(--color-gray-light)] px-4 py-2 text-sm font-semibold text-[var(--color-charcoal)] transition hover:bg-[var(--color-gray-light)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)]"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={isLoading}
            onClick={onConfirm}
            className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-[var(--color-white)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70 ${destructiveClass}`}
          >
            {isLoading && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
            {actionLabel}
          </button>
        </div>
      </section>
    </div>
  )
}

function Toast({ type, message }: ToastState) {
  const className =
    type === 'success'
      ? 'border-[rgba(21,128,61,0.25)] bg-[var(--color-white)] text-[var(--color-green)]'
      : 'border-[rgba(220,38,38,0.25)] bg-[var(--color-white)] text-[var(--color-red)]'

  return (
    <div role="status" className={`fixed bottom-4 right-4 z-[70] max-w-sm rounded-lg border px-4 py-3 text-sm font-semibold shadow-2xl ${className}`}>
      {message}
    </div>
  )
}
