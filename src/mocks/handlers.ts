import { http, HttpResponse } from 'msw'
import type { AuthSession } from '../types/auth'

const mockUsers = [
  {
    id: 'admin-1',
    fullName: 'Ana Morales',
    email: 'admin@restaurant.system',
    role: 'admin',
    password: 'Admin123!',
  },
  {
    id: 'waiter-1',
    fullName: 'Luis Pérez',
    email: 'mesero@restaurant.system',
    role: 'waiter',
    password: 'Mesero123!',
  },
] as const

export const handlers = [
  http.post('http://localhost:5000/api/auth/login', async ({ request }) => {
    const body = await request.json() as { email?: string; password?: string }
    const user = mockUsers.find((entry) => entry.email === body.email)

    if (!user || user.password !== body.password) {
      return HttpResponse.json(
        { message: 'Credenciales inválidas' },
        { status: 401 },
      )
    }

    const session: AuthSession = {
      accessToken: `mock-token-${user.id}`,
      rememberMe: Boolean(body.password),
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
      },
    }

    return HttpResponse.json(session)
  }),
]
