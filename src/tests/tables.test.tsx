import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { deleteTable } from '../features/tables/api/tables-api'
import type { CreateTablePayload, RestaurantTable, TableActivity, TableArea, TableStats } from '../features/tables/types/table-types'
import { getWaiterName } from '../features/tables/utils/table-utils'
import {
  getMockTableActivitySnapshot,
  getMockTableAreasSnapshot,
  getMockTablesSnapshot,
  reloadMockTablesData,
  resetMockTablesData,
} from '../mocks/tables-handlers'
import { resetMockUsersData } from '../mocks/handlers'
import { server } from '../mocks/server'
import AppRoutes from '../routes/AppRoutes'
import { useAuthStore } from '../store/auth-store'
import type { UserRole } from '../types/auth'

let payloadCounter = 0

const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  })

const renderTablesPage = (role: UserRole = 'admin', initialPath = '/mesas') => {
  useAuthStore.setState({
    session: {
      accessToken: `test-token-tables-${role}`,
      rememberMe: false,
      user: {
        id: `${role}-tables`,
        fullName: 'Tables User',
        email: `${role}.tables@restaurant.system`,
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

const waitForTablesPage = async () => {
  expect(await screen.findByRole('heading', { name: /gesti.n de mesas/i })).toBeInTheDocument()
}

const apiUrl = (path: string) => new URL(path, window.location.origin)

const futureIso = () => new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()

const baseTablePayload = (overrides: Partial<CreateTablePayload> = {}): CreateTablePayload => {
  payloadCounter += 1
  return {
    code: `QA-${payloadCounter}`,
    name: `Mesa QA ${payloadCounter}`,
    areaId: 'area-salon',
    capacity: 4,
    shape: 'square',
    status: 'available',
    notes: 'Mesa temporal para pruebas',
    ...overrides,
  }
}

const createTableThroughApi = async (overrides: Partial<CreateTablePayload> = {}) => {
  const response = await fetch(apiUrl('/api/tables'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(baseTablePayload(overrides)),
  })

  return {
    response,
    body: await response.json() as RestaurantTable,
  }
}

const createAreaThroughApi = async (name: string, status: TableArea['status'] = 'active') => {
  const response = await fetch(apiUrl('/api/tables/areas'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name,
      description: 'Área temporal de prueba',
      status,
    }),
  })

  return {
    response,
    body: await response.json() as TableArea,
  }
}

const reserveTableThroughApi = async (id: string, partySize = 2) => {
  const response = await fetch(apiUrl(`/api/tables/${id}/reserve`), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      guestName: 'Cliente Reserva',
      guestPhone: '+1 809 555 0900',
      partySize,
      scheduledAt: futureIso(),
      notes: 'Reserva de prueba',
    }),
  })

  return {
    response,
    body: await response.json() as RestaurantTable,
  }
}

const occupyTableThroughApi = async (id: string, partySize = 2, assignedWaiterId = 'waiter-1') => {
  const response = await fetch(apiUrl(`/api/tables/${id}/occupy`), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      partySize,
      assignedWaiterId,
      guestName: 'Cliente Ocupación',
    }),
  })

  return {
    response,
    body: await response.json() as RestaurantTable,
  }
}

describe('tables management', () => {
  beforeEach(async () => {
    payloadCounter = 0
    server.resetHandlers()
    await resetMockUsersData()
    await resetMockTablesData()
    useAuthStore.setState({ session: null })
    window.localStorage.clear()
    vi.useRealTimers()
    vi.clearAllMocks()
  })

  it('allows admin access with full controls', async () => {
    renderTablesPage('admin')

    await waitForTablesPage()

    expect(screen.getByRole('button', { name: /nueva mesa/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /administrar .reas/i })).toBeInTheDocument()
    expect(await screen.findAllByRole('button', { name: /editar/i })).not.toHaveLength(0)
    expect(await screen.findAllByRole('button', { name: /eliminar/i })).not.toHaveLength(0)
  })

  it('allows manager access without definitive delete controls', async () => {
    renderTablesPage('manager')

    await waitForTablesPage()

    expect(screen.getByRole('button', { name: /nueva mesa/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /administrar .reas/i })).toBeInTheDocument()
    expect(await screen.findAllByRole('button', { name: /editar/i })).not.toHaveLength(0)
    expect(screen.queryByRole('button', { name: /eliminar/i })).not.toBeInTheDocument()
  })

  it('allows receptionist operational reservation and seating controls only', async () => {
    renderTablesPage('receptionist')

    await waitForTablesPage()

    expect(screen.queryByRole('button', { name: /nueva mesa/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /administrar .reas/i })).not.toBeInTheDocument()
    expect(await screen.findByRole('button', { name: /reservar m-01/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /sentar clientes m-01/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /asignar mesero m-01/i })).toBeInTheDocument()
  })

  it('allows waiter limited operational controls', async () => {
    renderTablesPage('waiter')

    await waitForTablesPage()

    expect(screen.queryByRole('button', { name: /nueva mesa/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /reservar m-01/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /asignar mesero m-01/i })).not.toBeInTheDocument()
    expect(await screen.findByRole('button', { name: /sentar clientes m-01/i })).toBeInTheDocument()
  })

  it.each<UserRole>(['cook', 'cashier'])('denies tables access to %s role', async (role) => {
    renderTablesPage(role)

    expect(await screen.findByRole('heading', { name: /acceso denegado/i })).toBeInTheDocument()
  })

  it('seeds the initial areas', async () => {
    const response = await fetch(apiUrl('/api/tables/areas'))
    const body = await response.json() as TableArea[]

    expect(response.status).toBe(200)
    expect(body).toHaveLength(4)
    expect(body.map((area) => area.name)).toEqual(['Salón principal', 'Terraza', 'Área familiar', 'Área privada'])
  })

  it('seeds the initial tables', async () => {
    const response = await fetch(apiUrl('/api/tables?sortBy=displayOrder&sortDirection=asc'))
    const body = await response.json() as { items: RestaurantTable[]; totalItems: number }

    expect(response.status).toBe(200)
    expect(body.totalItems).toBe(18)
    expect(body.items.some((table) => table.code === 'M-01')).toBe(true)
    expect(body.items.some((table) => table.status === 'outOfService')).toBe(true)
  })

  it('does not duplicate seed after repository reload', async () => {
    await reloadMockTablesData()
    await reloadMockTablesData()

    expect(getMockTableAreasSnapshot()).toHaveLength(4)
    expect(getMockTablesSnapshot()).toHaveLength(18)
  })

  it('persists tables after repository reload', async () => {
    const { body } = await createTableThroughApi({ code: 'PX-11' })

    await reloadMockTablesData()

    expect(getMockTablesSnapshot().some((table) => table.id === body.id && table.code === 'PX-11')).toBe(true)
  })

  it('reloads the repository defensively without losing stores', async () => {
    await expect(reloadMockTablesData()).resolves.toBeUndefined()
    expect(getMockTableAreasSnapshot().length).toBeGreaterThan(0)
    expect(getMockTableActivitySnapshot().length).toBeGreaterThan(0)
  })

  it('creates an area', async () => {
    const { response, body } = await createAreaThroughApi('Patio norte')

    expect(response.status).toBe(201)
    expect(body.name).toBe('Patio norte')
    expect(getMockTableAreasSnapshot().some((area) => area.id === body.id)).toBe(true)
  })

  it('prevents duplicate area names without accents', async () => {
    const response = await fetch(apiUrl('/api/tables/areas'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: ' salon principal ', description: 'Duplicada', status: 'active' }),
    })
    const body = await response.json() as { message: string }

    expect(response.status).toBe(409)
    expect(body.message).toMatch(/ya existe un .rea/i)
  })

  it('edits an area', async () => {
    const response = await fetch(apiUrl('/api/tables/areas/area-terraza'), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Terraza cubierta', description: 'Zona exterior techada', status: 'active' }),
    })
    const body = await response.json() as TableArea

    expect(response.status).toBe(200)
    expect(body.name).toBe('Terraza cubierta')
  })

  it('activates an inactive empty area', async () => {
    const { body: area } = await createAreaThroughApi('Sala flexible', 'inactive')
    const response = await fetch(apiUrl(`/api/tables/areas/${area.id}/status`), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'active' }),
    })
    const body = await response.json() as TableArea

    expect(response.status).toBe(200)
    expect(body.status).toBe('active')
  })

  it('reorders areas', async () => {
    const orderedIds = getMockTableAreasSnapshot().map((area) => area.id).reverse()
    const response = await fetch(apiUrl('/api/tables/areas/reorder'), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderedIds }),
    })
    const body = await response.json() as TableArea[]

    expect(response.status).toBe(200)
    expect(body[0]?.id).toBe('area-privada')
    expect(body[0]?.displayOrder).toBe(1)
  })

  it('does not delete an area with tables', async () => {
    const response = await fetch(apiUrl('/api/tables/areas/area-salon'), { method: 'DELETE' })
    const body = await response.json() as { message: string }

    expect(response.status).toBe(409)
    expect(body.message).toBe('No puedes eliminar un área que contiene mesas. Mueve o elimina sus mesas primero.')
  })

  it('deletes an empty area', async () => {
    const { body } = await createAreaThroughApi('Sala efímera')
    const response = await fetch(apiUrl(`/api/tables/areas/${body.id}`), { method: 'DELETE' })

    expect(response.status).toBe(204)
    expect(getMockTableAreasSnapshot().some((area) => area.id === body.id)).toBe(false)
  })

  it('does not deactivate an area with occupied or reserved tables', async () => {
    const response = await fetch(apiUrl('/api/tables/areas/area-salon/status'), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'inactive' }),
    })
    const body = await response.json() as { message: string }

    expect(response.status).toBe(409)
    expect(body.message).toBe('No puedes desactivar un área con mesas ocupadas o reservadas.')
  })

  it('persists area order', async () => {
    const orderedIds = getMockTableAreasSnapshot().map((area) => area.id).reverse()
    await fetch(apiUrl('/api/tables/areas/reorder'), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderedIds }),
    })

    await reloadMockTablesData()

    expect(getMockTableAreasSnapshot()[0]?.id).toBe('area-privada')
  })

  it('creates a table', async () => {
    const { response, body } = await createTableThroughApi({ code: 'QA-NEW' })

    expect(response.status).toBe(201)
    expect(body.code).toBe('QA-NEW')
    expect(getMockTablesSnapshot().some((table) => table.id === body.id)).toBe(true)
  })

  it('prevents duplicate table codes', async () => {
    const response = await fetch(apiUrl('/api/tables'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(baseTablePayload({ code: ' m-01 ' })),
    })
    const body = await response.json() as { message: string }

    expect(response.status).toBe(400)
    expect(body.message).toMatch(/ya existe una mesa/i)
  })

  it('validates table capacity', async () => {
    const response = await fetch(apiUrl('/api/tables'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(baseTablePayload({ capacity: 21 })),
    })
    const body = await response.json() as { message: string }

    expect(response.status).toBe(400)
    expect(body.message).toMatch(/capacidad/i)
  })

  it('requires an active area when creating a table', async () => {
    const { body: area } = await createAreaThroughApi('Área pausada', 'inactive')
    const response = await fetch(apiUrl('/api/tables'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(baseTablePayload({ areaId: area.id })),
    })
    const body = await response.json() as { message: string }

    expect(response.status).toBe(400)
    expect(body.message).toMatch(/área activa/i)
  })

  it('edits a table', async () => {
    const table = getMockTablesSnapshot().find((entry) => entry.id === 'table-m-04')
    expect(table).toBeDefined()

    const response = await fetch(apiUrl('/api/tables/table-m-04'), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...table, name: 'Mesa central', capacity: 7, shape: 'rectangle' }),
    })
    const body = await response.json() as RestaurantTable

    expect(response.status).toBe(200)
    expect(body.name).toBe('Mesa central')
    expect(body.capacity).toBe(7)
  })

  it('does not reduce capacity below current party size', async () => {
    const table = getMockTablesSnapshot().find((entry) => entry.id === 'table-m-07')
    expect(table).toBeDefined()

    const response = await fetch(apiUrl('/api/tables/table-m-07'), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...table, capacity: 1 }),
    })
    const body = await response.json() as { message: string }

    expect(response.status).toBe(400)
    expect(body.message).toMatch(/grupo sentado/i)
  })

  it('deletes an allowed table with 204', async () => {
    const response = await fetch(apiUrl('/api/tables/table-m-08'), { method: 'DELETE' })

    expect(response.status).toBe(204)
    expect(getMockTablesSnapshot().some((table) => table.id === 'table-m-08')).toBe(false)
  })

  it('does not delete a table with active operations', async () => {
    const response = await fetch(apiUrl('/api/tables/table-m-02'), { method: 'DELETE' })
    const body = await response.json() as { message: string }

    expect(response.status).toBe(409)
    expect(body.message).toBe('No puedes eliminar una mesa con operaciones activas.')
  })

  it('does not parse JSON for successful 204 table delete responses', async () => {
    await expect(deleteTable('table-m-08')).resolves.toBeUndefined()
  })

  it('returns 404 for a repeated table delete instead of duplicating removal', async () => {
    await fetch(apiUrl('/api/tables/table-m-08'), { method: 'DELETE' })
    const response = await fetch(apiUrl('/api/tables/table-m-08'), { method: 'DELETE' })

    expect(response.status).toBe(404)
  })

  it('changes an available table to reserved', async () => {
    const { response, body } = await reserveTableThroughApi('table-m-01')

    expect(response.status).toBe(200)
    expect(body.status).toBe('reserved')
    expect(body.reservation?.guestName).toBe('Cliente Reserva')
  })

  it('changes an available table to occupied', async () => {
    const { response, body } = await occupyTableThroughApi('table-t-01')

    expect(response.status).toBe(200)
    expect(body.status).toBe('occupied')
    expect(body.currentPartySize).toBe(2)
  })

  it('changes a reserved table to occupied and clears reservation', async () => {
    const { response, body } = await occupyTableThroughApi('table-m-03', 4)

    expect(response.status).toBe(200)
    expect(body.status).toBe('occupied')
    expect(body.reservation).toBeUndefined()
  })

  it('cancels a reservation', async () => {
    const response = await fetch(apiUrl('/api/tables/table-m-03/cancel-reservation'), { method: 'POST' })
    const body = await response.json() as RestaurantTable

    expect(response.status).toBe(200)
    expect(body.status).toBe('available')
    expect(body.reservation).toBeUndefined()
  })

  it('sends an occupied table to cleaning', async () => {
    const response = await fetch(apiUrl('/api/tables/table-m-07/start-cleaning'), { method: 'POST' })
    const body = await response.json() as RestaurantTable

    expect(response.status).toBe(200)
    expect(body.status).toBe('cleaning')
    expect(body.currentPartySize).toBeUndefined()
  })

  it('finishes cleaning and returns a table to available', async () => {
    const response = await fetch(apiUrl('/api/tables/table-m-05/finish-cleaning'), { method: 'POST' })
    const body = await response.json() as RestaurantTable

    expect(response.status).toBe(200)
    expect(body.status).toBe('available')
    expect(body.cleaningStartedAt).toBeUndefined()
  })

  it('blocks occupying an out-of-service table', async () => {
    const response = await fetch(apiUrl('/api/tables/table-m-08/occupy'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ partySize: 2 }),
    })
    const body = await response.json() as { message: string }

    expect(response.status).toBe(409)
    expect(body.message).toMatch(/disponible o reservada/i)
  })

  it('rejects invalid status transitions', async () => {
    const response = await fetch(apiUrl('/api/tables/table-m-01/status'), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'cleaning' }),
    })
    const body = await response.json() as { message: string }

    expect(response.status).toBe(409)
    expect(body.message).toMatch(/transici.n/i)
  })

  it('blocks cleaning while active orders exist', async () => {
    const response = await fetch(apiUrl('/api/tables/table-m-02/start-cleaning'), { method: 'POST' })
    const body = await response.json() as { message: string }

    expect(response.status).toBe(409)
    expect(body.message).toMatch(/pedidos activos/i)
  })

  it('marks an available table out of service and reactivates it', async () => {
    const outResponse = await fetch(apiUrl('/api/tables/table-m-01/status'), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'outOfService' }),
    })
    const outBody = await outResponse.json() as RestaurantTable
    const activeResponse = await fetch(apiUrl('/api/tables/table-m-01/status'), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'available' }),
    })
    const activeBody = await activeResponse.json() as RestaurantTable

    expect(outBody.status).toBe('outOfService')
    expect(activeResponse.status).toBe(200)
    expect(activeBody.status).toBe('available')
  })

  it('validates reservation party size', async () => {
    const response = await fetch(apiUrl('/api/tables/table-m-01/reserve'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ guestName: 'Grupo grande', guestPhone: '+1 809 555 0900', partySize: 9, scheduledAt: futureIso() }),
    })
    const body = await response.json() as { message: string }

    expect(response.status).toBe(400)
    expect(body.message).toMatch(/admite hasta/i)
  })

  it('validates reservation future date', async () => {
    const response = await fetch(apiUrl('/api/tables/table-m-01/reserve'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ guestName: 'Ayer', guestPhone: '+1 809 555 0900', partySize: 2, scheduledAt: '2020-01-01T10:00:00.000Z' }),
    })
    const body = await response.json() as { message: string }

    expect(response.status).toBe(400)
    expect(body.message).toMatch(/fecha futura/i)
  })

  it('persists reservations after reload', async () => {
    await reserveTableThroughApi('table-m-01')
    await reloadMockTablesData()

    expect(getMockTablesSnapshot().find((table) => table.id === 'table-m-01')?.reservation?.guestName).toBe('Cliente Reserva')
  })

  it('validates occupation capacity', async () => {
    const response = await fetch(apiUrl('/api/tables/table-m-01/occupy'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ partySize: 8 }),
    })
    const body = await response.json() as { message: string }

    expect(response.status).toBe(400)
    expect(body.message).toMatch(/admite hasta/i)
  })

  it('assigns a waiter during occupation', async () => {
    const { body } = await occupyTableThroughApi('table-m-01', 2, 'waiter-2')

    expect(body.assignedWaiterId).toBe('waiter-2')
  })

  it('records occupiedAt when seating guests', async () => {
    const { body } = await occupyTableThroughApi('table-m-01')

    expect(body.occupiedAt).toBeTruthy()
  })

  it('updates stats after occupation', async () => {
    const beforeResponse = await fetch(apiUrl('/api/tables/stats'))
    const before = await beforeResponse.json() as TableStats

    await occupyTableThroughApi('table-m-01')

    const afterResponse = await fetch(apiUrl('/api/tables/stats'))
    const after = await afterResponse.json() as TableStats

    expect(after.occupiedTables).toBe(before.occupiedTables + 1)
  })

  it('returns only active waiters in the page filters', async () => {
    renderTablesPage('admin')

    await waitForTablesPage()
    await waitFor(() => expect(screen.getByLabelText('Mesero')).toHaveTextContent('Luis'))
    const waiterFilter = screen.getByLabelText('Mesero')

    expect(within(waiterFilter).getByText(/Luis/)).toBeInTheDocument()
    expect(within(waiterFilter).queryByText(/Daniel/)).not.toBeInTheDocument()
    expect(within(waiterFilter).queryByText(/H.ctor/)).not.toBeInTheDocument()
  })

  it('rejects assigning blocked waiters', async () => {
    const response = await fetch(apiUrl('/api/tables/table-m-01/assign-waiter'), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ waiterId: 'waiter-6' }),
    })
    const body = await response.json() as { message: string }

    expect(response.status).toBe(400)
    expect(body.message).toMatch(/mesero activo/i)
  })

  it('persists waiter assignment', async () => {
    await fetch(apiUrl('/api/tables/table-m-01/assign-waiter'), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ waiterId: 'waiter-3' }),
    })
    await reloadMockTablesData()

    expect(getMockTablesSnapshot().find((table) => table.id === 'table-m-01')?.assignedWaiterId).toBe('waiter-3')
  })

  it('shows a fallback for unavailable waiters', () => {
    expect(getWaiterName([], 'waiter-missing')).toBe('Mesero no disponible')
  })

  it('searches tables by code from the UI', async () => {
    const user = userEvent.setup()
    renderTablesPage('admin')

    await waitForTablesPage()
    await user.type(screen.getByLabelText(/^buscar$/i), 'P-02')

    await waitFor(() => expect(screen.queryByLabelText(/mesa m-01/i)).not.toBeInTheDocument())
    expect(screen.getByLabelText(/mesa p-02/i)).toBeInTheDocument()
  })

  it('filters tables by area', async () => {
    const user = userEvent.setup()
    renderTablesPage('admin')

    await waitForTablesPage()
    await waitFor(() => expect(screen.getByLabelText('Área')).toHaveTextContent('Terraza'))
    await user.selectOptions(screen.getByLabelText('Área'), 'area-terraza')

    expect(await screen.findByLabelText(/mesa t-01/i)).toBeInTheDocument()
    expect(screen.queryByLabelText(/mesa m-01/i)).not.toBeInTheDocument()
  })

  it('filters tables by status', async () => {
    const user = userEvent.setup()
    renderTablesPage('admin')

    await waitForTablesPage()
    await user.selectOptions(screen.getByLabelText('Estado'), 'cleaning')

    expect(await screen.findByLabelText(/mesa m-05/i)).toBeInTheDocument()
    expect(screen.queryByLabelText(/mesa m-01/i)).not.toBeInTheDocument()
  })

  it('filters tables by capacity', async () => {
    const user = userEvent.setup()
    renderTablesPage('admin')

    await waitForTablesPage()
    await user.selectOptions(screen.getByLabelText('Capacidad'), '10')

    expect(await screen.findByLabelText(/mesa p-01/i)).toBeInTheDocument()
    expect(screen.queryByLabelText(/mesa m-01/i)).not.toBeInTheDocument()
  })

  it('filters tables by waiter', async () => {
    const user = userEvent.setup()
    renderTablesPage('admin')

    await waitForTablesPage()
    await waitFor(() => expect(screen.getByLabelText('Mesero')).toHaveTextContent('Luis'))
    await user.selectOptions(screen.getByLabelText('Mesero'), 'waiter-1')

    expect(await screen.findByLabelText(/mesa m-02/i)).toBeInTheDocument()
    expect(screen.queryByLabelText(/mesa m-01/i)).not.toBeInTheDocument()
  })

  it('shows empty state for unmatched filters', async () => {
    const user = userEvent.setup()
    renderTablesPage('admin')

    await waitForTablesPage()
    await user.type(screen.getByLabelText(/^buscar$/i), 'sin-coincidencias')

    expect(await screen.findByText(/sin resultados/i)).toBeInTheDocument()
  })

  it('shows error state and retries', async () => {
    const user = userEvent.setup()
    let attempts = 0

    server.use(
      http.get('/api/tables', () => {
        attempts += 1
        if (attempts <= 2) return HttpResponse.json({ message: 'Fallo inicial' }, { status: 500 })
        return HttpResponse.json({ items: getMockTablesSnapshot(), totalItems: getMockTablesSnapshot().length })
      }),
    )

    renderTablesPage('admin')

    expect(await screen.findByRole('alert')).toHaveTextContent(/error al cargar/i)
    await user.click(screen.getByRole('button', { name: /reintentar consulta/i }))
    expect(await screen.findByLabelText(/mesa m-01/i)).toBeInTheDocument()
  })

  it('opens details drawer with activity', async () => {
    const user = userEvent.setup()
    renderTablesPage('admin')

    await waitForTablesPage()
    await user.click(await screen.findByRole('button', { name: /ver m-01/i }))

    const dialog = await screen.findByRole('dialog', { name: /m-01/i })
    expect(within(dialog).getByText(/actividad reciente/i)).toBeInTheDocument()
    expect(within(dialog).getByText(/incorporada al tablero/i)).toBeInTheDocument()
  })

  it('returns table activity through the API', async () => {
    const response = await fetch(apiUrl('/api/tables/table-m-01/activity'))
    const body = await response.json() as TableActivity[]

    expect(response.status).toBe(200)
    expect(body.length).toBeGreaterThan(0)
    expect(body[0]?.tableId).toBe('table-m-01')
  })

  it('renders cards on a mobile viewport without desktop table overflow', async () => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 })
    window.dispatchEvent(new Event('resize'))
    renderTablesPage('admin')

    await waitForTablesPage()

    expect(await screen.findByLabelText(/mesa m-01/i)).toBeInTheDocument()
    expect(document.querySelector('.overflow-x-hidden')).toBeInTheDocument()
  })

  it('makes table cards keyboard focusable', async () => {
    renderTablesPage('admin')

    await waitForTablesPage()
    const card = await screen.findByLabelText(/mesa m-01/i)
    card.focus()

    expect(card).toHaveFocus()
  })

  it('provides aria labels for table actions', async () => {
    renderTablesPage('admin')

    await waitForTablesPage()

    expect(await screen.findByRole('button', { name: /ver m-01/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /reservar m-01/i })).toBeInTheDocument()
  })

  it('closes the details drawer with Escape', async () => {
    const user = userEvent.setup()
    renderTablesPage('admin')

    await waitForTablesPage()
    await user.click(await screen.findByRole('button', { name: /ver m-01/i }))
    expect(await screen.findByRole('dialog', { name: /m-01/i })).toBeInTheDocument()
    await user.keyboard('{Escape}')

    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: /m-01/i })).not.toBeInTheDocument()
    })
  })

  it('restores focus after cancelling delete confirmation', async () => {
    const user = userEvent.setup()
    renderTablesPage('admin')

    await waitForTablesPage()
    const deleteButton = await screen.findByRole('button', { name: /eliminar m-08/i })
    await user.click(deleteButton)
    const alertDialog = screen.getByRole('alertdialog')
    expect(alertDialog).toBeInTheDocument()
    await user.click(within(alertDialog).getByRole('button', { name: /^cancelar$/i }))

    await waitFor(() => expect(deleteButton).toHaveFocus())
  })

  it('supports accessible area reordering with keyboard', async () => {
    const user = userEvent.setup()
    renderTablesPage('admin')

    await waitForTablesPage()
    await user.click(screen.getByRole('button', { name: /administrar .reas/i }))
    const dialog = await screen.findByRole('dialog', { name: /administrar .reas/i })
    const moveButton = within(dialog).getByRole('button', { name: /subir terraza/i })
    moveButton.focus()
    await user.keyboard('{Enter}')

    expect(await screen.findByText(/orden de .reas actualizado/i)).toBeInTheDocument()
    expect(getMockTableAreasSnapshot()[0]?.id).toBe('area-terraza')
  })

  it('does not send duplicate DELETE requests from the confirmation dialog', async () => {
    const user = userEvent.setup()
    let deleteRequests = 0

    server.use(
      http.delete('/api/tables/:id', async ({ params }) => {
        if (params.id === 'table-m-08') deleteRequests += 1
        await delay(80)
        return new HttpResponse(null, { status: 204 })
      }),
    )

    renderTablesPage('admin')

    await waitForTablesPage()
    await user.click(await screen.findByRole('button', { name: /eliminar m-08/i }))
    const deleteButton = screen.getByRole('button', { name: /^eliminar$/i })
    await user.click(deleteButton)
    await user.click(deleteButton)

    expect(await screen.findByText(/mesa eliminada correctamente/i)).toBeInTheDocument()
    expect(deleteRequests).toBe(1)
  })

  it('creates an area from the UI', async () => {
    const user = userEvent.setup()
    renderTablesPage('admin')

    await waitForTablesPage()
    await user.click(screen.getByRole('button', { name: /administrar .reas/i }))
    const dialog = await screen.findByRole('dialog', { name: /administrar .reas/i })
    await user.type(within(dialog).getByLabelText('Nombre'), 'Galería')
    await user.type(within(dialog).getByLabelText('Descripción'), 'Área con vista a la cocina abierta')
    await user.click(within(dialog).getByRole('button', { name: /crear .rea/i }))

    expect(await screen.findByText(/.rea creada correctamente/i)).toBeInTheDocument()
    expect(getMockTableAreasSnapshot().some((area) => area.name === 'Galería')).toBe(true)
  })

  it('creates a table from the UI', async () => {
    const user = userEvent.setup()
    renderTablesPage('admin')

    await waitForTablesPage()
    await user.click(screen.getByRole('button', { name: /nueva mesa/i }))
    const dialog = await screen.findByRole('dialog', { name: /crear mesa/i })
    await user.type(within(dialog).getByLabelText('Código'), 'UI-01')
    await user.type(within(dialog).getByLabelText('Nombre opcional'), 'Mesa UI')
    await user.click(within(dialog).getByRole('button', { name: /crear mesa/i }))

    expect(await screen.findByText(/mesa creada correctamente/i)).toBeInTheDocument()
    expect(getMockTablesSnapshot().some((table) => table.code === 'UI-01')).toBe(true)
  })

  it('reserves a table from the UI', async () => {
    const user = userEvent.setup()
    renderTablesPage('receptionist')

    await waitForTablesPage()
    await user.click(await screen.findByRole('button', { name: /reservar m-01/i }))
    const dialog = await screen.findByRole('dialog', { name: /reservar m-01/i })
    await user.type(within(dialog).getByLabelText('Nombre del cliente'), 'María Mesa')
    await user.type(within(dialog).getByLabelText('Teléfono'), '+1 809 555 0800')
    await user.click(within(dialog).getByRole('button', { name: /registrar reserva/i }))

    expect(await screen.findByText(/reserva registrada correctamente/i)).toBeInTheDocument()
    expect(getMockTablesSnapshot().find((table) => table.id === 'table-m-01')?.status).toBe('reserved')
  })

  it('occupies a table from the UI', async () => {
    const user = userEvent.setup()
    renderTablesPage('waiter')

    await waitForTablesPage()
    await user.click(await screen.findByRole('button', { name: /sentar clientes m-01/i }))
    const dialog = await screen.findByRole('dialog', { name: /sentar clientes en m-01/i })
    await user.clear(within(dialog).getByLabelText('Cantidad de personas'))
    await user.type(within(dialog).getByLabelText('Cantidad de personas'), '2')
    await user.click(within(dialog).getByRole('button', { name: /ocupar mesa/i }))

    expect(await screen.findByText(/mesa ocupada correctamente/i)).toBeInTheDocument()
    expect(getMockTablesSnapshot().find((table) => table.id === 'table-m-01')?.status).toBe('occupied')
  })

  it('assigns a waiter from the UI', async () => {
    const user = userEvent.setup()
    renderTablesPage('receptionist')

    await waitForTablesPage()
    await user.click(await screen.findByRole('button', { name: /asignar mesero m-01/i }))
    const dialog = await screen.findByRole('dialog', { name: /asignar mesero a m-01/i })
    await user.selectOptions(within(dialog).getByLabelText('Mesero'), 'waiter-2')
    await user.click(within(dialog).getByRole('button', { name: /guardar asignaci.n/i }))

    expect(await screen.findByText(/mesero asignado correctamente/i)).toBeInTheDocument()
    expect(getMockTablesSnapshot().find((table) => table.id === 'table-m-01')?.assignedWaiterId).toBe('waiter-2')
  })
})
