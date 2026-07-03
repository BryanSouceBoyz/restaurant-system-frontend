import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'

import { clearReadNotificationsForTests } from '../features/notifications/notifications-service'
import { NotificationsCenter } from '../layouts/NotificationsCenter'
import { resetMockUsersData } from '../mocks/handlers'
import AppRoutes from '../routes/AppRoutes'
import { useAuthStore } from '../store/auth-store'
import type { AuthSession, UserRole } from '../types/auth'

const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  })

const createSession = (role: UserRole = 'admin'): AuthSession => ({
  accessToken: `test-token-layout-${role}`,
  rememberMe: false,
  user: {
    id: `${role}-layout`,
    fullName: 'Layout User',
    email: `${role}.layout@restaurant.system`,
    role,
  },
})

const renderAppWithSession = (role: UserRole = 'admin', initialPath = '/dashboard') => {
  useAuthStore.setState({ session: createSession(role) })

  return render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter initialEntries={[initialPath]}>
        <AppRoutes />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

const getGlobalSearch = () => screen.getByRole('combobox', { name: /busqueda global|búsqueda global/i })

const typeSearch = async (query: string) => {
  const user = userEvent.setup()
  await user.clear(getGlobalSearch())
  await user.type(getGlobalSearch(), query)
  return user
}

const findSearchOption = async (name: RegExp) => {
  const listbox = await screen.findByRole('listbox')

  await waitFor(() => {
    expect(within(listbox).getByRole('option', { name })).toBeInTheDocument()
  })

  return within(listbox).getByRole('option', { name })
}

describe('application layout header', () => {
  beforeEach(async () => {
    await resetMockUsersData()
    useAuthStore.setState({ session: null })
    window.localStorage.clear()
    clearReadNotificationsForTests()
  })

  it('shows a route result when searching usuarios', async () => {
    renderAppWithSession('admin')

    await typeSearch('usuarios')

    expect(await findSearchOption(/usuarios/i)).toBeInTheDocument()
  })

  it('finds menu without accents', async () => {
    renderAppWithSession('admin')

    await typeSearch('menu')

    expect(await findSearchOption(/men/i)).toBeInTheDocument()
  })

  it('navigates with keyboard arrows and Enter', async () => {
    const user = userEvent.setup()
    renderAppWithSession('admin')

    await user.type(getGlobalSearch(), 'menu')
    await findSearchOption(/men/i)
    await user.keyboard('{ArrowDown}{Enter}')

    expect(await screen.findByRole('heading', { name: /men/i })).toBeInTheDocument()
  })

  it('closes search results with Escape and outside click', async () => {
    const user = userEvent.setup()
    renderAppWithSession('admin')

    await user.type(getGlobalSearch(), 'mesas')
    expect(await screen.findByRole('listbox')).toBeInTheDocument()
    await user.keyboard('{Escape}')

    await waitFor(() => {
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    })

    await user.clear(getGlobalSearch())
    await user.type(getGlobalSearch(), 'mesas')
    expect(await screen.findByRole('listbox')).toBeInTheDocument()
    await user.click(document.body)

    await waitFor(() => {
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    })
  })

  it('shows user results only to roles with user access', async () => {
    const { unmount } = renderAppWithSession('admin')

    await typeSearch('ana morales')

    let listbox = await screen.findByRole('listbox')
    await waitFor(() => {
      expect(within(listbox).getByRole('option', { name: /ana morales/i })).toBeInTheDocument()
    })

    unmount()
    useAuthStore.setState({ session: null })
    window.localStorage.clear()
    renderAppWithSession('waiter', '/pedidos')

    await typeSearch('ana morales')

    listbox = await screen.findByRole('listbox')
    expect(within(listbox).queryByRole('option', { name: /ana morales/i })).not.toBeInTheDocument()
    expect(within(listbox).getByText(/sin resultados/i)).toBeInTheDocument()
  })

  it('does not show unauthorized route results', async () => {
    renderAppWithSession('waiter', '/pedidos')

    await typeSearch('usuarios')

    const listbox = await screen.findByRole('listbox')
    expect(within(listbox).queryByRole('option', { name: /usuarios/i })).not.toBeInTheDocument()
    expect(within(listbox).getByText(/sin resultados/i)).toBeInTheDocument()
  })

  it('shows empty state when there are no search results', async () => {
    renderAppWithSession('admin')

    await typeSearch('resultado inexistente')

    const listbox = await screen.findByRole('listbox')
    expect(within(listbox).getByText(/sin resultados/i)).toBeInTheDocument()
  })

  it('opens notifications and updates the unread badge after reading one destination notification', async () => {
    const user = userEvent.setup()
    renderAppWithSession('admin')

    const bell = screen.getByRole('button', { name: /5 no le/i })
    await user.click(bell)

    expect(await screen.findByRole('region', { name: /centro de notificaciones/i })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /pedido pendiente en cocina/i }))

    expect(await screen.findByRole('heading', { name: /cocina/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /4 no le/i })).toBeInTheDocument()
  })

  it('marks all notifications as read and restores read state', async () => {
    const user = userEvent.setup()
    const { unmount } = renderAppWithSession('admin')

    await user.click(screen.getByRole('button', { name: /5 no le/i }))
    await user.click(screen.getByRole('button', { name: /marcar todas/i }))

    expect(screen.getByRole('button', { name: /^abrir notificaciones$/i })).toBeInTheDocument()

    unmount()
    renderAppWithSession('admin')

    expect(screen.getByRole('button', { name: /^abrir notificaciones$/i })).toBeInTheDocument()
  })

  it('closes notifications with Escape and outside click', async () => {
    const user = userEvent.setup()
    renderAppWithSession('admin')

    await user.click(screen.getByRole('button', { name: /5 no le/i }))
    expect(await screen.findByRole('region', { name: /centro de notificaciones/i })).toBeInTheDocument()
    await user.keyboard('{Escape}')

    await waitFor(() => {
      expect(screen.queryByRole('region', { name: /centro de notificaciones/i })).not.toBeInTheDocument()
    })

    await user.click(screen.getByRole('button', { name: /5 no le/i }))
    expect(await screen.findByRole('region', { name: /centro de notificaciones/i })).toBeInTheDocument()
    await user.click(document.body)

    await waitFor(() => {
      expect(screen.queryByRole('region', { name: /centro de notificaciones/i })).not.toBeInTheDocument()
    })
  })

  it('shows an empty notification state when no role notifications are available', async () => {
    const user = userEvent.setup()

    render(
      <MemoryRouter>
        <NotificationsCenter session={null} />
      </MemoryRouter>,
    )

    await user.click(screen.getByRole('button', { name: /^abrir notificaciones$/i }))

    expect(await screen.findByText(/no hay notificaciones/i)).toBeInTheDocument()
  })
})
