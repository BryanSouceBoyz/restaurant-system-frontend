import type { UserRole } from '../../types/auth'

export type NotificationType = 'kitchen' | 'table' | 'payment' | 'user' | 'operation'
export type NotificationPriority = 'normal' | 'high'

export interface AppNotification {
  id: string
  title: string
  description: string
  createdAt: string
  type: NotificationType
  priority?: NotificationPriority
  to?: string
  roles: UserRole[]
}

export interface NotificationViewModel extends AppNotification {
  read: boolean
}
