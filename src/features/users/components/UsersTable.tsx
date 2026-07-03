import type { User, UserStatus } from '../types/user-types'
import {
  formatUserDate,
  getRoleBadgeClass,
  getStatusBadgeClass,
  getUserFullName,
  roleLabels,
  statusLabels,
} from '../utils/user-utils'
import { UserAvatar } from './UserAvatar'
import { UserStatusActions } from './UserStatusActions'

interface UsersTableProps {
  users: User[]
  selectedIds: Set<string>
  canManage: boolean
  isActionBusy: boolean
  onToggleUser: (id: string) => void
  onToggleAll: (checked: boolean) => void
  onView: (user: User) => void
  onEdit: (user: User) => void
  onStatusChange: (user: User, status: UserStatus) => void
  onDelete: (user: User) => void
}

export function UsersTable({
  users,
  selectedIds,
  canManage,
  isActionBusy,
  onToggleUser,
  onToggleAll,
  onView,
  onEdit,
  onStatusChange,
  onDelete,
}: UsersTableProps) {
  const allSelected = users.length > 0 && users.every((user) => selectedIds.has(user.id))

  return (
    <div className="hidden overflow-hidden rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] shadow-[var(--shadow-soft)] md:block">
      <div className="overflow-x-auto">
        <table className="min-w-[980px] w-full table-fixed divide-y divide-[var(--color-gray-light)]">
          <colgroup>
            <col className="w-10" />
            <col className="w-[15%]" />
            <col className="w-[18%]" />
            <col className="w-[11%]" />
            <col className="w-[10%]" />
            <col className="w-[10%]" />
            <col className="w-[9%]" />
            <col className="w-[9%]" />
            <col className="w-[18%]" />
          </colgroup>
          <thead className="bg-[rgba(122,15,46,0.04)]">
            <tr>
              <th className="px-3 py-3 text-left">
                <input
                  type="checkbox"
                  aria-label="Seleccionar todos los usuarios visibles"
                  checked={allSelected}
                  onChange={(event) => onToggleAll(event.target.checked)}
                  className="h-4 w-4 rounded border-[var(--color-gray-light)] text-[var(--color-burgundy)] focus:ring-[var(--color-burgundy)]"
                />
              </th>
              {['Usuario', 'Correo electrónico', 'Teléfono', 'Rol', 'Estado', 'Último acceso', 'Fecha de creación', 'Acciones'].map((heading) => (
                <th key={heading} className="px-3 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[var(--color-gray-medium)]">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-gray-light)]">
            {users.map((user) => (
              <tr key={user.id} className="transition hover:bg-[rgba(122,15,46,0.03)]">
                <td className="px-3 py-4">
                  <input
                    type="checkbox"
                    aria-label={`Seleccionar ${getUserFullName(user)}`}
                    checked={selectedIds.has(user.id)}
                    onChange={() => onToggleUser(user.id)}
                    className="h-4 w-4 rounded border-[var(--color-gray-light)] text-[var(--color-burgundy)] focus:ring-[var(--color-burgundy)]"
                  />
                </td>
                <td className="px-3 py-4">
                  <div className="flex items-center gap-3">
                    <UserAvatar user={user} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-[var(--color-charcoal)]">{getUserFullName(user)}</span>
                      {user.activeOperations > 0 && <span className="text-xs text-[var(--color-orange)]">Operaciones activas: {user.activeOperations}</span>}
                    </span>
                  </div>
                </td>
                <td className="truncate px-3 py-4 text-sm text-[var(--color-charcoal)]" title={user.email}>{user.email}</td>
                <td className="px-3 py-4 text-sm text-[var(--color-charcoal)]">{user.phone}</td>
                <td className="px-3 py-4">
                  <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${getRoleBadgeClass(user.role)}`}>{roleLabels[user.role]}</span>
                </td>
                <td className="px-3 py-4">
                  <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${getStatusBadgeClass(user.status)}`}>{statusLabels[user.status]}</span>
                </td>
                <td className="px-3 py-4 text-sm text-[var(--color-gray-medium)]">{formatUserDate(user.lastAccessAt)}</td>
                <td className="px-3 py-4 text-sm text-[var(--color-gray-medium)]">{formatUserDate(user.createdAt)}</td>
                <td className="px-3 py-4">
                  <UserStatusActions
                    user={user}
                    canManage={canManage}
                    isBusy={isActionBusy}
                    onView={onView}
                    onEdit={onEdit}
                    onStatusChange={onStatusChange}
                    onDelete={onDelete}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
