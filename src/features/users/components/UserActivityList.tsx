import { Clock3 } from 'lucide-react'
import type { UserActivity } from '../types/user-types'
import { formatUserDateTime } from '../utils/user-utils'

interface UserActivityListProps {
  activity: UserActivity[]
}

export function UserActivityList({ activity }: UserActivityListProps) {
  if (activity.length === 0) {
    return <p className="rounded-lg bg-[var(--color-gray-light)] p-4 text-sm text-[var(--color-gray-medium)]">Sin actividad reciente.</p>
  }

  return (
    <ol className="space-y-3" aria-label="Actividad reciente">
      {activity.map((item) => (
        <li key={item.id} className="flex gap-3 rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] p-3">
          <span className="mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-[rgba(122,15,46,0.08)] text-[var(--color-burgundy)]">
            <Clock3 size={16} aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-medium text-[var(--color-charcoal)]">{item.description}</span>
            <span className="block text-xs text-[var(--color-gray-medium)]">{formatUserDateTime(item.createdAt)}</span>
          </span>
        </li>
      ))}
    </ol>
  )
}
