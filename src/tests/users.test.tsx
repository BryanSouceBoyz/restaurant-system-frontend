import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse, delay } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { getMockCredentialsSnapshot, getMockUsersSnapshot, reloadMockUsersData, resetMockUsersData } from '../mocks/handlers'
import type { User, UserStatus } from '../features/users/types/user-types'
import { server } from '../mocks/server'
import AppRoutes from '../routes/AppRoutes'
import { deleteUser } from '../features/users/api/users-api'
import { loginWithEmailAndPassword } from '../services/api/auth'
import { useAuthStore } from '../store/auth-store'
import type { UserRole } from '../types/auth'

vi.mock('../mocks/browser', () => ({
  worker: {
    start: vi.fn().mockResolvedValue(undefined),
  },
}))

interface RenderOptions {
  role?: UserRole
  id?: string
  fullName?: string
  email?: string
}

const avatarDataUrl = 'data:image/png;base64,ZXhhbXBsZS1hdmF0YXI='
const updatedAvatarDataUrl = 'data:image/png;base64,YXZhdGFyLWFjdHVhbGl6YWRv'
const uploadedAvatarDataUrl = 'data:image/png;base64,YXZhdGFyLWJ5dGVz'

const createAvatarFile = () => new File(['avatar-bytes'], 'avatar.png', { type: 'image/png' })

const getImagesBySrc = (src: string) =>
  Array.from(document.querySelectorAll<HTMLImageElement>('img')).filter((image) => image.getAttribute('src') === src)

const renderUsersPage = ({
  role = 'admin',
  id = 'admin-1',
  fullName = 'Ana Morales',
  email = 'admin@restaurant.system',
}: RenderOptions = {}) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  })

  useAuthStore.setState({
    session: {
      accessToken: `test-token-${id}`,
      rememberMe: false,
      user: { id, fullName, email, role },
    },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/usuarios']}>
        <AppRoutes />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

const waitForUsersPage = async () => {
  expect(await screen.findByRole('heading', { name: /gestión de usuarios/i })).toBeInTheDocument()
}

const clickFirstButton = async (name: RegExp | string) => {
  const buttons = await screen.findAllByRole('button', { name })
  await userEvent.click(buttons[0])
}

const fillValidUserForm = async () => {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('Nombres'), 'Lucia')
  await user.type(screen.getByLabelText('Apellidos'), 'Peralta')
  await user.type(screen.getByLabelText('Correo electrónico'), 'lucia.peralta@restaurant.system')
  await user.type(screen.getByLabelText('Teléfono'), '+1 809 555 0199')
  const dialog = screen.getByRole('dialog')
  await user.selectOptions(within(dialog).getByLabelText('Rol'), 'receptionist')
  await user.selectOptions(within(dialog).getByLabelText('Estado'), 'active')
  await user.type(screen.getByLabelText('Contraseña temporal'), 'Temporal123')
  await user.type(screen.getByLabelText('Confirmar contraseña'), 'Temporal123')
}

const createMockUserThroughApi = async (
  email: string,
  role: UserRole = 'cashier',
  status: UserStatus = 'active',
  photoUrl?: string,
) => {
  const response = await fetch(new URL('/api/users', window.location.origin), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      firstName: 'Nora',
      lastName: 'Valdez',
      email,
      phone: '+1 809 555 0177',
      role,
      status,
      photoUrl,
      temporaryPassword: 'Temporal123',
    }),
  })

  return await response.json() as User
}

describe('users management', () => {
  beforeEach(async () => {
    server.resetHandlers()
    await resetMockUsersData()
    useAuthStore.setState({ session: null })
    window.localStorage.clear()
    vi.useRealTimers()
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.clearAllMocks()
  })

  it('starts MSW in development mock mode', async () => {
    vi.stubEnv('VITE_USE_MOCK_API', 'true')
    const { enableMocking } = await import('../mocks/enable-mocking')
    const { worker } = await import('../mocks/browser')

    await expect(enableMocking()).resolves.toBe(true)
    expect(vi.mocked(worker.start)).toHaveBeenCalledWith({
      serviceWorker: {
        url: '/mockServiceWorker.js',
      },
      onUnhandledRequest: expect.any(Function),
    })

    vi.unstubAllEnvs()
    vi.mocked(worker.start).mockClear()
  })

  it('GET /api/users returns mock users', async () => {
    const response = await fetch(new URL('/api/users?page=1&pageSize=10&sortBy=createdAt&sortDirection=desc', window.location.origin))
    const body = await response.json() as { items: unknown[]; totalItems: number }

    expect(response.status).toBe(200)
    expect(body.items.length).toBeGreaterThan(0)
    expect(body.totalItems).toBeGreaterThan(0)
  })

  it('POST /api/users creates a user without storing the password', async () => {
    const response = await fetch(new URL('/api/users', window.location.origin), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        firstName: 'Nora',
        lastName: 'Valdez',
        email: 'nora.valdez@restaurant.system',
        phone: '+1 809 555 0177',
        role: 'cashier',
        status: 'active',
        temporaryPassword: 'Temporal123',
      }),
    })
    const body = await response.json() as { email: string }
    const storedUser = getMockUsersSnapshot().find((user) => user.email === 'nora.valdez@restaurant.system')

    expect(response.status).toBe(201)
    expect(body.email).toBe('nora.valdez@restaurant.system')
    expect(storedUser).toBeDefined()
    expect(JSON.stringify(storedUser)).not.toContain('Temporal123')
    const storedCredential = getMockCredentialsSnapshot().find((credential) => credential.userId === storedUser?.id)
    expect(storedCredential).toMatchObject({
      userId: storedUser?.id,
      email: 'nora.valdez@restaurant.system',
    })
    expect(storedCredential?.passwordHash).toBeTruthy()
    expect(storedCredential?.salt).toBeTruthy()
    expect(JSON.stringify(storedCredential)).not.toContain('Temporal123')
  })

  it('allows a created active user to sign in with the temporary password', async () => {
    await createMockUserThroughApi('nora.login@restaurant.system', 'manager')

    const session = await loginWithEmailAndPassword({
      email: 'nora.login@restaurant.system',
      password: 'Temporal123',
    })

    expect(session.user.email).toBe('nora.login@restaurant.system')
    expect(session.user.role).toBe('manager')
    expect(session.user.fullName).toBe('Nora Valdez')
  })

  it('seeds the mock repository only when it is empty', async () => {
    const createdUser = await createMockUserThroughApi('nora.seed@restaurant.system', 'manager')

    await reloadMockUsersData()

    const users = getMockUsersSnapshot()
    expect(users).toHaveLength(37)
    expect(users.some((user) => user.id === createdUser.id)).toBe(true)
  })

  it('persists created users and private credentials after repository reload', async () => {
    const createdUser = await createMockUserThroughApi('nora.persisted@restaurant.system', 'manager')

    await reloadMockUsersData()

    const storedUser = getMockUsersSnapshot().find((user) => user.id === createdUser.id)
    const storedCredential = getMockCredentialsSnapshot().find((credential) => credential.userId === createdUser.id)
    const session = await loginWithEmailAndPassword({
      email: 'nora.persisted@restaurant.system',
      password: 'Temporal123',
    })

    expect(storedUser).toBeDefined()
    expect(JSON.stringify(storedUser)).not.toMatch(/temporaryPassword|passwordHash|salt|Temporal123/i)
    expect(storedCredential).toMatchObject({
      userId: createdUser.id,
      email: 'nora.persisted@restaurant.system',
    })
    expect(storedCredential?.passwordHash).toBeTruthy()
    expect(storedCredential?.salt).toBeTruthy()
    expect(JSON.stringify(storedCredential)).not.toContain('Temporal123')
    expect(session.user.email).toBe('nora.persisted@restaurant.system')
  })

  it('persists a created user photo after repository reload', async () => {
    const createdUser = await createMockUserThroughApi('nora.photo@restaurant.system', 'cashier', 'active', avatarDataUrl)

    await reloadMockUsersData()

    const storedUser = getMockUsersSnapshot().find((user) => user.id === createdUser.id)
    expect(storedUser?.photoUrl).toBe(avatarDataUrl)
    expect(JSON.stringify(storedUser)).not.toContain('blob:')
  })

  it('stores uploaded form photos as data urls instead of object urls', async () => {
    const user = userEvent.setup()
    renderUsersPage()

    await waitForUsersPage()
    await user.click(screen.getByRole('button', { name: /nuevo usuario/i }))
    await fillValidUserForm()
    await user.upload(screen.getByLabelText('Foto opcional'), createAvatarFile())

    await waitFor(() => {
      const preview = screen.getByAltText('Vista previa de la foto del usuario')
      expect(preview).toHaveAttribute('src', uploadedAvatarDataUrl)
    })

    await user.click(screen.getByRole('button', { name: /crear usuario/i }))
    expect(await screen.findByText(/usuario creado correctamente/i)).toBeInTheDocument()

    const storedUser = getMockUsersSnapshot().find((entry) => entry.email === 'lucia.peralta@restaurant.system')
    expect(storedUser?.photoUrl).toBe(uploadedAvatarDataUrl)
    expect(storedUser?.photoUrl).not.toMatch(/^blob:/u)
  })

  it('persists edited user photos after repository reload', async () => {
    const createdUser = await createMockUserThroughApi('nora.photo-edit@restaurant.system', 'cashier', 'active', avatarDataUrl)

    await fetch(new URL(`/api/users/${createdUser.id}`, window.location.origin), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        photoUrl: updatedAvatarDataUrl,
        firstName: createdUser.firstName,
        lastName: createdUser.lastName,
        email: createdUser.email,
        phone: createdUser.phone,
        role: createdUser.role,
        status: createdUser.status,
      }),
    })
    await reloadMockUsersData()

    const storedUser = getMockUsersSnapshot().find((user) => user.id === createdUser.id)
    expect(storedUser?.photoUrl).toBe(updatedAvatarDataUrl)
    expect(JSON.stringify(storedUser)).not.toContain(avatarDataUrl)
  })

  it('renders persisted photos in the table and details drawer after repository reload', async () => {
    const user = userEvent.setup()
    await createMockUserThroughApi('nora.avatar-ui@restaurant.system', 'cashier', 'active', avatarDataUrl)
    await reloadMockUsersData()
    renderUsersPage()

    await waitForUsersPage()
    await user.type(screen.getByLabelText('Buscar'), 'nora.avatar-ui')
    expect(await screen.findAllByText(/Nora Valdez/i)).not.toHaveLength(0)

    await waitFor(() => {
      expect(getImagesBySrc(avatarDataUrl).length).toBeGreaterThan(0)
    })

    await clickFirstButton(/ver nora/i)
    const detailsDrawer = await screen.findByRole('dialog', { name: /nora valdez/i })
    const drawerImages = Array.from(detailsDrawer.querySelectorAll<HTMLImageElement>('img'))

    expect(drawerImages.some((image) => image.getAttribute('src') === avatarDataUrl)).toBe(true)
  })

  it('removes persisted photos when a user is deleted', async () => {
    const createdUser = await createMockUserThroughApi('nora.photo-delete@restaurant.system', 'cashier', 'active', avatarDataUrl)

    const deleteResponse = await fetch(new URL(`/api/users/${createdUser.id}`, window.location.origin), {
      method: 'DELETE',
    })
    await reloadMockUsersData()

    expect(deleteResponse.status).toBe(204)
    expect(getMockUsersSnapshot().some((user) => user.id === createdUser.id)).toBe(false)
    expect(JSON.stringify(getMockUsersSnapshot())).not.toContain(avatarDataUrl)
  })

  it('uses initials fallback for users without a photo', async () => {
    const user = userEvent.setup()
    renderUsersPage()

    await waitForUsersPage()
    await user.type(screen.getByLabelText('Buscar'), 'admin@restaurant.system')
    expect(await screen.findAllByText(/Ana Morales/i)).not.toHaveLength(0)
    await clickFirstButton(/ver ana/i)

    const detailsDrawer = await screen.findByRole('dialog', { name: /ana morales/i })
    expect(detailsDrawer.querySelector('img')).not.toBeInTheDocument()
    expect(within(detailsDrawer).getByText('AM')).toBeInTheDocument()
  })

  it('persists edited users after repository reload', async () => {
    const createdUser = await createMockUserThroughApi('nora.persist-edit@restaurant.system', 'cashier')

    await fetch(new URL(`/api/users/${createdUser.id}`, window.location.origin), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        photoUrl: createdUser.photoUrl,
        firstName: 'Nora',
        lastName: 'Gerente',
        email: 'nora.persist-manager@restaurant.system',
        phone: '+1 809 555 0181',
        role: 'manager',
        status: 'active',
      }),
    })
    await reloadMockUsersData()

    const storedUser = getMockUsersSnapshot().find((user) => user.id === createdUser.id)
    const session = await loginWithEmailAndPassword({
      email: 'nora.persist-manager@restaurant.system',
      password: 'Temporal123',
    })

    expect(storedUser).toMatchObject({
      firstName: 'Nora',
      lastName: 'Gerente',
      email: 'nora.persist-manager@restaurant.system',
      role: 'manager',
    })
    expect(session.user.role).toBe('manager')
  })

  it('persists blocked status after repository reload', async () => {
    const createdUser = await createMockUserThroughApi('nora.persist-blocked@restaurant.system', 'cashier')

    await fetch(new URL(`/api/users/${createdUser.id}/status`, window.location.origin), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'blocked' }),
    })
    await reloadMockUsersData()

    expect(getMockUsersSnapshot().find((user) => user.id === createdUser.id)?.status).toBe('blocked')
    await expect(loginWithEmailAndPassword({
      email: 'nora.persist-blocked@restaurant.system',
      password: 'Temporal123',
    })).rejects.toThrow(/tu cuenta est[aá] bloqueada/i)
  })

  it('persists deleted users and does not restore their credentials', async () => {
    const createdUser = await createMockUserThroughApi('nora.persist-delete@restaurant.system', 'cashier')

    const deleteResponse = await fetch(new URL(`/api/users/${createdUser.id}`, window.location.origin), {
      method: 'DELETE',
    })
    await reloadMockUsersData()

    expect(deleteResponse.status).toBe(204)
    expect(getMockUsersSnapshot().some((user) => user.id === createdUser.id)).toBe(false)
    expect(getMockCredentialsSnapshot().some((credential) => credential.userId === createdUser.id)).toBe(false)
    await expect(loginWithEmailAndPassword({
      email: 'nora.persist-delete@restaurant.system',
      password: 'Temporal123',
    })).rejects.toThrow(/correo o contrase/i)
  })

  it('resets the mock repository to a deterministic test state', async () => {
    await createMockUserThroughApi('nora.reset@restaurant.system', 'manager')
    await reloadMockUsersData()

    expect(getMockUsersSnapshot()).toHaveLength(37)

    await resetMockUsersData()

    expect(getMockUsersSnapshot()).toHaveLength(36)
    expect(getMockUsersSnapshot().some((user) => user.email === 'nora.reset@restaurant.system')).toBe(false)
    expect(getMockCredentialsSnapshot().some((credential) => credential.email === 'nora.reset@restaurant.system')).toBe(false)
  })

  it('syncs edited email and role with mock authentication', async () => {
    const createdUser = await createMockUserThroughApi('nora.edit@restaurant.system', 'cashier')

    const updateResponse = await fetch(new URL(`/api/users/${createdUser.id}`, window.location.origin), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        photoUrl: createdUser.photoUrl,
        firstName: createdUser.firstName,
        lastName: createdUser.lastName,
        email: 'nora.manager@restaurant.system',
        phone: createdUser.phone,
        role: 'manager',
        status: 'active',
      }),
    })

    await expect(loginWithEmailAndPassword({
      email: 'nora.edit@restaurant.system',
      password: 'Temporal123',
    })).rejects.toThrow(/correo o contraseña/i)

    const session = await loginWithEmailAndPassword({
      email: 'nora.manager@restaurant.system',
      password: 'Temporal123',
    })

    expect(updateResponse.status).toBe(200)
    expect(session.user.email).toBe('nora.manager@restaurant.system')
    expect(session.user.role).toBe('manager')
  })

  it('denies login when a created user is inactive', async () => {
    await createMockUserThroughApi('nora.inactive@restaurant.system', 'cashier', 'inactive')

    await expect(loginWithEmailAndPassword({
      email: 'nora.inactive@restaurant.system',
      password: 'Temporal123',
    })).rejects.toThrow(/tu cuenta está inactiva/i)
  })

  it('denies login when a created user is blocked', async () => {
    const createdUser = await createMockUserThroughApi('nora.blocked@restaurant.system', 'cashier')

    await fetch(new URL(`/api/users/${createdUser.id}/status`, window.location.origin), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'blocked' }),
    })

    await expect(loginWithEmailAndPassword({
      email: 'nora.blocked@restaurant.system',
      password: 'Temporal123',
    })).rejects.toThrow(/tu cuenta está bloqueada/i)
  })

  it('allows a reactivated user to sign in again', async () => {
    const createdUser = await createMockUserThroughApi('nora.reactivated@restaurant.system', 'cashier', 'inactive')

    await expect(loginWithEmailAndPassword({
      email: 'nora.reactivated@restaurant.system',
      password: 'Temporal123',
    })).rejects.toThrow(/tu cuenta está inactiva/i)

    const statusResponse = await fetch(new URL(`/api/users/${createdUser.id}/status`, window.location.origin), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'active' }),
    })
    const session = await loginWithEmailAndPassword({
      email: 'nora.reactivated@restaurant.system',
      password: 'Temporal123',
    })

    expect(statusResponse.status).toBe(200)
    expect(session.user.email).toBe('nora.reactivated@restaurant.system')
  })

  it('removes mock credentials when a created user is deleted', async () => {
    const createdUser = await createMockUserThroughApi('nora.deleted@restaurant.system', 'cashier')

    const deleteResponse = await fetch(new URL(`/api/users/${createdUser.id}`, window.location.origin), {
      method: 'DELETE',
    })

    await expect(loginWithEmailAndPassword({
      email: 'nora.deleted@restaurant.system',
      password: 'Temporal123',
    })).rejects.toThrow(/correo o contraseña/i)

    expect(deleteResponse.status).toBe(204)
    expect(getMockCredentialsSnapshot().some((credential) => credential.userId === createdUser.id)).toBe(false)
  })

  it('allows deleting an active manager without operations', async () => {
    const deleteResponse = await fetch(new URL('/api/users/manager-2', window.location.origin), {
      method: 'DELETE',
    })

    expect(deleteResponse.status).toBe(204)
    expect(getMockUsersSnapshot().some((user) => user.id === 'manager-2')).toBe(false)
  })

  it('does not parse JSON for successful 204 delete responses', async () => {
    await expect(deleteUser('manager-2')).resolves.toBeUndefined()
  })

  it('prevents deleting the authenticated user through the mock API', async () => {
    const deleteResponse = await fetch(new URL('/api/users/admin-1', window.location.origin), {
      method: 'DELETE',
      headers: { Authorization: 'Bearer test-token-admin-1' },
    })
    const body = await deleteResponse.json() as { message: string }

    expect(deleteResponse.status).toBe(409)
    expect(body.message).toBe('No puedes eliminar tu propia cuenta.')
  })

  it('prevents deleting the last active administrator through the mock API', async () => {
    const deleteResponse = await fetch(new URL('/api/users/admin-1', window.location.origin), {
      method: 'DELETE',
      headers: { Authorization: 'Bearer test-token-admin-2' },
    })
    const body = await deleteResponse.json() as { message: string }

    expect(deleteResponse.status).toBe(409)
    expect(body.message).toBe('No puedes eliminar al último administrador activo del sistema.')
  })

  it('prevents deleting users with active operations through the mock API', async () => {
    const deleteResponse = await fetch(new URL('/api/users/manager-1', window.location.origin), {
      method: 'DELETE',
    })
    const body = await deleteResponse.json() as { message: string }

    expect(deleteResponse.status).toBe(409)
    expect(body.message).toBe('Este usuario tiene operaciones activas. Finalízalas o reasígnalas antes de eliminarlo.')
  })

  it('renders the users listing', async () => {
    renderUsersPage()

    await waitForUsersPage()
    expect(await screen.findAllByText(/Diego Brito/i)).not.toHaveLength(0)
    expect(screen.getByRole('button', { name: /nuevo usuario/i })).toBeInTheDocument()
  })

  it('renders non-zero user statistics', async () => {
    renderUsersPage()

    await waitForUsersPage()
    const stats = await screen.findByLabelText('Estadísticas de usuarios')

    expect(within(stats).getByText('36')).toBeInTheDocument()
    expect(within(stats).getByText('22')).toBeInTheDocument()
  })

  it('shows the loading state', async () => {
    server.use(
      http.get('/api/users', async () => {
        await delay(120)
        return HttpResponse.json({ items: [], page: 1, pageSize: 10, totalItems: 0, totalPages: 0 })
      }),
    )

    renderUsersPage()

    expect(screen.getByLabelText('Cargando usuarios')).toBeInTheDocument()
  })

  it('shows the error state', async () => {
    server.use(
      http.get('/api/users', () => HttpResponse.json({ message: 'Error de prueba' }, { status: 500 })),
    )

    renderUsersPage()

    expect(await screen.findByRole('alert')).toHaveTextContent(/error al cargar/i)
    expect(screen.getByRole('button', { name: /reintentar consulta/i })).toBeInTheDocument()
  })

  it('retry button executes a new users query', async () => {
    const user = userEvent.setup()
    let listAttempts = 0

    server.use(
      http.get('/api/users', ({ request }) => {
        const url = new URL(request.url)
        const pageSize = Number(url.searchParams.get('pageSize') ?? 10)

        if (pageSize === 10) {
          listAttempts += 1
          if (listAttempts === 1) {
            return HttpResponse.json({ message: 'Fallo inicial' }, { status: 500 })
          }
        }

        return HttpResponse.json({
          items: getMockUsersSnapshot().slice(0, pageSize),
          page: 1,
          pageSize,
          totalItems: getMockUsersSnapshot().length,
          totalPages: Math.ceil(getMockUsersSnapshot().length / pageSize),
        })
      }),
    )

    renderUsersPage()

    expect(await screen.findByRole('alert')).toHaveTextContent(/error al cargar/i)
    await user.click(screen.getByRole('button', { name: /reintentar consulta/i }))

    expect(await screen.findAllByText(/Ana Morales/i)).not.toHaveLength(0)
    expect(listAttempts).toBeGreaterThan(1)
  })

  it('searches by name, email, and phone', async () => {
    const user = userEvent.setup()
    renderUsersPage()

    await waitForUsersPage()
    await user.type(screen.getByLabelText('Buscar'), 'camila.reyes')

    expect(await screen.findAllByText(/Camila Reyes/i)).not.toHaveLength(0)
  })

  it('debounces the search input', async () => {
    const user = userEvent.setup()
    renderUsersPage()

    await waitForUsersPage()
    expect(screen.queryByText(/Camila Reyes/i)).not.toBeInTheDocument()

    await user.type(screen.getByLabelText('Buscar'), 'Camila')

    expect(screen.queryByText(/Camila Reyes/i)).not.toBeInTheDocument()
    expect(await screen.findAllByText(/Camila Reyes/i)).not.toHaveLength(0)
  })

  it('filters by role', async () => {
    const user = userEvent.setup()
    renderUsersPage()

    await waitForUsersPage()
    await user.selectOptions(screen.getByLabelText('Rol'), 'manager')

    expect(await screen.findAllByText(/Camila Reyes/i)).not.toHaveLength(0)
    expect(screen.getByText(/1 filtro activo/i)).toBeInTheDocument()
  })

  it('filters by status', async () => {
    const user = userEvent.setup()
    renderUsersPage()

    await waitForUsersPage()
    await user.selectOptions(screen.getByLabelText('Estado'), 'blocked')

    expect(await screen.findAllByText(/Samuel Estévez/i)).not.toHaveLength(0)
  })

  it('clears filters', async () => {
    const user = userEvent.setup()
    renderUsersPage()

    await waitForUsersPage()
    const searchInput = screen.getByLabelText('Buscar') as HTMLInputElement
    await user.type(searchInput, 'Camila')
    expect(await screen.findAllByText(/Camila Reyes/i)).not.toHaveLength(0)

    await user.click(screen.getByRole('button', { name: /limpiar filtros/i }))

    await waitFor(() => {
      expect(searchInput.value).toBe('')
    })
  })

  it('paginates users', async () => {
    const user = userEvent.setup()
    renderUsersPage()

    await waitForUsersPage()
    expect(await screen.findByRole('navigation', { name: /paginación de usuarios/i })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /página siguiente/i }))

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /ir a página 2/i })).toHaveAttribute('aria-current', 'page')
    })
  })

  it('creates a valid user', async () => {
    const user = userEvent.setup()
    renderUsersPage()

    await waitForUsersPage()
    await user.click(screen.getByRole('button', { name: /nuevo usuario/i }))
    await fillValidUserForm()
    await user.click(screen.getByRole('button', { name: /crear usuario/i }))

    expect(await screen.findByText(/usuario creado correctamente/i)).toBeInTheDocument()
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    expect(await screen.findAllByText(/Lucia Peralta/i)).not.toHaveLength(0)
  })

  it('keeps the form open when the create API returns an error message', async () => {
    const user = userEvent.setup()

    server.use(
      http.post('/api/users', () => HttpResponse.json({ message: 'Correo usado en prueba.' }, { status: 409 })),
    )

    renderUsersPage()

    await waitForUsersPage()
    await user.click(screen.getByRole('button', { name: /nuevo usuario/i }))
    await fillValidUserForm()
    await user.click(screen.getByRole('button', { name: /crear usuario/i }))

    expect(await screen.findByText(/correo usado en prueba/i)).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('invalidates the users listing after creating a user', async () => {
    const user = userEvent.setup()
    let listRequests = 0

    server.use(
      http.get('/api/users', ({ request }) => {
        const url = new URL(request.url)
        const pageSize = Number(url.searchParams.get('pageSize') ?? 10)
        if (pageSize === 10) listRequests += 1

        return HttpResponse.json({
          items: getMockUsersSnapshot().slice(0, pageSize),
          page: 1,
          pageSize,
          totalItems: getMockUsersSnapshot().length,
          totalPages: Math.ceil(getMockUsersSnapshot().length / pageSize),
        })
      }),
    )

    renderUsersPage()

    await waitForUsersPage()
    await user.click(screen.getByRole('button', { name: /nuevo usuario/i }))
    await fillValidUserForm()
    await user.click(screen.getByRole('button', { name: /crear usuario/i }))

    expect(await screen.findByText(/usuario creado correctamente/i)).toBeInTheDocument()
    await waitFor(() => {
      expect(listRequests).toBeGreaterThan(1)
    })
  })

  it('shows form validation errors', async () => {
    const user = userEvent.setup()
    renderUsersPage()

    await waitForUsersPage()
    await user.click(screen.getByRole('button', { name: /nuevo usuario/i }))
    await user.click(screen.getByRole('button', { name: /crear usuario/i }))

    expect(await screen.findByText(/ingresa los nombres/i)).toBeInTheDocument()
    expect(screen.getByText(/ingresa los apellidos/i)).toBeInTheDocument()
  })

  it('blocks duplicate email creation', async () => {
    const user = userEvent.setup()
    renderUsersPage()

    await waitForUsersPage()
    await user.click(screen.getByRole('button', { name: /nuevo usuario/i }))
    await user.type(screen.getByLabelText('Nombres'), 'Ana')
    await user.type(screen.getByLabelText('Apellidos'), 'Duplicada')
    await user.type(screen.getByLabelText('Correo electrónico'), 'admin@restaurant.system')
    await user.type(screen.getByLabelText('Teléfono'), '+1 809 555 0188')
    await user.type(screen.getByLabelText('Contraseña temporal'), 'Temporal123')
    await user.type(screen.getByLabelText('Confirmar contraseña'), 'Temporal123')
    await user.click(screen.getByRole('button', { name: /crear usuario/i }))

    expect(await screen.findByText(/este correo ya está registrado/i)).toBeInTheDocument()
  })

  it('edits a user', async () => {
    const user = userEvent.setup()
    renderUsersPage()

    await waitForUsersPage()
    await user.type(screen.getByLabelText('Buscar'), 'Camila')
    expect(await screen.findAllByText(/Camila Reyes/i)).not.toHaveLength(0)
    await clickFirstButton(/editar camila reyes/i)
    const phoneInput = screen.getByLabelText('Teléfono')
    await user.clear(phoneInput)
    await user.type(phoneInput, '+1 809 555 0999')
    await user.click(screen.getByRole('button', { name: /guardar cambios/i }))

    expect(await screen.findByText(/usuario actualizado correctamente/i)).toBeInTheDocument()
  })

  it('activates an inactive user', async () => {
    const user = userEvent.setup()
    renderUsersPage()

    await waitForUsersPage()
    await user.type(screen.getByLabelText('Buscar'), 'Alba')
    expect(await screen.findAllByText(/Alba Tejada/i)).not.toHaveLength(0)
    await clickFirstButton(/activar alba tejada/i)
    await user.click(screen.getByRole('button', { name: /confirmar/i }))

    expect(await screen.findByText(/estado actualizado correctamente/i)).toBeInTheDocument()
  })

  it('blocks an active user', async () => {
    const user = userEvent.setup()
    renderUsersPage()

    await waitForUsersPage()
    await user.type(screen.getByLabelText('Buscar'), 'Diego')
    expect(await screen.findAllByText(/Diego Brito/i)).not.toHaveLength(0)
    await clickFirstButton(/bloquear diego brito/i)
    await user.click(screen.getByRole('button', { name: /confirmar/i }))

    expect(await screen.findByText(/estado actualizado correctamente/i)).toBeInTheDocument()
  })

  it('unblocks a blocked user', async () => {
    const user = userEvent.setup()
    renderUsersPage()

    await waitForUsersPage()
    await user.type(screen.getByLabelText('Buscar'), 'Samuel')
    expect(await screen.findAllByText(/Samuel Estévez/i)).not.toHaveLength(0)
    await clickFirstButton(/desbloquear samuel estévez/i)
    await user.click(screen.getByRole('button', { name: /confirmar/i }))

    expect(await screen.findByText(/estado actualizado correctamente/i)).toBeInTheDocument()
  })

  it('deletes a user', async () => {
    const user = userEvent.setup()
    renderUsersPage()

    await waitForUsersPage()
    await user.type(screen.getByLabelText('Buscar'), 'Claudia')
    expect(await screen.findAllByText(/Claudia Báez/i)).not.toHaveLength(0)
    await clickFirstButton(/eliminar claudia báez/i)
    await user.click(screen.getByRole('button', { name: /^eliminar$/i }))

    expect(await screen.findByText(/usuario eliminado correctamente/i)).toBeInTheDocument()
  })

  it('does not send duplicate DELETE requests from the confirmation dialog', async () => {
    const user = userEvent.setup()
    let deleteRequests = 0

    server.use(
      http.delete('/api/users/:id', ({ params }) => {
        if (params.id === 'waiter-9') deleteRequests += 1
        return new HttpResponse(null, { status: 204 })
      }),
    )

    renderUsersPage()

    await waitForUsersPage()
    await user.type(screen.getByLabelText('Buscar'), 'Claudia')
    expect(await screen.findAllByText(/Claudia Báez/i)).not.toHaveLength(0)
    await clickFirstButton(/eliminar claudia báez/i)
    await user.click(screen.getByRole('button', { name: /^eliminar$/i }))

    expect(await screen.findByText(/usuario eliminado correctamente/i)).toBeInTheDocument()
    expect(deleteRequests).toBe(1)
  })

  it('shows the API message when delete fails', async () => {
    const user = userEvent.setup()

    server.use(
      http.delete('/api/users/:id', () => HttpResponse.json(
        { message: 'Este usuario tiene operaciones activas. Finalízalas o reasígnalas antes de eliminarlo.' },
        { status: 409 },
      )),
    )

    renderUsersPage()

    await waitForUsersPage()
    await user.type(screen.getByLabelText('Buscar'), 'Claudia')
    expect(await screen.findAllByText(/Claudia Báez/i)).not.toHaveLength(0)
    await clickFirstButton(/eliminar claudia báez/i)
    await user.click(screen.getByRole('button', { name: /^eliminar$/i }))

    expect(await screen.findByText(/finalízalas o reasígnalas/i)).toBeInTheDocument()
  })

  it('deletes a user from the details drawer', async () => {
    const user = userEvent.setup()
    renderUsersPage()

    await waitForUsersPage()
    await user.type(screen.getByLabelText('Buscar'), 'Claudia')
    expect(await screen.findAllByText(/Claudia Báez/i)).not.toHaveLength(0)
    await clickFirstButton(/ver claudia/i)

    const detailsDrawer = await screen.findByRole('dialog', { name: /claudia/i })
    await user.click(within(detailsDrawer).getByRole('button', { name: /eliminar claudia/i }))
    await user.click(screen.getByRole('button', { name: /^eliminar$/i }))

    expect(await screen.findByText(/usuario eliminado correctamente/i)).toBeInTheDocument()
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: /claudia/i })).not.toBeInTheDocument()
      expect(screen.queryByText(/Claudia Báez/i)).not.toBeInTheDocument()
    })
  })

  it('prevents deleting a user with active operations from the UI', async () => {
    const user = userEvent.setup()
    renderUsersPage()

    await waitForUsersPage()
    await user.type(screen.getByLabelText('Buscar'), 'Camila')
    expect(await screen.findAllByText(/Camila Reyes/i)).not.toHaveLength(0)
    await clickFirstButton(/eliminar camila reyes/i)

    expect(await screen.findByText(/finalízalas o reasígnalas/i)).toBeInTheDocument()
  })

  it('prevents deleting the current user', async () => {
    const user = userEvent.setup()
    renderUsersPage()

    await waitForUsersPage()
    await user.type(screen.getByLabelText('Buscar'), 'admin@restaurant.system')
    expect(await screen.findAllByText(/Ana Morales/i)).not.toHaveLength(0)
    await clickFirstButton(/eliminar ana morales/i)

    expect(await screen.findByText(/no puedes eliminar tu propia cuenta/i)).toBeInTheDocument()
  })

  it('prevents blocking the current user', async () => {
    const user = userEvent.setup()
    renderUsersPage()

    await waitForUsersPage()
    await user.type(screen.getByLabelText('Buscar'), 'admin@restaurant.system')
    expect(await screen.findAllByText(/Ana Morales/i)).not.toHaveLength(0)
    await clickFirstButton(/bloquear ana morales/i)

    expect(await screen.findByText(/no puedes aplicar esta acción sobre tu propio usuario/i)).toBeInTheDocument()
  })

  it('prevents deleting the last active admin from the UI', async () => {
    const user = userEvent.setup()
    renderUsersPage({ id: 'admin-2', fullName: 'Patricia Núñez', email: 'patricia.nunez@restaurant.system' })

    await waitForUsersPage()
    await user.type(screen.getByLabelText('Buscar'), 'Ana')
    expect(await screen.findAllByText(/Ana Morales/i)).not.toHaveLength(0)
    await clickFirstButton(/eliminar ana morales/i)

    expect(await screen.findByText(/no puedes eliminar al último administrador activo/i)).toBeInTheDocument()
  })

  it('protects the last active admin', async () => {
    const user = userEvent.setup()
    renderUsersPage({ id: 'admin-2', fullName: 'Patricia Núñez', email: 'patricia.nunez@restaurant.system' })

    await waitForUsersPage()
    await user.type(screen.getByLabelText('Buscar'), 'Ana')
    expect(await screen.findAllByText(/Ana Morales/i)).not.toHaveLength(0)
    await clickFirstButton(/bloquear ana morales/i)

    expect(await screen.findByText(/debe quedar al menos un administrador activo/i)).toBeInTheDocument()
  })

  it('enforces manager read-only permissions', async () => {
    renderUsersPage({ role: 'manager', id: 'manager-1', fullName: 'Camila Reyes', email: 'camila.reyes@restaurant.system' })

    await waitForUsersPage()
    expect(screen.queryByRole('button', { name: /nuevo usuario/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /editar/i })).not.toBeInTheDocument()
    expect(await screen.findAllByRole('button', { name: /ver/i })).not.toHaveLength(0)
  })

  it('denies access to restricted roles', async () => {
    renderUsersPage({ role: 'waiter', id: 'waiter-1', fullName: 'Luis Pérez', email: 'mesero@restaurant.system' })

    expect(await screen.findByRole('heading', { name: /acceso denegado/i })).toBeInTheDocument()
  })

  it('renders the mobile list structure', async () => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 })
    window.dispatchEvent(new Event('resize'))
    renderUsersPage()

    await waitForUsersPage()
    expect(await screen.findByLabelText('Listado móvil de usuarios')).toBeInTheDocument()
  })
})
