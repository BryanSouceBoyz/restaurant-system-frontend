import { apiClient } from './client'
import { isAxiosError } from 'axios'
import type { AuthSession } from '../../types/auth'
import { AUTH_ENDPOINTS, PASSWORD_RESET_MESSAGES } from '../contracts/auth'

export interface LoginPayload {
  email: string
  password: string
}

export interface ForgotPasswordPayload {
  email: string
}

export interface ForgotPasswordResponse {
  message: string
  devResetCode?: string
}

export interface VerifyResetCodePayload {
  email: string
  code: string
}

export interface VerifyResetCodeResponse {
  resetToken: string
}

export interface ResetPasswordPayload {
  resetToken: string
  newPassword: string
}

export interface ResetPasswordResponse {
  message: string
}

interface AuthErrorResponse {
  message?: string
}

const expectedAuthStatuses = [401, 403]
const expectedRecoveryStatuses = [400, 410, 429]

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

const getAuthErrorMessage = (status: number, data?: AuthErrorResponse) => {
  if (data?.message) return data.message
  if (status === 403) return 'No tienes acceso con estas credenciales.'
  return 'Correo o contraseña incorrectos.'
}

const isAuthErrorResponse = (data: AuthSession | AuthErrorResponse): data is AuthErrorResponse => 'message' in data

const normalizeEmail = (email: string) => email.trim().toLowerCase()

const getRecoveryErrorMessage = (error: unknown) => {
  if (isAxiosError<{ message?: string }>(error) && error.response?.data?.message) {
    return error.response.data.message
  }

  return PASSWORD_RESET_MESSAGES.technical
}

export async function loginWithEmailAndPassword(payload: LoginPayload): Promise<AuthSession> {
  const normalizedEmail = normalizeEmail(payload.email)
  const trimmedPassword = payload.password.trim()

  try {
    const response = await apiClient.post<AuthSession | AuthErrorResponse>(
      AUTH_ENDPOINTS.login,
      {
        email: normalizedEmail,
        password: trimmedPassword,
      },
      {
        validateStatus: (status) => (status >= 200 && status < 300) || expectedAuthStatuses.includes(status),
      },
    )

    if (expectedAuthStatuses.includes(response.status)) {
      throw new Error(getAuthErrorMessage(response.status, isAuthErrorResponse(response.data) ? response.data : undefined))
    }

    return response.data as AuthSession
  } catch (error) {
    if (error instanceof Error && !isAxiosError(error)) {
      throw error
    }

    if (isAxiosError<{ message?: string }>(error) && error.response) {
      throw new Error(error.response.data?.message ?? 'Correo o contraseña incorrectos.', { cause: error })
    }

    const fallbackSession = fallbackUsers[normalizedEmail]
    const isPasswordValid =
      (normalizedEmail === 'admin@restaurant.system' && trimmedPassword === 'Admin123!') ||
      (normalizedEmail === 'mesero@restaurant.system' && trimmedPassword === 'Mesero123!')

    if (fallbackSession && isPasswordValid) {
      return fallbackSession
    }

    throw new Error('Correo o contraseña incorrectos.', { cause: error })
  }
}

export async function requestPasswordReset(payload: ForgotPasswordPayload): Promise<ForgotPasswordResponse> {
  try {
    const response = await apiClient.post<ForgotPasswordResponse>(
      AUTH_ENDPOINTS.forgotPassword,
      { email: normalizeEmail(payload.email) },
      {
        validateStatus: (status) => status === 202 || (status >= 200 && status < 300),
      },
    )

    return {
      message: response.data.message ?? PASSWORD_RESET_MESSAGES.genericRequest,
      devResetCode: response.data.devResetCode,
    }
  } catch (error) {
    throw new Error(getRecoveryErrorMessage(error), { cause: error })
  }
}

export async function verifyPasswordResetCode(payload: VerifyResetCodePayload): Promise<VerifyResetCodeResponse> {
  try {
    const response = await apiClient.post<VerifyResetCodeResponse | AuthErrorResponse>(
      AUTH_ENDPOINTS.verifyResetCode,
      {
        email: normalizeEmail(payload.email),
        code: payload.code.trim(),
      },
      {
        validateStatus: (status) => (status >= 200 && status < 300) || expectedRecoveryStatuses.includes(status),
      },
    )

    if (expectedRecoveryStatuses.includes(response.status)) {
      throw new Error('message' in response.data && response.data.message ? response.data.message : PASSWORD_RESET_MESSAGES.technical)
    }

    return response.data as VerifyResetCodeResponse
  } catch (error) {
    if (error instanceof Error && !isAxiosError(error)) {
      throw error
    }

    throw new Error(getRecoveryErrorMessage(error), { cause: error })
  }
}

export async function resetPassword(payload: ResetPasswordPayload): Promise<ResetPasswordResponse> {
  try {
    const response = await apiClient.post<ResetPasswordResponse | AuthErrorResponse>(
      AUTH_ENDPOINTS.resetPassword,
      {
        resetToken: payload.resetToken,
        newPassword: payload.newPassword,
      },
      {
        validateStatus: (status) => (status >= 200 && status < 300) || expectedRecoveryStatuses.includes(status),
      },
    )

    if (expectedRecoveryStatuses.includes(response.status)) {
      throw new Error('message' in response.data && response.data.message ? response.data.message : PASSWORD_RESET_MESSAGES.technical)
    }

    return response.data as ResetPasswordResponse
  } catch (error) {
    if (error instanceof Error && !isAxiosError(error)) {
      throw error
    }

    throw new Error(getRecoveryErrorMessage(error), { cause: error })
  }
}
