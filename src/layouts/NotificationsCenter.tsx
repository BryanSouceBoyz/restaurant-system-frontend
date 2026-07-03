import { Bell } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useNotifications } from '../features/notifications/useNotifications'
import { appRouteCatalog, canAccessRoute } from '../routes/route-catalog'
import type { AuthSession } from '../types/auth'

interface NotificationsCenterProps {
  session: AuthSession | null
}

const formatNotificationTime = (value: string) =>
  new Intl.DateTimeFormat('es-DO', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))

export function NotificationsCenter({ session }: NotificationsCenterProps) {
  const navigate = useNavigate()
  const role = session?.user.role
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications(role)
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const bellLabel = unreadCount > 0 ? `Abrir notificaciones, ${unreadCount} no leídas` : 'Abrir notificaciones'

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  const openDestination = (to: string | undefined, id: string) => {
    markAsRead(id)
    if (!to) return

    const route = appRouteCatalog.find((item) => item.to === to)
    if (route && canAccessRoute(role, route)) {
      navigate(to)
      setOpen(false)
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label={bellLabel}
        aria-expanded={open}
        aria-controls="notifications-popover"
        onClick={() => setOpen((current) => !current)}
        className="relative rounded-lg p-2 text-[var(--color-gray-medium)] transition hover:bg-[var(--color-gray-light)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)]"
      >
        <Bell size={20} />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--color-red)] px-1 text-[0.65rem] font-bold leading-none text-[var(--color-white)]">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <section
          id="notifications-popover"
          aria-label="Centro de notificaciones"
          className="absolute right-0 top-full z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] shadow-2xl"
        >
          <div className="flex items-center justify-between gap-3 border-b border-[var(--color-gray-light)] px-4 py-3">
            <div>
              <h2 className="text-sm font-semibold text-[var(--color-charcoal)]">Notificaciones</h2>
              <p className="text-xs text-[var(--color-gray-medium)]">{unreadCount} sin leer</p>
            </div>
            <button
              type="button"
              disabled={unreadCount === 0}
              onClick={markAllAsRead}
              className="rounded-lg px-2 py-1 text-xs font-semibold text-[var(--color-burgundy)] transition hover:bg-[rgba(122,15,46,0.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Marcar todas
            </button>
          </div>

          <div className="max-h-96 overflow-y-auto py-2">
            {notifications.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-[var(--color-gray-medium)]">No hay notificaciones</div>
            ) : (
              notifications.map((notification) => (
                <button
                  key={notification.id}
                  type="button"
                  onClick={() => openDestination(notification.to, notification.id)}
                  className="flex w-full gap-3 px-4 py-3 text-left transition hover:bg-[rgba(122,15,46,0.05)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)]"
                >
                  <span
                    className={`mt-1 h-2.5 w-2.5 flex-shrink-0 rounded-full ${
                      notification.read ? 'bg-[var(--color-gray-light)]' : 'bg-[var(--color-burgundy)]'
                    }`}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-start justify-between gap-3">
                      <span className="text-sm font-semibold text-[var(--color-charcoal)]">{notification.title}</span>
                      <span className="flex-shrink-0 text-xs text-[var(--color-gray-medium)]">{formatNotificationTime(notification.createdAt)}</span>
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-[var(--color-gray-medium)]">{notification.description}</span>
                    {!notification.read && (
                      <span className="mt-2 inline-flex rounded-full bg-[rgba(122,15,46,0.08)] px-2 py-0.5 text-[0.68rem] font-semibold text-[var(--color-burgundy)]">
                        Nueva
                      </span>
                    )}
                  </span>
                </button>
              ))
            )}
          </div>
        </section>
      )}
    </div>
  )
}
