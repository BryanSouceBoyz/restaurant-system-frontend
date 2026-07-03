import { Loader2, Mail, Phone, X } from 'lucide-react'
import { useRef } from 'react'
import type { KeyboardEvent } from 'react'
import type { User, UserStatus } from '../types/user-types'
import {
  formatUserDateTime,
  getRoleBadgeClass,
  getStatusBadgeClass,
  getUserFullName,
  roleLabels,
  statusLabels,
} from '../utils/user-utils'
import { UserActivityList } from './UserActivityList'
import { UserAvatar } from './UserAvatar'
import { UserStatusActions } from './UserStatusActions'

interface UserDetailsDrawerProps {
  open: boolean
  user?: User
  canManage: boolean
  isLoading: boolean
  isActionBusy: boolean
  onClose: () => void
  onEdit: (user: User) => void
  onStatusChange: (user: User, status: UserStatus) => void
  onDelete: (user: User) => void
}

export function UserDetailsDrawer({ open, user, canManage, isLoading, isActionBusy, onClose, onEdit, onStatusChange, onDelete }: UserDetailsDrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null)

  if (!open) return null

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      onClose()
      return
    }

    if (event.key !== 'Tab') return

    const focusable = drawerRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    )
    if (!focusable || focusable.length === 0) return

    const first = focusable[0]
    const last = focusable[focusable.length - 1]

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-[rgba(31,31,31,0.45)]" role="presentation">
      <aside
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="user-details-title"
        onKeyDown={handleKeyDown}
        className="ml-auto flex h-full w-full max-w-xl flex-col bg-[var(--color-white)] shadow-2xl sm:w-[92vw] md:w-[560px]"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--color-gray-light)] px-5 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-burgundy)]">Detalle de usuario</p>
            <h2 id="user-details-title" className="text-xl font-semibold text-[var(--color-charcoal)]">
              {user ? getUserFullName(user) : 'Cargando usuario'}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Cerrar detalle de usuario"
            onClick={onClose}
            className="rounded-lg p-2 text-[var(--color-gray-medium)] transition hover:bg-[var(--color-gray-light)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)]"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
          {isLoading || !user ? (
            <div className="flex min-h-80 items-center justify-center gap-2 text-sm text-[var(--color-gray-medium)]">
              <Loader2 size={18} className="animate-spin" aria-hidden="true" />
              Cargando información
            </div>
          ) : (
            <div className="space-y-6">
              <section className="rounded-lg border border-[var(--color-gray-light)] bg-[rgba(251,247,242,0.7)] p-4">
                <div className="flex items-start gap-4">
                  <UserAvatar user={user} className="h-16 w-16" textClassName="text-lg" />
                  <div className="min-w-0">
                    <h3 className="text-lg font-semibold text-[var(--color-charcoal)]">{getUserFullName(user)}</h3>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${getRoleBadgeClass(user.role)}`}>{roleLabels[user.role]}</span>
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${getStatusBadgeClass(user.status)}`}>{statusLabels[user.status]}</span>
                    </div>
                  </div>
                </div>
                <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                  <p className="flex items-center gap-2 text-[var(--color-charcoal)]">
                    <Mail size={16} className="text-[var(--color-burgundy)]" aria-hidden="true" />
                    <span className="truncate">{user.email}</span>
                  </p>
                  <p className="flex items-center gap-2 text-[var(--color-charcoal)]">
                    <Phone size={16} className="text-[var(--color-burgundy)]" aria-hidden="true" />
                    {user.phone}
                  </p>
                </div>
              </section>

              <section className="grid gap-3 sm:grid-cols-2">
                <InfoItem label="Último acceso" value={formatUserDateTime(user.lastAccessAt)} />
                <InfoItem label="Creado" value={formatUserDateTime(user.createdAt)} />
                <InfoItem label="Actualizado" value={formatUserDateTime(user.updatedAt)} />
                <InfoItem label="Operaciones activas" value={String(user.activeOperations)} />
              </section>

              <section>
                <h3 className="mb-3 text-sm font-semibold text-[var(--color-charcoal)]">Acciones disponibles</h3>
                <div className="rounded-lg border border-[var(--color-gray-light)] p-2">
                  <UserStatusActions
                    user={user}
                    canManage={canManage}
                    isBusy={isActionBusy}
                    onView={() => undefined}
                    onEdit={onEdit}
                    onStatusChange={onStatusChange}
                    onDelete={onDelete}
                  />
                </div>
              </section>

              <section>
                <h3 className="mb-3 text-sm font-semibold text-[var(--color-charcoal)]">Actividad reciente</h3>
                <UserActivityList activity={user.activity} />
              </section>
            </div>
          )}
        </div>
      </aside>
    </div>
  )
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-gray-medium)]">{label}</p>
      <p className="mt-1 text-sm font-medium text-[var(--color-charcoal)]">{value}</p>
    </div>
  )
}
