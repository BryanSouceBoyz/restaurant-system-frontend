import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

import AppRoutes from '../routes/AppRoutes'
import {
  expireMockPasswordRecoveryForEmail,
  getMockCredentialsSnapshot,
  getMockPasswordRecoveriesSnapshot,
  getMockUsersSnapshot,
  resetMockUsersData,
} from '../mocks/handlers'
import { server } from '../mocks/server'
import { PASSWORD_RESET_MESSAGES } from '../services/contracts/auth'
import { loginWithEmailAndPassword } from '../services/api/auth'
import { useAuthStore } from '../store/auth-store'
import { rememberedEmailStorageKey, rememberLoginStorageKey, saveRememberedLogin } from '../features/auth/remember-login'

const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  })

const renderLogin = () =>
  render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter initialEntries={['/login']}>
        <AppRoutes />
      </MemoryRouter>
    </QueryClientProvider>,
  )

const getEmailInput = () => screen.getByLabelText('Correo electrónico') as HTMLInputElement
const getPasswordInput = () => document.querySelector('input[name="password"]') as HTMLInputElement
const getRememberCheckbox = () => screen.getByRole('checkbox', { name: /recordarme/i }) as HTMLInputElement

const submitLogin = async (user: ReturnType<typeof userEvent.setup>, email: string, password: string, rememberMe = false) => {
  await user.clear(getEmailInput())
  await user.type(getEmailInput(), email)
  await user.clear(getPasswordInput())
  await user.type(getPasswordInput(), password)

  if (rememberMe && !getRememberCheckbox().checked) {
    await user.click(getRememberCheckbox())
  }

  await user.click(screen.getByRole('button', { name: /entrar/i }))
}

const clickLogout = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(await screen.findByRole('button', { name: /cerrar sesi/i }))
  expect(await screen.findByRole('heading', { name: /iniciar sesión/i })).toBeInTheDocument()
}

const createAuthUserThroughApi = async (email: string, status: 'active' | 'inactive' | 'blocked' = 'active') => {
  const response = await fetch(new URL('/api/users', window.location.origin), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      firstName: 'Nora',
      lastName: 'Auth',
      email,
      phone: '+1 809 555 0180',
      role: 'manager',
      status,
      temporaryPassword: 'Temporal123',
    }),
  })

  return await response.json() as { id: string; email: string }
}

const expectStorageNotToContain = (value: string) => {
  const storedValues = Array.from({ length: window.localStorage.length }, (_, index) => window.localStorage.key(index))
    .filter((key): key is string => Boolean(key))
    .map((key) => window.localStorage.getItem(key) ?? '')

  expect(storedValues.join('\n')).not.toContain(value)
}

interface ForgotPasswordBody {
  message: string
  devResetCode?: string
}

interface VerifyResetCodeBody {
  resetToken?: string
  message?: string
}

interface ResetPasswordBody {
  message: string
}

const authUrl = (path: string) => new URL(`/api/auth/${path}`, window.location.origin)

const requestResetCodeThroughApi = async (email: string) => {
  const response = await fetch(authUrl('forgot-password'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  })
  const body = await response.json() as ForgotPasswordBody

  return { response, body }
}

const verifyResetCodeThroughApi = async (email: string, code: string) => {
  const response = await fetch(authUrl('verify-reset-code'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, code }),
  })
  const body = await response.json() as VerifyResetCodeBody

  return { response, body }
}

const resetPasswordThroughApi = async (resetToken: string, newPassword: string) => {
  const response = await fetch(authUrl('reset-password'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ resetToken, newPassword }),
  })
  const body = await response.json() as ResetPasswordBody

  return { response, body }
}

const completePasswordResetThroughApi = async (email: string, newPassword: string) => {
  const resetRequest = await requestResetCodeThroughApi(email)
  expect(resetRequest.body.devResetCode).toMatch(/^\d{6}$/u)

  const verification = await verifyResetCodeThroughApi(email, resetRequest.body.devResetCode ?? '')
  expect(verification.response.status).toBe(200)
  expect(verification.body.resetToken).toBeTruthy()

  const reset = await resetPasswordThroughApi(verification.body.resetToken ?? '', newPassword)
  expect(reset.response.status).toBe(200)

  return { resetRequest, verification, reset }
}

describe('authentication flow', () => {
  beforeEach(async () => {
    server.resetHandlers()
    vi.useRealTimers()
    vi.unstubAllEnvs()
    vi.clearAllMocks()
    await resetMockUsersData()
    useAuthStore.setState({ session: null })
    window.localStorage.clear()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it('renders the login screen and allows an administrator to sign in', async () => {
    const user = userEvent.setup()

    renderLogin()

    expect(screen.getByRole('heading', { name: /iniciar sesión/i })).toBeInTheDocument()

    await user.type(getEmailInput(), 'admin@restaurant.system')
    await user.type(getPasswordInput(), 'Admin123!')
    await user.click(screen.getByRole('button', { name: /entrar/i }))

    await waitFor(() => {
      expect(useAuthStore.getState().session?.user.email).toBe('admin@restaurant.system')
    })
  })

  it('blocks a mesero from accessing the dashboard', async () => {
    const user = userEvent.setup()

    renderLogin()

    await user.type(getEmailInput(), 'mesero@restaurant.system')
    await user.type(getPasswordInput(), 'Mesero123!')
    await user.click(screen.getByRole('button', { name: /entrar/i }))

    await waitFor(() => {
      expect(useAuthStore.getState().session?.user.role).toBe('waiter')
    })
    expect(await screen.findByRole('heading', { name: /gestión de pedidos/i })).toBeInTheDocument()
  })

  it('shows error message for invalid credentials', async () => {
    const user = userEvent.setup()

    renderLogin()

    await submitLogin(user, 'admin@restaurant.system', 'WrongPassword')

    expect(await screen.findByText(/correo o contraseña incorrectos/i)).toBeInTheDocument()
  })

  it('shows error message for empty fields', async () => {
    const user = userEvent.setup()

    renderLogin()

    await user.click(screen.getByRole('button', { name: /entrar/i }))

    expect(await screen.findByText(/ingresa un correo válido/i)).toBeInTheDocument()
  })

  it('handles email with accidental spaces', async () => {
    const user = userEvent.setup()

    renderLogin()

    await user.type(getEmailInput(), '  admin@restaurant.system  ')
    await user.type(getPasswordInput(), 'Admin123!')
    await user.click(screen.getByRole('button', { name: /entrar/i }))

    await waitFor(() => {
      expect(useAuthStore.getState().session?.user.email).toBe('admin@restaurant.system')
    })
  })

  it('clears error message when user edits fields', async () => {
    const user = userEvent.setup()

    renderLogin()

    await submitLogin(user, 'admin@restaurant.system', 'WrongPassword')
    expect(await screen.findByText(/correo o contraseña incorrectos/i)).toBeInTheDocument()

    await user.tripleClick(getPasswordInput())
    await user.type(getPasswordInput(), 'Admin123!')

    await waitFor(() => {
      expect(screen.queryByText(/correo o contraseña incorrectos/i)).not.toBeInTheDocument()
    })
  })

  it('does not allow multiple form submissions while loading', async () => {
    const user = userEvent.setup()

    renderLogin()

    await user.type(getEmailInput(), 'admin@restaurant.system')
    await user.type(getPasswordInput(), 'Admin123!')

    const submitButton = screen.getByRole('button', { name: /entrar/i })

    await user.click(submitButton)
    await user.click(submitButton)
    await user.click(submitButton)

    await waitFor(() => {
      expect(useAuthStore.getState().session?.user.email).toBe('admin@restaurant.system')
    })
  })

  it('is case-insensitive for email addresses', async () => {
    const user = userEvent.setup()

    renderLogin()

    await user.type(getEmailInput(), 'ADMIN@RESTAURANT.SYSTEM')
    await user.type(getPasswordInput(), 'Admin123!')
    await user.click(screen.getByRole('button', { name: /entrar/i }))

    await waitFor(() => {
      expect(useAuthStore.getState().session?.user.email).toBe('admin@restaurant.system')
    })
  })

  it('is case-sensitive for password', async () => {
    const user = userEvent.setup()

    renderLogin()

    await submitLogin(user, 'admin@restaurant.system', 'admin123!')

    expect(await screen.findByText(/correo o contraseña incorrectos/i)).toBeInTheDocument()
  })

  it('saves the administrator email when remember me is checked and never stores the password', async () => {
    const user = userEvent.setup()

    renderLogin()

    await submitLogin(user, 'admin@restaurant.system', 'Admin123!', true)

    await waitFor(() => {
      expect(useAuthStore.getState().session?.user.email).toBe('admin@restaurant.system')
    })
    expect(window.localStorage.getItem(rememberedEmailStorageKey)).toBe('admin@restaurant.system')
    expect(window.localStorage.getItem(rememberLoginStorageKey)).toBe('true')
    expectStorageNotToContain('Admin123!')

    await clickLogout(user)

    expect(getEmailInput()).toHaveValue('admin@restaurant.system')
    expect(getRememberCheckbox()).toBeChecked()
    expect(getPasswordInput()).toHaveValue('')
  })

  it('loads remembered email and checked state when returning to login', () => {
    saveRememberedLogin('ADMIN@RESTAURANT.SYSTEM')

    renderLogin()

    expect(getEmailInput()).toHaveValue('admin@restaurant.system')
    expect(getRememberCheckbox()).toBeChecked()
    expect(getPasswordInput()).toHaveValue('')
  })

  it('clears the remembered email when remember me is unchecked before a successful login', async () => {
    const user = userEvent.setup()
    saveRememberedLogin('admin@restaurant.system')

    renderLogin()

    expect(getRememberCheckbox()).toBeChecked()
    await user.click(getRememberCheckbox())
    expect(window.localStorage.getItem(rememberedEmailStorageKey)).toBeNull()
    expect(window.localStorage.getItem(rememberLoginStorageKey)).toBeNull()

    await user.type(getPasswordInput(), 'Admin123!')
    await user.click(screen.getByRole('button', { name: /entrar/i }))

    await waitFor(() => {
      expect(useAuthStore.getState().session?.user.email).toBe('admin@restaurant.system')
    })

    await clickLogout(user)

    expect(getEmailInput()).toHaveValue('')
    expect(getRememberCheckbox()).not.toBeChecked()
  })

  it('saves remembered email for a dynamically created user', async () => {
    const user = userEvent.setup()
    await createAuthUserThroughApi('nora.remember@restaurant.system')

    renderLogin()

    await submitLogin(user, 'nora.remember@restaurant.system', 'Temporal123', true)

    await waitFor(() => {
      expect(useAuthStore.getState().session?.user.email).toBe('nora.remember@restaurant.system')
    })
    expect(window.localStorage.getItem(rememberedEmailStorageKey)).toBe('nora.remember@restaurant.system')
    expectStorageNotToContain('Temporal123')
  })

  it('shows a blocked account message for expected 403 authentication responses', async () => {
    const user = userEvent.setup()
    const createdUser = await createAuthUserThroughApi('nora.blocked.auth@restaurant.system')

    await fetch(new URL(`/api/users/${createdUser.id}/status`, window.location.origin), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'blocked' }),
    })

    renderLogin()
    await submitLogin(user, 'nora.blocked.auth@restaurant.system', 'Temporal123')

    expect(await screen.findByText(/tu cuenta está bloqueada/i)).toBeInTheDocument()
  })

  it('shows an inactive account message for expected 403 authentication responses', async () => {
    const user = userEvent.setup()
    await createAuthUserThroughApi('nora.inactive.auth@restaurant.system', 'inactive')

    renderLogin()
    await submitLogin(user, 'nora.inactive.auth@restaurant.system', 'Temporal123')

    expect(await screen.findByText(/tu cuenta está inactiva/i)).toBeInTheDocument()
  })

  it('handles expected authentication failures without app console errors or unhandled rejections', async () => {
    const user = userEvent.setup()
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const unhandledRejections: unknown[] = []
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      unhandledRejections.push(event.reason)
    }

    window.addEventListener('unhandledrejection', handleUnhandledRejection)

    try {
      renderLogin()
      await submitLogin(user, 'admin@restaurant.system', 'WrongPassword')

      expect(await screen.findByText(/correo o contraseña incorrectos/i)).toBeInTheDocument()
      expect(consoleErrorSpy).not.toHaveBeenCalled()
      expect(unhandledRejections).toHaveLength(0)
    } finally {
      window.removeEventListener('unhandledrejection', handleUnhandledRejection)
    }
  })

  it('opens the password recovery dialog from the login screen', async () => {
    const user = userEvent.setup()

    renderLogin()
    await user.click(screen.getByRole('button', { name: /recuperar contraseña/i }))

    expect(screen.getByRole('dialog', { name: /recuperar contraseña/i })).toBeInTheDocument()
  })

  it('preloads the email typed in login inside the recovery dialog', async () => {
    const user = userEvent.setup()

    renderLogin()
    await user.type(getEmailInput(), 'ADMIN@RESTAURANT.SYSTEM')
    await user.click(screen.getByRole('button', { name: /recuperar contraseña/i }))

    const dialog = screen.getByRole('dialog', { name: /recuperar contraseña/i })
    expect(within(dialog).getByLabelText('Correo electrónico')).toHaveValue('ADMIN@RESTAURANT.SYSTEM')
  })

  it('closes the recovery dialog with Escape and restores focus to the trigger', async () => {
    const user = userEvent.setup()

    renderLogin()
    const trigger = screen.getByRole('button', { name: /recuperar contraseña/i })
    await user.click(trigger)

    await waitFor(() => {
      expect(within(screen.getByRole('dialog')).getByLabelText('Correo electrónico')).toHaveFocus()
    })
    await user.keyboard('{Escape}')

    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: /recuperar contraseña/i })).not.toBeInTheDocument()
      expect(trigger).toHaveFocus()
    })
  })

  it('returns the generic recovery message and local dev code for an existing email in mock development', async () => {
    const user = userEvent.setup()

    renderLogin()
    await user.click(screen.getByRole('button', { name: /recuperar contraseña/i }))
    const dialog = screen.getByRole('dialog', { name: /recuperar contraseña/i })
    await user.type(within(dialog).getByLabelText('Correo electrónico'), 'admin@restaurant.system')
    await user.click(within(dialog).getByRole('button', { name: /enviar código/i }))

    expect(await within(dialog).findByText(PASSWORD_RESET_MESSAGES.genericRequest)).toBeInTheDocument()
    expect(within(dialog).getByLabelText(/código de prueba para entorno local/i)).toHaveTextContent(/\d{6}/u)
  })

  it('returns the same generic message for an unknown email without creating a dev reset code', async () => {
    const result = await requestResetCodeThroughApi('no-existe@restaurant.system')

    expect(result.response.status).toBe(202)
    expect(result.body.message).toBe(PASSWORD_RESET_MESSAGES.genericRequest)
    expect(result.body.devResetCode).toBeUndefined()
    expect(getMockPasswordRecoveriesSnapshot()).toHaveLength(0)
  })

  it('hides the development reset code when mock API mode is disabled', async () => {
    vi.stubEnv('VITE_USE_MOCK_API', 'false')

    const result = await requestResetCodeThroughApi('admin@restaurant.system')

    expect(result.response.status).toBe(202)
    expect(result.body.message).toBe(PASSWORD_RESET_MESSAGES.genericRequest)
    expect(result.body.devResetCode).toBeUndefined()
  })

  it('allows a correct recovery code to continue to the new password step', async () => {
    const user = userEvent.setup()

    renderLogin()
    await user.click(screen.getByRole('button', { name: /recuperar contraseña/i }))
    const dialog = screen.getByRole('dialog', { name: /recuperar contraseña/i })
    await user.type(within(dialog).getByLabelText('Correo electrónico'), 'admin@restaurant.system')
    await user.click(within(dialog).getByRole('button', { name: /enviar código/i }))
    const devCodeBlock = await within(dialog).findByLabelText(/código de prueba para entorno local/i)
    const devCode = devCodeBlock.querySelector('strong')?.textContent ?? ''

    await user.type(await within(dialog).findByLabelText(/código de recuperación/i), devCode)
    await user.click(within(dialog).getByRole('button', { name: /verificar código/i }))

    expect(await within(dialog).findByLabelText('Nueva contraseña')).toBeInTheDocument()
  })

  it('rejects an incorrect recovery code with a specific message', async () => {
    const resetRequest = await requestResetCodeThroughApi('admin@restaurant.system')
    expect(resetRequest.body.devResetCode).toMatch(/^\d{6}$/u)

    const verification = await verifyResetCodeThroughApi('admin@restaurant.system', '000000')

    expect(verification.response.status).toBe(400)
    expect(verification.body.message).toBe(PASSWORD_RESET_MESSAGES.invalidCode)
  })

  it('rejects an expired recovery code', async () => {
    const resetRequest = await requestResetCodeThroughApi('admin@restaurant.system')
    await expireMockPasswordRecoveryForEmail('admin@restaurant.system')

    const verification = await verifyResetCodeThroughApi('admin@restaurant.system', resetRequest.body.devResetCode ?? '')

    expect(verification.response.status).toBe(410)
    expect(verification.body.message).toBe(PASSWORD_RESET_MESSAGES.expiredCode)
  })

  it('invalidates the previous code when a new recovery code is requested', async () => {
    const firstRequest = await requestResetCodeThroughApi('admin@restaurant.system')
    const secondRequest = await requestResetCodeThroughApi('admin@restaurant.system')

    const oldVerification = await verifyResetCodeThroughApi('admin@restaurant.system', firstRequest.body.devResetCode ?? '')
    const currentVerification = await verifyResetCodeThroughApi('admin@restaurant.system', secondRequest.body.devResetCode ?? '')

    expect(oldVerification.response.status).toBe(400)
    expect(oldVerification.body.message).toBe(PASSWORD_RESET_MESSAGES.invalidCode)
    expect(currentVerification.response.status).toBe(200)
    expect(currentVerification.body.resetToken).toBeTruthy()
  })

  it('invalidates a recovery code after too many attempts', async () => {
    const resetRequest = await requestResetCodeThroughApi('admin@restaurant.system')
    const wrongAttempts = []

    for (let attempt = 0; attempt < 5; attempt += 1) {
      wrongAttempts.push(await verifyResetCodeThroughApi('admin@restaurant.system', '111111'))
    }

    const correctAfterLock = await verifyResetCodeThroughApi('admin@restaurant.system', resetRequest.body.devResetCode ?? '')

    expect(wrongAttempts.at(-1)?.response.status).toBe(429)
    expect(wrongAttempts.at(-1)?.body.message).toBe(PASSWORD_RESET_MESSAGES.tooManyAttempts)
    expect(correctAfterLock.response.status).toBe(429)
    expect(correctAfterLock.body.message).toBe(PASSWORD_RESET_MESSAGES.tooManyAttempts)
  })

  it('rejects an invalid reset token', async () => {
    const reset = await resetPasswordThroughApi('token-invalido', 'NuevaClave123!')

    expect(reset.response.status).toBe(400)
    expect(reset.body.message).toBe(PASSWORD_RESET_MESSAGES.invalidToken)
  })

  it('does not allow reusing a reset token after the password is updated', async () => {
    const resetRequest = await requestResetCodeThroughApi('admin@restaurant.system')
    const verification = await verifyResetCodeThroughApi('admin@restaurant.system', resetRequest.body.devResetCode ?? '')
    const resetToken = verification.body.resetToken ?? ''

    const firstReset = await resetPasswordThroughApi(resetToken, 'NuevaClave123!')
    const secondReset = await resetPasswordThroughApi(resetToken, 'OtraClave123!')

    expect(firstReset.response.status).toBe(200)
    expect(secondReset.response.status).toBe(400)
    expect(secondReset.body.message).toBe(PASSWORD_RESET_MESSAGES.invalidToken)
  })

  it('rejects mismatched passwords in the recovery dialog', async () => {
    const user = userEvent.setup()

    renderLogin()
    await user.click(screen.getByRole('button', { name: /recuperar contraseña/i }))
    const dialog = screen.getByRole('dialog', { name: /recuperar contraseña/i })
    await user.type(within(dialog).getByLabelText('Correo electrónico'), 'admin@restaurant.system')
    await user.click(within(dialog).getByRole('button', { name: /enviar código/i }))
    const devCodeBlock = await within(dialog).findByLabelText(/código de prueba para entorno local/i)
    const devCode = devCodeBlock.querySelector('strong')?.textContent ?? ''
    await user.type(await within(dialog).findByLabelText(/código de recuperación/i), devCode)
    await user.click(within(dialog).getByRole('button', { name: /verificar código/i }))
    await user.type(await within(dialog).findByLabelText('Nueva contraseña'), 'NuevaClave123!')
    await user.type(within(dialog).getByLabelText('Confirmar nueva contraseña'), 'OtraClave123!')
    await user.click(within(dialog).getByRole('button', { name: /actualizar contraseña/i }))

    expect(await within(dialog).findByText(PASSWORD_RESET_MESSAGES.mismatch)).toBeInTheDocument()
  })

  it('rejects weak passwords in the recovery dialog', async () => {
    const user = userEvent.setup()

    renderLogin()
    await user.click(screen.getByRole('button', { name: /recuperar contraseña/i }))
    const dialog = screen.getByRole('dialog', { name: /recuperar contraseña/i })
    await user.type(within(dialog).getByLabelText('Correo electrónico'), 'admin@restaurant.system')
    await user.click(within(dialog).getByRole('button', { name: /enviar código/i }))
    const devCodeBlock = await within(dialog).findByLabelText(/código de prueba para entorno local/i)
    const devCode = devCodeBlock.querySelector('strong')?.textContent ?? ''
    await user.type(await within(dialog).findByLabelText(/código de recuperación/i), devCode)
    await user.click(within(dialog).getByRole('button', { name: /verificar código/i }))
    await user.type(await within(dialog).findByLabelText('Nueva contraseña'), 'weakpass')
    await user.type(within(dialog).getByLabelText('Confirmar nueva contraseña'), 'weakpass')
    await user.click(within(dialog).getByRole('button', { name: /actualizar contraseña/i }))

    expect(await within(dialog).findByText(/incluye mayúscula, minúscula y número/i)).toBeInTheDocument()
  })

  it('updates the private PBKDF2 hash with a new salt after a valid reset', async () => {
    const createdUser = await createAuthUserThroughApi('nora.reset.hash@restaurant.system')
    const beforeCredential = getMockCredentialsSnapshot().find((credential) => credential.userId === createdUser.id)

    await completePasswordResetThroughApi('nora.reset.hash@restaurant.system', 'NuevaClave123!')

    const afterCredential = getMockCredentialsSnapshot().find((credential) => credential.userId === createdUser.id)
    expect(afterCredential?.passwordHash).toBeTruthy()
    expect(afterCredential?.salt).toBeTruthy()
    expect(afterCredential?.passwordHash).not.toBe(beforeCredential?.passwordHash)
    expect(afterCredential?.salt).not.toBe(beforeCredential?.salt)
  })

  it('does not expose recovery secrets, new passwords, or private credentials in public storage', async () => {
    const createdUser = await createAuthUserThroughApi('nora.reset.private@restaurant.system')
    const resetRequest = await requestResetCodeThroughApi('nora.reset.private@restaurant.system')
    const recovery = getMockPasswordRecoveriesSnapshot().find((entry) => entry.email === 'nora.reset.private@restaurant.system')
    const verification = await verifyResetCodeThroughApi('nora.reset.private@restaurant.system', resetRequest.body.devResetCode ?? '')
    await resetPasswordThroughApi(verification.body.resetToken ?? '', 'NuevaClave123!')

    const publicUser = getMockUsersSnapshot().find((entry) => entry.id === createdUser.id)
    expect(JSON.stringify(recovery)).not.toContain(resetRequest.body.devResetCode)
    expect(recovery?.codeHash).toBeTruthy()
    expect(recovery?.codeSalt).toBeTruthy()
    expect(JSON.stringify(publicUser)).not.toMatch(/NuevaClave123|passwordHash|salt|resetToken|devResetCode/i)
    expectStorageNotToContain('NuevaClave123!')
  })

  it('rejects the old password and accepts the new password after reset', async () => {
    await createAuthUserThroughApi('nora.reset.login@restaurant.system')
    await completePasswordResetThroughApi('nora.reset.login@restaurant.system', 'NuevaClave123!')

    await expect(loginWithEmailAndPassword({
      email: 'nora.reset.login@restaurant.system',
      password: 'Temporal123',
    })).rejects.toThrow(/correo o contraseña incorrectos/i)

    const session = await loginWithEmailAndPassword({
      email: 'nora.reset.login@restaurant.system',
      password: 'NuevaClave123!',
    })

    expect(session.user.email).toBe('nora.reset.login@restaurant.system')
  })

  it('allows Diego Brito to recover a password without a preexisting private credential', async () => {
    expect(getMockCredentialsSnapshot().some((credential) => credential.userId === 'waiter-10')).toBe(false)

    await completePasswordResetThroughApi('diego.brito@restaurant.system', 'DiegoClave123!')

    const storedCredential = getMockCredentialsSnapshot().find((credential) => credential.userId === 'waiter-10')
    const session = await loginWithEmailAndPassword({
      email: 'diego.brito@restaurant.system',
      password: 'DiegoClave123!',
    })

    expect(storedCredential).toMatchObject({
      userId: 'waiter-10',
      email: 'diego.brito@restaurant.system',
    })
    expect(storedCredential?.passwordHash).toBeTruthy()
    expect(storedCredential?.salt).toBeTruthy()
    expect(session.user).toMatchObject({
      id: 'waiter-10',
      email: 'diego.brito@restaurant.system',
      role: 'waiter',
    })
  })

  it('keeps a blocked user blocked after password recovery', async () => {
    const createdUser = await createAuthUserThroughApi('nora.reset.blocked@restaurant.system', 'blocked')

    await completePasswordResetThroughApi('nora.reset.blocked@restaurant.system', 'NuevaClave123!')

    expect(getMockUsersSnapshot().find((entry) => entry.id === createdUser.id)?.status).toBe('blocked')
    await expect(loginWithEmailAndPassword({
      email: 'nora.reset.blocked@restaurant.system',
      password: 'NuevaClave123!',
    })).rejects.toThrow(/tu cuenta está bloqueada/i)
  })

  it('keeps an inactive user inactive after password recovery', async () => {
    const createdUser = await createAuthUserThroughApi('nora.reset.inactive@restaurant.system', 'inactive')

    await completePasswordResetThroughApi('nora.reset.inactive@restaurant.system', 'NuevaClave123!')

    expect(getMockUsersSnapshot().find((entry) => entry.id === createdUser.id)?.status).toBe('inactive')
    await expect(loginWithEmailAndPassword({
      email: 'nora.reset.inactive@restaurant.system',
      password: 'NuevaClave123!',
    })).rejects.toThrow(/tu cuenta está inactiva/i)
  })

  it('does not submit duplicate recovery requests while the first one is pending', async () => {
    const user = userEvent.setup()
    let resetRequests = 0

    server.use(
      http.post('/api/auth/forgot-password', async () => {
        resetRequests += 1
        await delay(80)
        return HttpResponse.json({ message: PASSWORD_RESET_MESSAGES.genericRequest }, { status: 202 })
      }),
    )

    renderLogin()
    await user.click(screen.getByRole('button', { name: /recuperar contraseña/i }))
    const dialog = screen.getByRole('dialog', { name: /recuperar contraseña/i })
    await user.type(within(dialog).getByLabelText('Correo electrónico'), 'admin@restaurant.system')
    const sendButton = within(dialog).getByRole('button', { name: /enviar código/i })
    await user.click(sendButton)
    await user.click(sendButton)

    expect(await within(dialog).findByText(PASSWORD_RESET_MESSAGES.genericRequest)).toBeInTheDocument()
    expect(resetRequests).toBe(1)
  })
})