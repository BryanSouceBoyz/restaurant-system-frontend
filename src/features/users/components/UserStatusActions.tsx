import { Eye, Loader2, Lock, Pencil, Power, PowerOff, Trash2, Unlock } from 'lucide-react'
import type { ReactNode } from 'react'
import type { User, UserStatus } from '../types/user-types'

interface UserStatusActionsProps {
  user: User
  canManage: boolean
  isBusy?: boolean
  onView: (user: User) => void
  onEdit: (user: User) => void
  onStatusChange: (user: User, status: UserStatus) => void
  onDelete: (user: User) => void
}

interface ActionButtonProps {
  label: string
  tone?: 'neutral' | 'danger'
  isBusy?: boolean
  onClick: () => void
  children: ReactNode
}

function ActionButton({ label, tone = 'neutral', isBusy = false, onClick, children }: ActionButtonProps) {
  const toneClass =
    tone === 'danger'
      ? 'text-[var(--color-red)] hover:bg-[rgba(220,38,38,0.1)] focus-visible:ring-[var(--color-red)]'
      : 'text-[var(--color-burgundy)] hover:bg-[rgba(122,15,46,0.08)] focus-visible:ring-[var(--color-burgundy)]'

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={isBusy}
      onClick={onClick}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${toneClass}`}
    >
      {isBusy ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : children}
    </button>
  )
}

export function UserStatusActions({ user, canManage, isBusy = false, onView, onEdit, onStatusChange, onDelete }: UserStatusActionsProps) {
  return (
    <div className="flex items-center justify-end gap-1">
      <ActionButton label={`Ver ${user.firstName} ${user.lastName}`} onClick={() => onView(user)}>
        <Eye size={16} aria-hidden="true" />
      </ActionButton>

      {canManage && (
        <>
          <ActionButton label={`Editar ${user.firstName} ${user.lastName}`} isBusy={isBusy} onClick={() => onEdit(user)}>
            <Pencil size={16} aria-hidden="true" />
          </ActionButton>

          {user.status === 'active' && (
            <>
              <ActionButton label={`Desactivar ${user.firstName} ${user.lastName}`} isBusy={isBusy} onClick={() => onStatusChange(user, 'inactive')}>
                <PowerOff size={16} aria-hidden="true" />
              </ActionButton>
              <ActionButton label={`Bloquear ${user.firstName} ${user.lastName}`} isBusy={isBusy} onClick={() => onStatusChange(user, 'blocked')}>
                <Lock size={16} aria-hidden="true" />
              </ActionButton>
            </>
          )}

          {user.status === 'inactive' && (
            <>
              <ActionButton label={`Activar ${user.firstName} ${user.lastName}`} isBusy={isBusy} onClick={() => onStatusChange(user, 'active')}>
                <Power size={16} aria-hidden="true" />
              </ActionButton>
              <ActionButton label={`Bloquear ${user.firstName} ${user.lastName}`} isBusy={isBusy} onClick={() => onStatusChange(user, 'blocked')}>
                <Lock size={16} aria-hidden="true" />
              </ActionButton>
            </>
          )}

          {user.status === 'blocked' && (
            <ActionButton label={`Desbloquear ${user.firstName} ${user.lastName}`} isBusy={isBusy} onClick={() => onStatusChange(user, 'active')}>
              <Unlock size={16} aria-hidden="true" />
            </ActionButton>
          )}

          <ActionButton label={`Eliminar ${user.firstName} ${user.lastName}`} tone="danger" isBusy={isBusy} onClick={() => onDelete(user)}>
            <Trash2 size={16} aria-hidden="true" />
          </ActionButton>
        </>
      )}
    </div>
  )
}
