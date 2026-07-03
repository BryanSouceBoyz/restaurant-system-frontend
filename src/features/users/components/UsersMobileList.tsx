import type { User, UserStatus } from '../types/user-types'
import {
  getRoleBadgeClass,
  getStatusBadgeClass,
  getUserFullName,
  roleLabels,
  statusLabels,
} from '../utils/user-utils'
import { UserAvatar } from './UserAvatar'
import { UserStatusActions } from './UserStatusActions'

interface UsersMobileListProps {
  users: User[]
  canManage: boolean
  isActionBusy: boolean
  onView: (user: User) => void
  onEdit: (user: User) => void
  onStatusChange: (user: User, status: UserStatus) => void
  onDelete: (user: User) => void
}

export function UsersMobileList({ users, canManage, isActionBusy, onView, onEdit, onStatusChange, onDelete }: UsersMobileListProps) {
  return (
    <div className="space-y-3 md:hidden" aria-label="Listado móvil de usuarios">
      {users.map((user) => (
        <article key={user.id} className="rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] p-4 shadow-[var(--shadow-soft)]">
          <div className="flex items-start gap-3">
            <UserAvatar user={user} className="h-11 w-11" />
            <div className="min-w-0 flex-1">
              <h3 className="truncate text-base font-semibold text-[var(--color-charcoal)]">{getUserFullName(user)}</h3>
              <p className="truncate text-sm text-[var(--color-gray-medium)]">{user.email}</p>
              <p className="mt-1 text-sm text-[var(--color-gray-medium)]">{user.phone}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${getRoleBadgeClass(user.role)}`}>{roleLabels[user.role]}</span>
                <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${getStatusBadgeClass(user.status)}`}>{statusLabels[user.status]}</span>
              </div>
            </div>
          </div>

          <div className="mt-3 border-t border-[var(--color-gray-light)] pt-2">
            <UserStatusActions
              user={user}
              canManage={canManage}
              isBusy={isActionBusy}
              onView={onView}
              onEdit={onEdit}
              onStatusChange={onStatusChange}
              onDelete={onDelete}
            />
          </div>
        </article>
      ))}
    </div>
  )
}
