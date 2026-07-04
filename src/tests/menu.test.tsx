import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse, delay } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { deleteMenuItem } from '../features/menu/api/menu-api'
import { useCreateMenuItem, useMenuItems } from '../features/menu/hooks/useMenu'
import type { CreateMenuItemPayload, MenuCategory, MenuItem, MenuStats } from '../features/menu/types/menu-types'
import { getMockMenuCategoriesSnapshot, getMockMenuItemsSnapshot, reloadMockMenuData, resetMockMenuData } from '../mocks/menu-handlers'
import { resetMockUsersData } from '../mocks/handlers'
import { server } from '../mocks/server'
import AppRoutes from '../routes/AppRoutes'
import { useAuthStore } from '../store/auth-store'
import type { UserRole } from '../types/auth'

const menuImageDataUrl = 'data:image/png;base64,bWVudS1pbWFnZS1ieXRlcw=='
const updatedMenuImageDataUrl = 'data:image/webp;base64,bWVudS11cGRhdGVkLWJ5dGVz'
const operationalMenuRoles: UserRole[] = ['receptionist', 'waiter', 'cook', 'cashier']

const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  })

const renderMenuPage = (role: UserRole = 'admin', initialPath = '/menu') => {
  useAuthStore.setState({
    session: {
      accessToken: `test-token-menu-${role}`,
      rememberMe: false,
      user: {
        id: `${role}-menu`,
        fullName: 'Menu User',
        email: `${role}.menu@restaurant.system`,
        role,
      },
    },
  })

  return render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter initialEntries={[initialPath]}>
        <AppRoutes />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

const waitForMenuPage = async () => {
  expect(await screen.findByRole('heading', { name: /gesti.n del men./i })).toBeInTheDocument()
}

const baseItemPayload = (overrides: Partial<CreateMenuItemPayload> = {}): CreateMenuItemPayload => ({
  name: `Plato prueba ${Date.now()}`,
  description: 'Descripción suficiente para validar el plato de prueba.',
  categoryId: 'cat-entradas',
  price: 875,
  preparationTimeMinutes: 18,
  status: 'active',
  availability: 'available',
  featured: false,
  allergens: [],
  dietaryTags: [],
  ...overrides,
})

const createMenuItemThroughApi = async (overrides: Partial<CreateMenuItemPayload> = {}) => {
  const response = await fetch(new URL('/api/menu/items', window.location.origin), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(baseItemPayload(overrides)),
  })

  return {
    response,
    body: await response.json() as MenuItem,
  }
}

const createCategoryThroughApi = async (name: string) => {
  const response = await fetch(new URL('/api/menu/categories', window.location.origin), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name,
      description: 'Categoría temporal de prueba',
      status: 'active',
    }),
  })

  return {
    response,
    body: await response.json() as MenuCategory,
  }
}

function QueryInvalidationProbe() {
  const listQuery = useMenuItems({
    page: 1,
    pageSize: 10,
    sortBy: 'createdAt',
    sortDirection: 'desc',
  })
  const createMutation = useCreateMenuItem()

  return (
    <div>
      <p>Total consultado: {listQuery.data?.totalItems ?? 0}</p>
      <button
        type="button"
        onClick={() => {
          void createMutation.mutateAsync(baseItemPayload({ name: 'Probe de invalidacion' }))
        }}
      >
        Crear probe
      </button>
    </div>
  )
}

describe('menu management', () => {
  beforeEach(async () => {
    server.resetHandlers()
    await resetMockUsersData()
    await resetMockMenuData()
    useAuthStore.setState({ session: null })
    window.localStorage.clear()
    vi.useRealTimers()
    vi.clearAllMocks()
  })

  it('allows admin access with full controls', async () => {
    renderMenuPage('admin')

    await waitForMenuPage()

    expect(screen.getByRole('button', { name: /nuevo plato/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /administrar categor/i })).toBeInTheDocument()
    expect(await screen.findAllByRole('button', { name: /editar/i })).not.toHaveLength(0)
  })

  it('allows manager access in read-only mode', async () => {
    renderMenuPage('manager')

    await waitForMenuPage()

    expect(screen.queryByRole('button', { name: /nuevo plato/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /administrar categor/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /editar/i })).not.toBeInTheDocument()
    expect(await screen.findAllByRole('button', { name: /ver/i })).not.toHaveLength(0)
  })

  it.each(operationalMenuRoles)('denies menu access to %s role', async (role) => {
    renderMenuPage(role)

    expect(await screen.findByRole('heading', { name: /acceso denegado/i })).toBeInTheDocument()
  })

  it('seeds the initial categories', async () => {
    const response = await fetch(new URL('/api/menu/categories', window.location.origin))
    const body = await response.json() as MenuCategory[]

    expect(response.status).toBe(200)
    expect(body).toHaveLength(6)
    expect(body.map((category) => category.name)).toEqual([
      'Entradas',
      'Platos principales',
      'Pastas y arroces',
      'Bebidas',
      'Postres',
      'Especialidades',
    ])
  })

  it('creates a category', async () => {
    const { response, body } = await createCategoryThroughApi('Brunch')

    expect(response.status).toBe(201)
    expect(body.name).toBe('Brunch')
    expect(getMockMenuCategoriesSnapshot().some((category) => category.name === 'Brunch')).toBe(true)
  })

  it('prevents duplicate category names', async () => {
    const response = await fetch(new URL('/api/menu/categories', window.location.origin), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: ' entradas ', description: 'Duplicada', status: 'active' }),
    })
    const body = await response.json() as { message: string }

    expect(response.status).toBe(409)
    expect(body.message).toMatch(/ya existe una categoría/i)
  })

  it('edits a category', async () => {
    const response = await fetch(new URL('/api/menu/categories/cat-bebidas', window.location.origin), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Bebidas frías', description: 'Jugos y bebidas de temporada', status: 'active' }),
    })
    const body = await response.json() as MenuCategory

    expect(response.status).toBe(200)
    expect(body.name).toBe('Bebidas frías')
  })

  it('activates and deactivates a category', async () => {
    const response = await fetch(new URL('/api/menu/categories/cat-bebidas/status', window.location.origin), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'inactive' }),
    })
    const body = await response.json() as MenuCategory

    expect(response.status).toBe(200)
    expect(body.status).toBe('inactive')
  })

  it('reorders categories', async () => {
    const orderedIds = getMockMenuCategoriesSnapshot().map((category) => category.id).reverse()
    const response = await fetch(new URL('/api/menu/categories/reorder', window.location.origin), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderedIds }),
    })
    const body = await response.json() as MenuCategory[]

    expect(response.status).toBe(200)
    expect(body[0]?.id).toBe('cat-especialidades')
    expect(body[0]?.displayOrder).toBe(1)

    await reloadMockMenuData()

    expect(getMockMenuCategoriesSnapshot()[0]?.id).toBe('cat-especialidades')
  })

  it('does not delete a category with dishes', async () => {
    const response = await fetch(new URL('/api/menu/categories/cat-entradas', window.location.origin), { method: 'DELETE' })
    const body = await response.json() as { message: string }

    expect(response.status).toBe(409)
    expect(body.message).toBe('No puedes eliminar una categoría que contiene platos. Mueve o elimina sus platos primero.')
  })

  it('deletes an empty category', async () => {
    const { body } = await createCategoryThroughApi('Vinos')
    const response = await fetch(new URL(`/api/menu/categories/${body.id}`, window.location.origin), { method: 'DELETE' })

    expect(response.status).toBe(204)
    expect(getMockMenuCategoriesSnapshot().some((category) => category.id === body.id)).toBe(false)
  })

  it('persists categories after repository reload', async () => {
    const { body } = await createCategoryThroughApi('Menú infantil')

    await reloadMockMenuData()

    expect(getMockMenuCategoriesSnapshot().some((category) => category.id === body.id)).toBe(true)
  })

  it('rejects creating dishes in inactive categories', async () => {
    const response = await fetch(new URL('/api/menu/items', window.location.origin), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(baseItemPayload({ categoryId: 'cat-especialidades' })),
    })
    const body = await response.json() as { message: string }

    expect(response.status).toBe(400)
    expect(body.message).toMatch(/categoría activa/i)
  })

  it('returns a paginated menu listing', async () => {
    const response = await fetch(new URL('/api/menu/items?page=1&pageSize=10&sortBy=createdAt&sortDirection=desc', window.location.origin))
    const body = await response.json() as { items: MenuItem[]; totalItems: number; totalPages: number }

    expect(response.status).toBe(200)
    expect(body.items).toHaveLength(10)
    expect(body.totalItems).toBe(24)
    expect(body.totalPages).toBe(3)
  })

  it('searches dishes by name, description and category without accents', async () => {
    const response = await fetch(new URL('/api/menu/items?page=1&pageSize=10&search=mofongo&sortBy=name&sortDirection=asc', window.location.origin))
    const body = await response.json() as { items: MenuItem[] }

    expect(body.items.some((item) => item.name === 'Mofongo de camarones')).toBe(true)
  })

  it('filters dishes by category', async () => {
    const response = await fetch(new URL('/api/menu/items?page=1&pageSize=20&categoryId=cat-bebidas&sortBy=name&sortDirection=asc', window.location.origin))
    const body = await response.json() as { items: MenuItem[]; totalItems: number }

    expect(body.totalItems).toBe(4)
    expect(body.items.every((item) => item.categoryId === 'cat-bebidas')).toBe(true)
  })

  it('filters dishes by status', async () => {
    const response = await fetch(new URL('/api/menu/items?page=1&pageSize=20&status=inactive&sortBy=name&sortDirection=asc', window.location.origin))
    const body = await response.json() as { items: MenuItem[] }

    expect(body.items.length).toBeGreaterThan(0)
    expect(body.items.every((item) => item.status === 'inactive')).toBe(true)
  })

  it('filters dishes by availability', async () => {
    const response = await fetch(new URL('/api/menu/items?page=1&pageSize=20&availability=unavailable&sortBy=name&sortDirection=asc', window.location.origin))
    const body = await response.json() as { items: MenuItem[] }

    expect(body.items.length).toBeGreaterThan(0)
    expect(body.items.every((item) => item.availability === 'unavailable')).toBe(true)
  })

  it('filters featured dishes', async () => {
    const response = await fetch(new URL('/api/menu/items?page=1&pageSize=20&featured=true&sortBy=name&sortDirection=asc', window.location.origin))
    const body = await response.json() as { items: MenuItem[] }

    expect(body.items.length).toBeGreaterThan(0)
    expect(body.items.every((item) => item.featured)).toBe(true)
  })

  it('sorts dishes by price', async () => {
    const response = await fetch(new URL('/api/menu/items?page=1&pageSize=5&sortBy=price&sortDirection=asc', window.location.origin))
    const body = await response.json() as { items: MenuItem[] }

    expect(body.items[0]?.price).toBeLessThanOrEqual(body.items[1]?.price ?? Number.POSITIVE_INFINITY)
  })

  it('creates a dish', async () => {
    const { response, body } = await createMenuItemThroughApi({ name: 'Crema de auyama' })

    expect(response.status).toBe(201)
    expect(body.name).toBe('Crema de auyama')
    expect(getMockMenuItemsSnapshot().some((item) => item.id === body.id)).toBe(true)
  })

  it('validates dish price', async () => {
    const response = await fetch(new URL('/api/menu/items', window.location.origin), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(baseItemPayload({ price: 0 })),
    })
    const body = await response.json() as { message: string }

    expect(response.status).toBe(400)
    expect(body.message).toMatch(/precio/i)
  })

  it('validates preparation time', async () => {
    const response = await fetch(new URL('/api/menu/items', window.location.origin), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(baseItemPayload({ preparationTimeMinutes: 181 })),
    })
    const body = await response.json() as { message: string }

    expect(response.status).toBe(400)
    expect(body.message).toMatch(/180 minutos/i)
  })

  it('validates dish category', async () => {
    const response = await fetch(new URL('/api/menu/items', window.location.origin), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(baseItemPayload({ categoryId: 'missing-category' })),
    })

    expect(response.status).toBe(400)
  })

  it('validates image persistence format', async () => {
    const response = await fetch(new URL('/api/menu/items', window.location.origin), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(baseItemPayload({ imageUrl: 'blob:http://localhost/menu-image' })),
    })
    const body = await response.json() as { message: string }

    expect(response.status).toBe(400)
    expect(body.message).toMatch(/Data URL/i)
  })

  it('persists image data urls', async () => {
    const { body } = await createMenuItemThroughApi({ name: 'Tartar tropical', imageUrl: menuImageDataUrl })

    await reloadMockMenuData()

    expect(getMockMenuItemsSnapshot().find((item) => item.id === body.id)?.imageUrl).toBe(menuImageDataUrl)
  })

  it('does not persist blob urls when editing', async () => {
    const item = getMockMenuItemsSnapshot().find((entry) => entry.id === 'item-pollo-plancha')
    expect(item).toBeDefined()

    const response = await fetch(new URL('/api/menu/items/item-pollo-plancha', window.location.origin), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...item, imageUrl: 'blob:http://localhost/transient' }),
    })

    expect(response.status).toBe(400)
  })

  it('edits a dish', async () => {
    const item = getMockMenuItemsSnapshot().find((entry) => entry.id === 'item-pollo-plancha')
    expect(item).toBeDefined()

    const response = await fetch(new URL('/api/menu/items/item-pollo-plancha', window.location.origin), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...item, price: 1040, imageUrl: updatedMenuImageDataUrl }),
    })
    const body = await response.json() as MenuItem

    expect(response.status).toBe(200)
    expect(body.price).toBe(1040)
    expect(body.imageUrl).toBe(updatedMenuImageDataUrl)
  })

  it('changes availability', async () => {
    const response = await fetch(new URL('/api/menu/items/item-pollo-plancha/availability', window.location.origin), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ availability: 'unavailable' }),
    })
    const body = await response.json() as MenuItem

    expect(response.status).toBe(200)
    expect(body.availability).toBe('unavailable')
  })

  it('deactivates without changing availability', async () => {
    await fetch(new URL('/api/menu/items/item-pollo-plancha/availability', window.location.origin), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ availability: 'unavailable' }),
    })
    const response = await fetch(new URL('/api/menu/items/item-pollo-plancha/status', window.location.origin), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'inactive' }),
    })
    const body = await response.json() as MenuItem

    expect(body.status).toBe('inactive')
    expect(body.availability).toBe('unavailable')
  })

  it('toggles featured without changing availability', async () => {
    await fetch(new URL('/api/menu/items/item-pollo-plancha/availability', window.location.origin), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ availability: 'unavailable' }),
    })
    const response = await fetch(new URL('/api/menu/items/item-pollo-plancha/featured', window.location.origin), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ featured: true }),
    })
    const body = await response.json() as MenuItem

    expect(body.featured).toBe(true)
    expect(body.availability).toBe('unavailable')
  })

  it('does not delete dishes with active orders', async () => {
    const response = await fetch(new URL('/api/menu/items/item-chivo-guisado', window.location.origin), { method: 'DELETE' })
    const body = await response.json() as { message: string }

    expect(response.status).toBe(409)
    expect(body.message).toBe('Este plato está asociado a pedidos activos. Finaliza los pedidos o desactiva el plato antes de eliminarlo.')
  })

  it('deletes allowed dishes', async () => {
    const response = await fetch(new URL('/api/menu/items/item-sorbete-mango', window.location.origin), { method: 'DELETE' })

    expect(response.status).toBe(204)
    expect(getMockMenuItemsSnapshot().some((item) => item.id === 'item-sorbete-mango')).toBe(false)
  })

  it('does not parse JSON for successful 204 dish delete responses', async () => {
    await expect(deleteMenuItem('item-sorbete-mango')).resolves.toBeUndefined()
  })

  it('updates stats after deleting a dish', async () => {
    const beforeResponse = await fetch(new URL('/api/menu/stats', window.location.origin))
    const before = await beforeResponse.json() as MenuStats

    await fetch(new URL('/api/menu/items/item-sorbete-mango', window.location.origin), { method: 'DELETE' })

    const afterResponse = await fetch(new URL('/api/menu/stats', window.location.origin))
    const after = await afterResponse.json() as MenuStats

    expect(after.totalItems).toBe(before.totalItems - 1)
  })

  it('persists dishes after repository reload', async () => {
    const { body } = await createMenuItemThroughApi({ name: 'Ravioles de temporada', imageUrl: menuImageDataUrl })

    await reloadMockMenuData()

    const storedItem = getMockMenuItemsSnapshot().find((item) => item.id === body.id)
    expect(storedItem?.name).toBe('Ravioles de temporada')
    expect(storedItem?.imageUrl).toBe(menuImageDataUrl)
  })

  it('renders menu listing and statistics', async () => {
    renderMenuPage()

    await waitForMenuPage()

    expect(await screen.findAllByText(/Chivo guisado/i)).not.toHaveLength(0)
    expect(screen.getByLabelText('Estadísticas de menú')).toHaveTextContent('24')
  })

  it('searches and filters from the UI', async () => {
    const user = userEvent.setup()
    renderMenuPage()

    await waitForMenuPage()
    await user.type(screen.getByLabelText(/^buscar$/i), 'mofongo')

    expect(await screen.findAllByText(/Mofongo de camarones/i)).not.toHaveLength(0)
    await user.selectOptions(screen.getByLabelText('Disponibilidad'), 'unavailable')

    expect(await screen.findByText(/sin resultados/i)).toBeInTheDocument()
  })

  it('invalidates menu queries after creating a dish', async () => {
    const user = userEvent.setup()
    let listRequests = 0

    server.use(
      http.get('/api/menu/items', ({ request }) => {
        const url = new URL(request.url)
        const pageSize = Number(url.searchParams.get('pageSize') ?? 10)
        if (pageSize === 10) listRequests += 1
        const items = getMockMenuItemsSnapshot().slice(0, pageSize)
        return HttpResponse.json({
          items,
          page: 1,
          pageSize,
          totalItems: getMockMenuItemsSnapshot().length,
          totalPages: Math.ceil(getMockMenuItemsSnapshot().length / pageSize),
        })
      }),
    )

    render(
      <QueryClientProvider client={createQueryClient()}>
        <QueryInvalidationProbe />
      </QueryClientProvider>,
    )

    expect(await screen.findByText(/total consultado: 24/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /crear probe/i }))

    await waitFor(() => expect(listRequests).toBeGreaterThan(1))
  })

  it('shows details drawer with fallback image', async () => {
    const user = userEvent.setup()
    renderMenuPage()

    await waitForMenuPage()
    await user.type(screen.getByLabelText(/^buscar$/i), 'Pollo a la plancha')
    expect(await screen.findAllByText(/Pollo a la plancha/i)).not.toHaveLength(0)
    await user.click((await screen.findAllByRole('button', { name: /ver pollo a la plancha/i }))[0])

    const dialog = await screen.findByRole('dialog', { name: /pollo a la plancha/i })
    expect(within(dialog).getByText(/puré de yuca/i)).toBeInTheDocument()
    expect(dialog.querySelector('img')).not.toBeInTheDocument()
  })

  it('closes the details drawer with Escape', async () => {
    const user = userEvent.setup()
    renderMenuPage()

    await waitForMenuPage()
    await user.click((await screen.findAllByRole('button', { name: /ver pollo a la plancha/i }))[0])
    expect(await screen.findByRole('dialog', { name: /pollo a la plancha/i })).toBeInTheDocument()
    await user.keyboard('{Escape}')

    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: /pollo a la plancha/i })).not.toBeInTheDocument()
    })
  })

  it('shows empty state', async () => {
    server.use(
      http.get('/api/menu/items', () => HttpResponse.json({ items: [], page: 1, pageSize: 10, totalItems: 0, totalPages: 0 })),
    )

    renderMenuPage()

    expect(await screen.findByText(/aún no hay platos/i)).toBeInTheDocument()
  })

  it('shows error state and retries', async () => {
    const user = userEvent.setup()
    let attempts = 0

    server.use(
      http.get('/api/menu/items', ({ request }) => {
        const url = new URL(request.url)
        const pageSize = Number(url.searchParams.get('pageSize') ?? 10)
        if (pageSize === 10) {
          attempts += 1
          if (attempts === 1) return HttpResponse.json({ message: 'Fallo inicial' }, { status: 500 })
        }

        return HttpResponse.json({
          items: getMockMenuItemsSnapshot().slice(0, pageSize),
          page: 1,
          pageSize,
          totalItems: getMockMenuItemsSnapshot().length,
          totalPages: Math.ceil(getMockMenuItemsSnapshot().length / pageSize),
        })
      }),
    )

    renderMenuPage()

    expect(await screen.findByRole('alert')).toHaveTextContent(/error al cargar/i)
    await user.click(screen.getByRole('button', { name: /reintentar consulta/i }))
    expect(await screen.findAllByText(/Chivo guisado/i)).not.toHaveLength(0)
  })

  it('renders the mobile card list', async () => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 })
    window.dispatchEvent(new Event('resize'))
    renderMenuPage()

    await waitForMenuPage()

    expect(await screen.findByLabelText('Listado móvil de platos')).toBeInTheDocument()
  })

  it('does not send duplicate DELETE requests from the confirmation dialog', async () => {
    const user = userEvent.setup()
    let deleteRequests = 0

    server.use(
      http.delete('/api/menu/items/:id', async ({ params }) => {
        if (params.id === 'item-sorbete-mango') deleteRequests += 1
        await delay(80)
        return new HttpResponse(null, { status: 204 })
      }),
    )

    renderMenuPage()

    await waitForMenuPage()
    await user.type(screen.getByLabelText(/^buscar$/i), 'Sorbete de mango')
    expect(await screen.findAllByText(/Sorbete de mango/i)).not.toHaveLength(0)
    await user.click((await screen.findAllByRole('button', { name: /eliminar sorbete de mango/i }))[0])
    const deleteButton = screen.getByRole('button', { name: /^eliminar$/i })
    await user.click(deleteButton)
    await user.click(deleteButton)

    expect(await screen.findByText(/plato eliminado correctamente/i)).toBeInTheDocument()
    expect(deleteRequests).toBe(1)
  })

  it('shows the active order message from UI delete guard', async () => {
    const user = userEvent.setup()
    renderMenuPage()

    await waitForMenuPage()
    await user.type(screen.getByLabelText(/^buscar$/i), 'Chivo guisado')
    expect(await screen.findAllByText(/Chivo guisado/i)).not.toHaveLength(0)
    await user.click((await screen.findAllByRole('button', { name: /eliminar chivo guisado/i }))[0])

    expect(await screen.findByText(/asociado a pedidos activos/i)).toBeInTheDocument()
  })

  it('restores focus after cancelling confirmation', async () => {
    const user = userEvent.setup()
    renderMenuPage()

    await waitForMenuPage()
    await user.type(screen.getByLabelText(/^buscar$/i), 'Sorbete de mango')
    const deleteControl = (await screen.findAllByRole('button', { name: /eliminar sorbete de mango/i }))[0]
    await user.click(deleteControl)
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /cancelar/i }))

    await waitFor(() => expect(deleteControl).toHaveFocus())
  })

  it('opens category administration and creates a category from the UI', async () => {
    const user = userEvent.setup()
    let postRequests = 0
    const handleRequestStart = ({ request }: { request: Request }) => {
      if (request.method === 'POST' && new URL(request.url).pathname === '/api/menu/categories') {
        postRequests += 1
      }
    }

    server.events.on('request:start', handleRequestStart)
    renderMenuPage()

    try {
      await waitForMenuPage()
      await user.click(screen.getByRole('button', { name: /administrar categor/i }))
      const dialog = await screen.findByRole('dialog', { name: /administrar categor/i })
      await user.type(within(dialog).getByLabelText('Nombre'), 'Tapas')
      await user.type(within(dialog).getByLabelText('Descripción'), 'Bocados pequeños para compartir')
      await user.click(within(dialog).getByRole('button', { name: /crear categoría/i }))

      expect(await screen.findByText(/categoría creada correctamente/i)).toBeInTheDocument()
      expect(screen.queryByText(/network error/i)).not.toBeInTheDocument()
      expect(postRequests).toBe(1)
      expect(getMockMenuCategoriesSnapshot().some((category) => category.name === 'Tapas')).toBe(true)
    } finally {
      server.events.removeListener('request:start', handleRequestStart)
    }
  })

  it('supports accessible category reordering with keyboard', async () => {
    const user = userEvent.setup()
    renderMenuPage()

    await waitForMenuPage()
    await user.click(screen.getByRole('button', { name: /administrar categor/i }))
    const dialog = await screen.findByRole('dialog', { name: /administrar categor/i })
    const moveButton = within(dialog).getByRole('button', { name: /subir platos principales/i })
    moveButton.focus()
    await user.keyboard('{Enter}')

    expect(await screen.findByText(/orden de categorías actualizado/i)).toBeInTheDocument()
    expect(getMockMenuCategoriesSnapshot()[0]?.id).toBe('cat-principales')
  })

  it('shows specific API messages when category delete fails', async () => {
    const user = userEvent.setup()
    const { body: category } = await createCategoryThroughApi('Panadería')

    server.use(
      http.delete('/api/menu/categories/:id', ({ params }) => {
        if (params.id === category.id) {
          return HttpResponse.json({ message: 'Mensaje específico de API para categoría.' }, { status: 409 })
        }

        return new HttpResponse(null, { status: 204 })
      }),
    )

    renderMenuPage()

    await waitForMenuPage()
    await user.click(screen.getByRole('button', { name: /administrar categor/i }))
    const dialog = await screen.findByRole('dialog', { name: /administrar categor/i })
    await user.click(within(dialog).getByRole('button', { name: /eliminar panadería/i }))
    await user.click(screen.getByRole('button', { name: /^eliminar$/i }))

    expect(await screen.findByText('Mensaje específico de API para categoría.')).toBeInTheDocument()
    expect(screen.queryByText(/network error/i)).not.toBeInTheDocument()
  })

  it('renders Spanish menu copy with accents', async () => {
    const user = userEvent.setup()
    renderMenuPage()

    await waitForMenuPage()

    expect(screen.getByRole('heading', { name: 'Gestión del menú' })).toBeInTheDocument()
    expect(screen.getByLabelText('Estadísticas de menú')).toHaveTextContent('Categorías activas')
    await user.click(screen.getByRole('button', { name: /administrar categorías/i }))
    const dialog = await screen.findByRole('dialog', { name: /administrar categorías/i })

    expect(within(dialog).getByText('Categorías')).toBeInTheDocument()
    expect(within(dialog).getByText('Nueva categoría')).toBeInTheDocument()
    expect(within(dialog).getByLabelText('Descripción')).toBeInTheDocument()
  })

  it('keeps managers from category administration actions', async () => {
    renderMenuPage('manager')

    await waitForMenuPage()

    expect(screen.queryByRole('button', { name: /administrar categor/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /eliminar/i })).not.toBeInTheDocument()
  })
})
