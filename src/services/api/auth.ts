import { apiClient } from './client'
import type { AuthSession } from '../../types/auth'

interface LoginPayload {
  email: string
  password: string
}

const fallbackUsers: Record<string, AuthSession> = {
  'admin@restaurant.system': {
    accessToken: 'mock-token-admin',
    rememberMe: true,
    user: {
      id: 'admin-1',
      fullName: 'Ana Morales',
      email: 'admin@restaurant.system',
      role: 'admin',
    },
  },
  'mesero@restaurant.system': {
    accessToken: 'mock-token-waiter',
    rememberMe: true,
    user: {
      id: 'waiter-1',
      fullName: 'Luis Pérez',
      email: 'mesero@restaurant.system',
      role: 'waiter',
    },
  },
}

export async function loginWithEmailAndPassword(payload: LoginPayload): Promise<AuthSession> {
  // Aplicar trim y convertir a minúsculas para el email
  const normalizedEmail = payload.email.trim().toLowerCase()
  const trimmedPassword = payload.password.trim()

  // Buscar el usuario por email normalizado
  const fallbackSession = fallbackUsers[normalizedEmail]
  
  // Validar contraseña (sensible a mayúsculas después del trim)
  const isPasswordValid =
    (normalizedEmail === 'admin@restaurant.system' && trimmedPassword === 'Admin123!') ||
    (normalizedEmail === 'mesero@restaurant.system' && trimmedPassword === 'Mesero123!')

  if (fallbackSession && isPasswordValid) {
    return fallbackSession
  }

  try {
    const response = await apiClient.post<AuthSession>('/auth/login', payload)
    return response.data
  } catch {
    throw new Error('Credenciales inválidas')
  }
}
