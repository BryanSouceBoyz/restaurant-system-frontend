import { useCallback, useState } from 'react'
import type { UserRole } from '../../types/auth'
import {
  getNotificationsForRole,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from './notifications-service'

export function useNotifications(role: UserRole | undefined) {
  const [, setVersion] = useState(0)
  const notifications = getNotificationsForRole(role)
  const unreadCount = notifications.filter((notification) => !notification.read).length

  const markAsRead = useCallback((id: string) => {
    markNotificationAsRead(id)
    setVersion((current) => current + 1)
  }, [])

  const markAllAsRead = useCallback(() => {
    markAllNotificationsAsRead(notifications.map((notification) => notification.id))
    setVersion((current) => current + 1)
  }, [notifications])

  return {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
  }
}
