import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { CreateOrderPayload, RestaurantOrder } from '../features/orders/types/order-types'
import { resetMockMenuData } from '../mocks/menu-handlers'
import { getMockOrdersSnapshot, reloadMockOrdersData, resetMockOrdersData } from '../mocks/orders-handlers'
import { resetMockTablesData } from '../mocks/tables-handlers'
import { resetMockUsersData } from '../mocks/handlers'
import AppRoutes from '../routes/AppRoutes'
import { useAuthStore } from '../store/auth-store'
import type { UserRole } from '../types/auth'

const createQueryClient = () => new QueryClient({
  defaultOptions: {
    queries: { retry: false, gcTime: 0 },
    mutations: { retry: false },
  },
})

const renderOrdersPage = (role: UserRole = 'admin') => {
  const id = role === 'waiter' ? 'waiter-1' : `${role}-orders`
  useAuthStore.setState({
    session: {
      accessToken: `test-token-orders-${role}`,
      rememberMe: false,
      user: {
        id,
        fullName: 'Orders User',
        email: `${role}.orders@restaurant.system`,
        role,
      },
    },
  })

  return render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter initialEntries={['/pedidos']}>
        <AppRoutes />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

const apiUrl = (path: string) => new URL(path, window.location.origin)

const basePayload = (overrides: Partial<CreateOrderPayload> = {}): CreateOrderPayload => ({
  tableId: 'table-m-02',
  waiterId: 'waiter-1',
  guestName: 'Cliente de prueba',
  notes: 'Pedido automatizado',
  items: [{ menuItemId: 'item-pollo-plancha', quantity: 2, notes: 'Sin salsa' }],
  ...overrides,
})

const createOrderThroughApi = async (overrides: Partial<CreateOrderPayload> = {}) => {
  const response = await fetch(apiUrl('/api/orders'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(basePayload(overrides)),
  })
  const body = await response.json() as RestaurantOrder | { message: string }
  return { response, body }
}

describe('orders management', () => {
  beforeEach(async () => {
    await resetMockUsersData()
    await resetMockMenuData()
    await resetMockTablesData()
    await resetMockOrdersData()
    useAuthStore.setState({ session: null })
    window.localStorage.clear()
    vi.useRealTimers()
    vi.clearAllMocks()
  })

  it('allows admin to access the real orders module', async () => {
    renderOrdersPage('admin')
    expect(await screen.findByRole('heading', { name: /gesti.n de pedidos/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /nuevo pedido/i })).toBeInTheDocument()
  })

  it('allows waiter to access orders', async () => {
    renderOrdersPage('waiter')
    expect(await screen.findByRole('heading', { name: /gesti.n de pedidos/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /nuevo pedido/i })).toBeInTheDocument()
  })

  it.each<UserRole>(['manager', 'receptionist', 'cook', 'cashier'])('denies orders access to %s', async (role) => {
    renderOrdersPage(role)
    expect(await screen.findByRole('heading', { name: /acceso denegado/i })).toBeInTheDocument()
  })

  it('seeds initial orders and preserves them after reload', async () => {
    const response = await fetch(apiUrl('/api/orders?sortBy=updatedAt&sortDirection=desc'))
    const body = await response.json() as { items: RestaurantOrder[]; totalItems: number }

    expect(response.status).toBe(200)
    expect(body.totalItems).toBe(4)
    expect(body.items.some((order) => order.code === 'ORD-1001')).toBe(true)

    await reloadMockOrdersData()
    expect(getMockOrdersSnapshot()).toHaveLength(4)
  })

  it('creates a draft order for an occupied table', async () => {
    const { response, body } = await createOrderThroughApi()
    expect(response.status).toBe(201)
    expect('status' in body && body.status).toBe('draft')
    expect('total' in body && body.total).toBe(1960)
    expect(getMockOrdersSnapshot()).toHaveLength(5)
  })

  it('rejects orders for tables that are not occupied', async () => {
    const { response, body } = await createOrderThroughApi({ tableId: 'table-m-01' })
    expect(response.status).toBe(400)
    expect('message' in body && body.message).toMatch(/mesas ocupadas/i)
  })

  it('rejects unavailable menu items', async () => {
    const { response, body } = await createOrderThroughApi({
      items: [{ menuItemId: 'item-cerdo-horneado', quantity: 1 }],
    })
    expect(response.status).toBe(400)
    expect('message' in body && body.message).toMatch(/no est. disponible/i)
  })

  it('updates active table and menu references when an order opens and closes', async () => {
    const readReferences = async () => {
      const tableResponse = await fetch(apiUrl('/api/tables/table-m-02'))
      const menuResponse = await fetch(apiUrl('/api/menu/items/item-pollo-plancha'))
      const table = await tableResponse.json() as { activeOrderReferences: number }
      const item = await menuResponse.json() as { activeOrderReferences: number }
      return { table: table.activeOrderReferences, item: item.activeOrderReferences }
    }

    expect(await readReferences()).toEqual({ table: 2, item: 0 })

    const created = await createOrderThroughApi()
    expect(created.response.status).toBe(201)
    const order = created.body as RestaurantOrder
    expect(await readReferences()).toEqual({ table: 3, item: 1 })

    const cancelled = await fetch(apiUrl(`/api/orders/${order.id}/status`), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'cancelled', actorUserId: 'admin-1' }),
    })
    expect(cancelled.status).toBe(200)
    expect(await readReferences()).toEqual({ table: 2, item: 0 })
  })

  it('only allows editing while the order is a draft', async () => {
    const created = await createOrderThroughApi()
    const order = created.body as RestaurantOrder

    const editResponse = await fetch(apiUrl(`/api/orders/${order.id}`), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(basePayload({ guestName: 'Cliente actualizado' })),
    })
    expect(editResponse.status).toBe(200)

    const sentResponse = await fetch(apiUrl(`/api/orders/${order.id}/status`), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'sent', actorUserId: 'waiter-1' }),
    })
    expect(sentResponse.status).toBe(200)

    const blockedEdit = await fetch(apiUrl(`/api/orders/${order.id}`), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(basePayload({ guestName: 'No debe guardar' })),
    })
    expect(blockedEdit.status).toBe(409)
  })

  it('enforces the configured status transition flow', async () => {
    const created = await createOrderThroughApi()
    const order = created.body as RestaurantOrder

    const invalid = await fetch(apiUrl(`/api/orders/${order.id}/status`), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'ready' }),
    })
    expect(invalid.status).toBe(409)

    for (const status of ['sent', 'preparing', 'ready', 'served'] as const) {
      const response = await fetch(apiUrl(`/api/orders/${order.id}/status`), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, actorUserId: 'admin-1' }),
      })
      expect(response.status).toBe(200)
    }

    expect(getMockOrdersSnapshot().find((entry) => entry.id === order.id)?.status).toBe('served')
  })
})
