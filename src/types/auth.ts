export type UserRole = 'admin' | 'receptionist' | 'waiter' | 'cook' | 'cashier' | 'manager'

export interface AuthUser {
  id: string
  fullName: string
  email: string
  role: UserRole
}

export interface AuthSession {
  user: AuthUser
  accessToken: string
  rememberMe: boolean
}
