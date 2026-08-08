import { http, HttpResponse } from 'msw'
import type { AuthSession } from '../types/auth'
import type { UserRole } from '../types/auth'
import { newPasswordSchema } from '../features/auth/password-schema'
import { USER_ROLES, USER_STATUSES } from '../features/users/types/user-types'
import { PASSWORD_RESET_MESSAGES } from '../services/contracts/auth'
import { menuHandlers } from './menu-handlers'
import { orderHandlers } from './orders-handlers'
import { tableHandlers } from './tables-handlers'
import type {
  CreateUserPayload,
  SortDirection,
  UpdateUserPayload,
  UpdateUserStatusPayload,
  User,
  UserSortBy,
  UserStatus,
} from '../features/users/types/user-types'
import {
  createMockPasswordRecovery,
  createMockPasswordRecoveryCode,
  createMockCredentialRecord,
  ensureMockUsersRepository,
  getMockCredentialsCache,
  getMockPasswordRecoveriesCache,
  getMockUsersCache,
  getNextUserCounterCache,
  reloadMockUsersRepository,
  replaceMockRepositoryState,
  resetMockPasswordWithToken,
  resetMockUsersRepository,
  verifyMockPasswordRecoveryCode,
  verifyMockCredentialPassword,
  expireMockPasswordRecoveryForEmail as expireRepositoryPasswordRecoveryForEmail,
  type MockCredentialRecord,
  type MockCredentialSeed,
  type MockPasswordRecoveryFailureReason,
} from './mock-users-repository'

const initialMockCredentials: MockCredentialSeed[] = [
  {
    userId: 'admin-1',
    email: 'admin@restaurant.system',
    password: 'Admin123!',
  },
  {
    userId: 'waiter-1',
    email: 'mesero@restaurant.system',
    password: 'Mesero123!',
  },
]

interface UserSeed {
  id: string
  firstName: string
  lastName: string
  email: string
  phone: string
  role: UserRole
  status: UserStatus
  lastAccessAt: string | null
  createdAt: string
  updatedAt: string
  activeOperations: number
}

const userSeed: UserSeed[] = [
  { id: 'admin-1', firstName: 'Ana', lastName: 'Morales', email: 'admin@restaurant.system', phone: '+1 809 555 0101', role: 'admin', status: 'active', lastAccessAt: '2026-06-29T19:45:00.000Z', createdAt: '2025-01-10T14:00:00.000Z', updatedAt: '2026-06-22T16:12:00.000Z', activeOperations: 0 },
  { id: 'admin-2', firstName: 'Patricia', lastName: 'Núñez', email: 'patricia.nunez@restaurant.system', phone: '+1 829 555 0102', role: 'admin', status: 'inactive', lastAccessAt: '2026-04-17T13:21:00.000Z', createdAt: '2025-03-04T10:30:00.000Z', updatedAt: '2026-05-02T09:00:00.000Z', activeOperations: 0 },
  { id: 'admin-3', firstName: 'Rafael', lastName: 'Santana', email: 'rafael.santana@restaurant.system', phone: '+1 849 555 0103', role: 'admin', status: 'blocked', lastAccessAt: '2026-02-12T15:10:00.000Z', createdAt: '2025-04-08T16:00:00.000Z', updatedAt: '2026-06-01T11:40:00.000Z', activeOperations: 0 },
  { id: 'manager-1', firstName: 'Camila', lastName: 'Reyes', email: 'camila.reyes@restaurant.system', phone: '+1 809 555 0104', role: 'manager', status: 'active', lastAccessAt: '2026-06-29T18:35:00.000Z', createdAt: '2025-05-11T13:20:00.000Z', updatedAt: '2026-06-18T14:15:00.000Z', activeOperations: 1 },
  { id: 'manager-2', firstName: 'Jorge', lastName: 'Matos', email: 'jorge.matos@restaurant.system', phone: '+1 829 555 0105', role: 'manager', status: 'active', lastAccessAt: '2026-06-28T21:05:00.000Z', createdAt: '2025-06-01T09:45:00.000Z', updatedAt: '2026-06-08T10:00:00.000Z', activeOperations: 0 },
  { id: 'manager-3', firstName: 'Maribel', lastName: 'Cordero', email: 'maribel.cordero@restaurant.system', phone: '+1 849 555 0106', role: 'manager', status: 'inactive', lastAccessAt: '2026-05-06T12:00:00.000Z', createdAt: '2025-06-23T15:10:00.000Z', updatedAt: '2026-05-28T16:25:00.000Z', activeOperations: 0 },
  { id: 'receptionist-1', firstName: 'Sofía', lastName: 'Paredes', email: 'sofia.paredes@restaurant.system', phone: '+1 809 555 0107', role: 'receptionist', status: 'active', lastAccessAt: '2026-06-29T17:55:00.000Z', createdAt: '2025-07-12T11:00:00.000Z', updatedAt: '2026-06-25T13:11:00.000Z', activeOperations: 3 },
  { id: 'receptionist-2', firstName: 'Valeria', lastName: 'Acosta', email: 'valeria.acosta@restaurant.system', phone: '+1 829 555 0108', role: 'receptionist', status: 'active', lastAccessAt: '2026-06-29T16:44:00.000Z', createdAt: '2025-07-28T08:55:00.000Z', updatedAt: '2026-06-11T10:47:00.000Z', activeOperations: 0 },
  { id: 'receptionist-3', firstName: 'Nicole', lastName: 'Jiménez', email: 'nicole.jimenez@restaurant.system', phone: '+1 849 555 0109', role: 'receptionist', status: 'inactive', lastAccessAt: '2026-05-16T20:02:00.000Z', createdAt: '2025-08-04T12:25:00.000Z', updatedAt: '2026-05-18T09:31:00.000Z', activeOperations: 0 },
  { id: 'receptionist-4', firstName: 'Adriana', lastName: 'Gómez', email: 'adriana.gomez@restaurant.system', phone: '+1 809 555 0110', role: 'receptionist', status: 'blocked', lastAccessAt: '2026-03-12T11:11:00.000Z', createdAt: '2025-08-20T14:30:00.000Z', updatedAt: '2026-04-02T15:42:00.000Z', activeOperations: 0 },
  { id: 'waiter-1', firstName: 'Luis', lastName: 'Pérez', email: 'mesero@restaurant.system', phone: '+1 829 555 0111', role: 'waiter', status: 'active', lastAccessAt: '2026-06-29T20:10:00.000Z', createdAt: '2025-09-02T13:15:00.000Z', updatedAt: '2026-06-20T13:00:00.000Z', activeOperations: 4 },
  { id: 'waiter-2', firstName: 'Mateo', lastName: 'Ramos', email: 'mateo.ramos@restaurant.system', phone: '+1 849 555 0112', role: 'waiter', status: 'active', lastAccessAt: '2026-06-29T20:02:00.000Z', createdAt: '2025-09-09T15:35:00.000Z', updatedAt: '2026-06-13T12:10:00.000Z', activeOperations: 2 },
  { id: 'waiter-3', firstName: 'Elena', lastName: 'Vargas', email: 'elena.vargas@restaurant.system', phone: '+1 809 555 0113', role: 'waiter', status: 'active', lastAccessAt: '2026-06-29T18:21:00.000Z', createdAt: '2025-09-18T10:05:00.000Z', updatedAt: '2026-06-10T11:05:00.000Z', activeOperations: 1 },
  { id: 'waiter-4', firstName: 'Daniel', lastName: 'Peña', email: 'daniel.pena@restaurant.system', phone: '+1 829 555 0114', role: 'waiter', status: 'inactive', lastAccessAt: '2026-04-03T17:30:00.000Z', createdAt: '2025-09-27T14:10:00.000Z', updatedAt: '2026-04-20T12:16:00.000Z', activeOperations: 0 },
  { id: 'waiter-5', firstName: 'Carolina', lastName: 'Méndez', email: 'carolina.mendez@restaurant.system', phone: '+1 849 555 0115', role: 'waiter', status: 'active', lastAccessAt: '2026-06-28T19:00:00.000Z', createdAt: '2025-10-02T11:45:00.000Z', updatedAt: '2026-06-05T17:20:00.000Z', activeOperations: 0 },
  { id: 'waiter-6', firstName: 'Héctor', lastName: 'Castro', email: 'hector.castro@restaurant.system', phone: '+1 809 555 0116', role: 'waiter', status: 'blocked', lastAccessAt: '2026-02-26T15:04:00.000Z', createdAt: '2025-10-12T09:10:00.000Z', updatedAt: '2026-03-01T09:00:00.000Z', activeOperations: 0 },
  { id: 'waiter-7', firstName: 'Paola', lastName: 'Santos', email: 'paola.santos@restaurant.system', phone: '+1 829 555 0117', role: 'waiter', status: 'active', lastAccessAt: '2026-06-29T18:48:00.000Z', createdAt: '2025-10-25T16:40:00.000Z', updatedAt: '2026-06-19T15:09:00.000Z', activeOperations: 1 },
  { id: 'waiter-8', firstName: 'Andrés', lastName: 'Rosario', email: 'andres.rosario@restaurant.system', phone: '+1 849 555 0118', role: 'waiter', status: 'inactive', lastAccessAt: '2026-05-19T18:40:00.000Z', createdAt: '2025-11-05T10:25:00.000Z', updatedAt: '2026-05-23T08:55:00.000Z', activeOperations: 0 },
  { id: 'cook-1', firstName: 'Miguel', lastName: 'Herrera', email: 'miguel.herrera@restaurant.system', phone: '+1 809 555 0119', role: 'cook', status: 'active', lastAccessAt: '2026-06-29T21:12:00.000Z', createdAt: '2025-11-12T07:50:00.000Z', updatedAt: '2026-06-27T11:44:00.000Z', activeOperations: 2 },
  { id: 'cook-2', firstName: 'Gabriela', lastName: 'Lora', email: 'gabriela.lora@restaurant.system', phone: '+1 829 555 0120', role: 'cook', status: 'active', lastAccessAt: '2026-06-29T20:58:00.000Z', createdAt: '2025-11-21T12:15:00.000Z', updatedAt: '2026-06-12T12:36:00.000Z', activeOperations: 1 },
  { id: 'cook-3', firstName: 'Oscar', lastName: 'Vega', email: 'oscar.vega@restaurant.system', phone: '+1 849 555 0121', role: 'cook', status: 'inactive', lastAccessAt: '2026-05-04T11:19:00.000Z', createdAt: '2025-12-02T08:20:00.000Z', updatedAt: '2026-05-09T13:45:00.000Z', activeOperations: 0 },
  { id: 'cook-4', firstName: 'Yamila', lastName: 'Ortiz', email: 'yamila.ortiz@restaurant.system', phone: '+1 809 555 0122', role: 'cook', status: 'active', lastAccessAt: '2026-06-29T19:35:00.000Z', createdAt: '2025-12-16T11:30:00.000Z', updatedAt: '2026-06-21T18:00:00.000Z', activeOperations: 0 },
  { id: 'cook-5', firstName: 'Tomás', lastName: 'Mejía', email: 'tomas.mejia@restaurant.system', phone: '+1 829 555 0123', role: 'cook', status: 'blocked', lastAccessAt: '2026-01-28T13:00:00.000Z', createdAt: '2025-12-29T13:45:00.000Z', updatedAt: '2026-02-10T12:00:00.000Z', activeOperations: 0 },
  { id: 'cook-6', firstName: 'Lidia', lastName: 'Montero', email: 'lidia.montero@restaurant.system', phone: '+1 849 555 0124', role: 'cook', status: 'active', lastAccessAt: '2026-06-28T21:20:00.000Z', createdAt: '2026-01-06T10:10:00.000Z', updatedAt: '2026-06-15T12:25:00.000Z', activeOperations: 1 },
  { id: 'cashier-1', firstName: 'Laura', lastName: 'Cabrera', email: 'laura.cabrera@restaurant.system', phone: '+1 809 555 0125', role: 'cashier', status: 'active', lastAccessAt: '2026-06-29T22:15:00.000Z', createdAt: '2026-01-18T14:20:00.000Z', updatedAt: '2026-06-26T09:35:00.000Z', activeOperations: 2 },
  { id: 'cashier-2', firstName: 'Ernesto', lastName: 'Almonte', email: 'ernesto.almonte@restaurant.system', phone: '+1 829 555 0126', role: 'cashier', status: 'active', lastAccessAt: '2026-06-29T21:30:00.000Z', createdAt: '2026-01-26T11:40:00.000Z', updatedAt: '2026-06-14T11:05:00.000Z', activeOperations: 1 },
  { id: 'cashier-3', firstName: 'Natalia', lastName: 'Delgado', email: 'natalia.delgado@restaurant.system', phone: '+1 849 555 0127', role: 'cashier', status: 'inactive', lastAccessAt: '2026-05-22T10:10:00.000Z', createdAt: '2026-02-03T15:15:00.000Z', updatedAt: '2026-05-30T14:00:00.000Z', activeOperations: 0 },
  { id: 'cashier-4', firstName: 'Iván', lastName: 'Figueroa', email: 'ivan.figueroa@restaurant.system', phone: '+1 809 555 0128', role: 'cashier', status: 'blocked', lastAccessAt: '2026-03-18T18:20:00.000Z', createdAt: '2026-02-14T09:50:00.000Z', updatedAt: '2026-04-01T16:10:00.000Z', activeOperations: 0 },
  { id: 'cashier-5', firstName: 'Renata', lastName: 'Suárez', email: 'renata.suarez@restaurant.system', phone: '+1 829 555 0129', role: 'cashier', status: 'active', lastAccessAt: '2026-06-28T20:30:00.000Z', createdAt: '2026-02-22T12:35:00.000Z', updatedAt: '2026-06-17T13:30:00.000Z', activeOperations: 0 },
  { id: 'receptionist-5', firstName: 'Bianca', lastName: 'Molina', email: 'bianca.molina@restaurant.system', phone: '+1 849 555 0130', role: 'receptionist', status: 'active', lastAccessAt: '2026-06-27T14:12:00.000Z', createdAt: '2026-03-01T08:30:00.000Z', updatedAt: '2026-06-06T10:20:00.000Z', activeOperations: 0 },
  { id: 'manager-4', firstName: 'Samuel', lastName: 'Estévez', email: 'samuel.estevez@restaurant.system', phone: '+1 809 555 0131', role: 'manager', status: 'blocked', lastAccessAt: '2026-02-08T12:25:00.000Z', createdAt: '2026-03-12T13:40:00.000Z', updatedAt: '2026-03-28T09:44:00.000Z', activeOperations: 0 },
  { id: 'waiter-9', firstName: 'Claudia', lastName: 'Báez', email: 'claudia.baez@restaurant.system', phone: '+1 829 555 0132', role: 'waiter', status: 'active', lastAccessAt: '2026-06-29T19:18:00.000Z', createdAt: '2026-03-21T17:20:00.000Z', updatedAt: '2026-06-20T10:45:00.000Z', activeOperations: 0 },
  { id: 'cook-7', firstName: 'Ramón', lastName: 'Pichardo', email: 'ramon.pichardo@restaurant.system', phone: '+1 849 555 0133', role: 'cook', status: 'active', lastAccessAt: '2026-06-29T20:48:00.000Z', createdAt: '2026-04-02T08:05:00.000Z', updatedAt: '2026-06-23T11:18:00.000Z', activeOperations: 2 },
  { id: 'cashier-6', firstName: 'Flor', lastName: 'Rivas', email: 'flor.rivas@restaurant.system', phone: '+1 809 555 0134', role: 'cashier', status: 'active', lastAccessAt: '2026-06-29T21:02:00.000Z', createdAt: '2026-04-15T15:55:00.000Z', updatedAt: '2026-06-24T12:45:00.000Z', activeOperations: 0 },
  { id: 'receptionist-6', firstName: 'Alba', lastName: 'Tejada', email: 'alba.tejada@restaurant.system', phone: '+1 829 555 0135', role: 'receptionist', status: 'inactive', lastAccessAt: '2026-05-29T14:40:00.000Z', createdAt: '2026-04-26T10:25:00.000Z', updatedAt: '2026-06-01T10:30:00.000Z', activeOperations: 0 },
  { id: 'waiter-10', firstName: 'Diego', lastName: 'Brito', email: 'diego.brito@restaurant.system', phone: '+1 849 555 0136', role: 'waiter', status: 'active', lastAccessAt: '2026-06-29T19:52:00.000Z', createdAt: '2026-05-07T13:10:00.000Z', updatedAt: '2026-06-25T14:55:00.000Z', activeOperations: 1 },
]

let nextUserCounter = userSeed.length + 1

const createActivity = (user: UserSeed) => [
  {
    id: `${user.id}-activity-1`,
    type: 'login' as const,
    description: 'Inició sesión',
    createdAt: user.lastAccessAt ?? user.updatedAt,
  },
  {
    id: `${user.id}-activity-2`,
    type: user.role === 'cashier' ? ('invoice' as const) : user.role === 'cook' ? ('status' as const) : ('order' as const),
    description: user.role === 'cashier' ? 'Generó una factura' : user.role === 'cook' ? 'Cambió el estado de una orden' : 'Creó un pedido',
    createdAt: user.updatedAt,
  },
  {
    id: `${user.id}-activity-3`,
    type: 'table' as const,
    description: 'Actualizó una mesa',
    createdAt: user.createdAt,
  },
]

const getStablePhotoUrl = (photoUrl?: string) => (photoUrl?.startsWith('blob:') ? undefined : photoUrl)
const cloneUsers = (users: User[]): User[] => users.map((user) => ({
  ...user,
  photoUrl: getStablePhotoUrl(user.photoUrl),
  activity: user.activity.map((activity) => ({ ...activity })),
}))

const initialUsers: User[] = userSeed.map((user) => ({
  ...user,
  activity: createActivity(user),
}))

let usersData = cloneUsers(initialUsers)
let mockCredentials: MockCredentialRecord[] = []

const repositorySeed = {
  users: initialUsers,
  credentials: initialMockCredentials,
  nextUserCounter: userSeed.length + 1,
}

const syncMockCacheFromRepository = () => {
  usersData = cloneUsers(getMockUsersCache())
  mockCredentials = getMockCredentialsCache()
  nextUserCounter = getNextUserCounterCache()
}

const ensureMockData = async () => {
  await ensureMockUsersRepository(repositorySeed)
  syncMockCacheFromRepository()
}

const persistMockData = async () => {
  await replaceMockRepositoryState({
    users: usersData,
    credentials: mockCredentials,
    nextUserCounter,
  })
  syncMockCacheFromRepository()
}

export const resetMockUsersData = async () => {
  usersData = cloneUsers(initialUsers)
  nextUserCounter = userSeed.length + 1
  await resetMockUsersRepository(repositorySeed)
  syncMockCacheFromRepository()
}

export const getMockUsersSnapshot = () => cloneUsers(usersData)
export const getMockCredentialsSnapshot = () => mockCredentials.map((credential) => ({ ...credential }))
export const getMockPasswordRecoveriesSnapshot = () => (
  getMockPasswordRecoveriesCache().map((recovery) => ({ ...recovery }))
)
export const expireMockPasswordRecoveryForEmail = expireRepositoryPasswordRecoveryForEmail
export const reloadMockUsersData = async () => {
  await reloadMockUsersRepository(repositorySeed)
  syncMockCacheFromRepository()
}

const getFullName = (user: Pick<User, 'firstName' | 'lastName'>) => `${user.firstName} ${user.lastName}`.trim()

const isUserRole = (value: string | null): value is UserRole => Boolean(value && USER_ROLES.includes(value as UserRole))
const isUserStatus = (value: string | null): value is UserStatus => Boolean(value && USER_STATUSES.includes(value as UserStatus))
const isSortBy = (value: string | null): value is UserSortBy => value === 'name' || value === 'role' || value === 'status' || value === 'createdAt'
const isSortDirection = (value: string | null): value is SortDirection => value === 'asc' || value === 'desc'

const getQueryNumber = (value: string | null, fallback: number) => {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

const sortUsers = (users: User[], sortBy: UserSortBy, direction: SortDirection) => {
  const multiplier = direction === 'asc' ? 1 : -1

  return [...users].sort((first, second) => {
    if (sortBy === 'name') return getFullName(first).localeCompare(getFullName(second), 'es') * multiplier
    if (sortBy === 'role') return first.role.localeCompare(second.role) * multiplier
    if (sortBy === 'status') return first.status.localeCompare(second.status) * multiplier
    return (new Date(first.createdAt).getTime() - new Date(second.createdAt).getTime()) * multiplier
  })
}

const hasDuplicateEmail = (email: string, currentUserId?: string) =>
  usersData.some((user) => user.email.toLowerCase() === email.toLowerCase() && user.id !== currentUserId)

const normalizeEmail = (email: string) => email.trim().toLowerCase()

const upsertCredential = async (credential: MockCredentialSeed) => {
  const normalizedCredential = await createMockCredentialRecord({ ...credential, email: normalizeEmail(credential.email) })
  const credentialExists = mockCredentials.some((entry) => entry.userId === credential.userId)

  mockCredentials = credentialExists
    ? mockCredentials.map((entry) => (entry.userId === credential.userId ? normalizedCredential : entry))
    : [...mockCredentials, normalizedCredential]
}

const syncCredentialEmail = (userId: string, email: string) => {
  mockCredentials = mockCredentials.map((entry) => (
    entry.userId === userId ? { ...entry, email: normalizeEmail(email) } : entry
  ))
}

const deleteCredential = (userId: string) => {
  mockCredentials = mockCredentials.filter((entry) => entry.userId !== userId)
}

const getAuthenticatedUserId = (request: Request) => {
  const authorization = request.headers.get('Authorization')
  const token = authorization?.startsWith('Bearer ') ? authorization.slice('Bearer '.length) : ''

  if (token.startsWith('test-token-')) return token.slice('test-token-'.length)
  if (token.startsWith('mock-token-')) return token.slice('mock-token-'.length)

  return undefined
}

const isLastActiveAdmin = (user: User) => {
  const activeAdmins = usersData.filter((entry) => entry.role === 'admin' && entry.status === 'active')
  return user.role === 'admin' && user.status === 'active' && activeAdmins.length <= 1
}

const shouldExposeDevResetCode = () => import.meta.env.DEV && import.meta.env.VITE_USE_MOCK_API !== 'false'

const recoveryStatusByReason: Record<MockPasswordRecoveryFailureReason, number> = {
  'invalid-code': 400,
  'expired-code': 410,
  'too-many-attempts': 429,
  'invalid-token': 400,
}

const recoveryMessageByReason: Record<MockPasswordRecoveryFailureReason, string> = {
  'invalid-code': PASSWORD_RESET_MESSAGES.invalidCode,
  'expired-code': PASSWORD_RESET_MESSAGES.expiredCode,
  'too-many-attempts': PASSWORD_RESET_MESSAGES.tooManyAttempts,
  'invalid-token': PASSWORD_RESET_MESSAGES.invalidToken,
}

const getCredentialUserByEmail = (email: string) => {
  const credential = mockCredentials.find((entry) => entry.email === email)
  const user = credential
    ? usersData.find((entry) => entry.id === credential.userId)
    : usersData.find((entry) => normalizeEmail(entry.email) === email)

  return { credential, user }
}

export const handlers = [
  http.post('/api/auth/login', async ({ request }) => {
    await ensureMockData()
    const body = await request.json() as { email?: string; password?: string }
    const email = normalizeEmail(body.email ?? '')
    const password = body.password?.trim() ?? ''
    const credential = mockCredentials.find((entry) => entry.email === email)
    const user = credential ? usersData.find((entry) => entry.id === credential.userId) : undefined

    if (!credential || !user || !(await verifyMockCredentialPassword(credential, password))) {
      return HttpResponse.json(
        { message: 'Correo o contraseña incorrectos.' },
        { status: 401 },
      )
    }

    if (user.status === 'inactive') {
      return HttpResponse.json(
        { message: 'Tu cuenta está inactiva. Contacta al administrador.' },
        { status: 403 },
      )
    }

    if (user.status === 'blocked') {
      return HttpResponse.json(
        { message: 'Tu cuenta está bloqueada. Contacta al administrador.' },
        { status: 403 },
      )
    }

    const session: AuthSession = {
      accessToken: `mock-token-${user.id}`,
      rememberMe: Boolean(password),
      user: {
        id: user.id,
        fullName: getFullName(user),
        email: user.email,
        role: user.role,
      },
    }

    return HttpResponse.json(session)
  }),

  http.post('/api/auth/forgot-password', async ({ request }) => {
    await ensureMockData()
    const body = await request.json() as { email?: string }
    const email = normalizeEmail(body.email ?? '')
    const { user } = getCredentialUserByEmail(email)
    const responseBody: { message: string; devResetCode?: string } = {
      message: PASSWORD_RESET_MESSAGES.genericRequest,
    }

    if (!user) {
      return HttpResponse.json(responseBody, { status: 202 })
    }

    const code = createMockPasswordRecoveryCode()
    await createMockPasswordRecovery({
      userId: user.id,
      email: user.email,
      code,
    })
    syncMockCacheFromRepository()

    if (shouldExposeDevResetCode()) {
      responseBody.devResetCode = code
    }

    return HttpResponse.json(responseBody, { status: 202 })
  }),

  http.post('/api/auth/verify-reset-code', async ({ request }) => {
    await ensureMockData()
    const body = await request.json() as { email?: string; code?: string }
    const result = await verifyMockPasswordRecoveryCode({
      email: body.email ?? '',
      code: body.code ?? '',
    })
    syncMockCacheFromRepository()

    if (result.ok === false) {
      return HttpResponse.json(
        { message: recoveryMessageByReason[result.reason] },
        { status: recoveryStatusByReason[result.reason] },
      )
    }

    return HttpResponse.json({ resetToken: result.resetToken })
  }),

  http.post('/api/auth/reset-password', async ({ request }) => {
    await ensureMockData()
    const body = await request.json() as { resetToken?: string; newPassword?: string }
    const parsedPassword = newPasswordSchema.safeParse(body.newPassword ?? '')

    if (!parsedPassword.success) {
      return HttpResponse.json(
        { message: parsedPassword.error.issues[0]?.message ?? PASSWORD_RESET_MESSAGES.technical },
        { status: 400 },
      )
    }

    const result = await resetMockPasswordWithToken({
      resetToken: body.resetToken ?? '',
      newPassword: parsedPassword.data,
    })
    syncMockCacheFromRepository()

    if (result.ok === false) {
      return HttpResponse.json(
        { message: recoveryMessageByReason[result.reason] },
        { status: recoveryStatusByReason[result.reason] },
      )
    }

    return HttpResponse.json({ message: PASSWORD_RESET_MESSAGES.success })
  }),

  http.get('/api/users', async ({ request }) => {
    await ensureMockData()
    const url = new URL(request.url)
    const page = getQueryNumber(url.searchParams.get('page'), 1)
    const pageSize = getQueryNumber(url.searchParams.get('pageSize'), 10)
    const search = url.searchParams.get('search')?.trim().toLowerCase() ?? ''
    const role = url.searchParams.get('role')
    const status = url.searchParams.get('status')
    const sortBy = url.searchParams.get('sortBy')
    const sortDirection = url.searchParams.get('sortDirection')

    const filteredUsers = usersData.filter((user) => {
      const matchesSearch = search
        ? [getFullName(user), user.email, user.phone].some((value) => value.toLowerCase().includes(search))
        : true
      const matchesRole = isUserRole(role) ? user.role === role : true
      const matchesStatus = isUserStatus(status) ? user.status === status : true

      return matchesSearch && matchesRole && matchesStatus
    })

    const sortedUsers = sortUsers(
      filteredUsers,
      isSortBy(sortBy) ? sortBy : 'createdAt',
      isSortDirection(sortDirection) ? sortDirection : 'desc',
    )
    const totalItems = sortedUsers.length
    const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / pageSize)
    const start = (page - 1) * pageSize
    const items = sortedUsers.slice(start, start + pageSize)

    return HttpResponse.json({
      items,
      page,
      pageSize,
      totalItems,
      totalPages,
    })
  }),

  http.get('/api/users/:id', async ({ params }) => {
    await ensureMockData()
    const { id } = params as { id: string }
    const user = usersData.find((entry) => entry.id === id)

    if (!user) {
      return HttpResponse.json({ message: 'Usuario no encontrado.' }, { status: 404 })
    }

    return HttpResponse.json(user)
  }),

  http.post('/api/users', async ({ request }) => {
    await ensureMockData()
    const body = await request.json() as CreateUserPayload

    if (hasDuplicateEmail(body.email)) {
      return HttpResponse.json({ message: 'Este correo ya está registrado.' }, { status: 409 })
    }

    const id = `user-${nextUserCounter}`
    nextUserCounter += 1
    const now = new Date().toISOString()
    const newUser: User = {
      id,
      photoUrl: getStablePhotoUrl(body.photoUrl),
      firstName: body.firstName,
      lastName: body.lastName,
      email: body.email,
      phone: body.phone,
      role: body.role,
      status: body.status,
      lastAccessAt: null,
      createdAt: now,
      updatedAt: now,
      activeOperations: 0,
      activity: [
        {
          id: `${id}-activity-1`,
          type: 'status',
          description: 'Usuario creado desde administración',
          createdAt: now,
        },
      ],
    }

    usersData = [newUser, ...usersData]
    await upsertCredential({
      userId: id,
      email: body.email,
      password: body.temporaryPassword,
    })
    await persistMockData()
    return HttpResponse.json(newUser, { status: 201 })
  }),

  http.put('/api/users/:id', async ({ params, request }) => {
    await ensureMockData()
    const { id } = params as { id: string }
    const body = await request.json() as UpdateUserPayload
    const userIndex = usersData.findIndex((entry) => entry.id === id)

    if (userIndex === -1) {
      return HttpResponse.json({ message: 'Usuario no encontrado.' }, { status: 404 })
    }

    if (hasDuplicateEmail(body.email, id)) {
      return HttpResponse.json({ message: 'Este correo ya está registrado.' }, { status: 409 })
    }

    const nextPhotoUrl = 'photoUrl' in body ? getStablePhotoUrl(body.photoUrl) : getStablePhotoUrl(usersData[userIndex].photoUrl)
    const updatedUser: User = {
      ...usersData[userIndex],
      ...body,
      photoUrl: nextPhotoUrl,
      updatedAt: new Date().toISOString(),
      activity: [
        {
          id: `${id}-activity-${Date.now()}`,
          type: 'status',
          description: 'Actualizó sus datos de usuario',
          createdAt: new Date().toISOString(),
        },
        ...usersData[userIndex].activity,
      ],
    }

    usersData = usersData.map((entry) => (entry.id === id ? updatedUser : entry))
    syncCredentialEmail(id, updatedUser.email)
    await persistMockData()
    return HttpResponse.json(updatedUser)
  }),

  http.patch('/api/users/:id/status', async ({ params, request }) => {
    await ensureMockData()
    const { id } = params as { id: string }
    const body = await request.json() as UpdateUserStatusPayload
    const user = usersData.find((entry) => entry.id === id)

    if (!user) {
      return HttpResponse.json({ message: 'Usuario no encontrado.' }, { status: 404 })
    }

    if (user.status === 'active' && body.status !== 'active' && isLastActiveAdmin(user)) {
      return HttpResponse.json({ message: 'Debe quedar al menos un administrador activo en el sistema.' }, { status: 409 })
    }

    const now = new Date().toISOString()
    const updatedUser: User = {
      ...user,
      status: body.status,
      updatedAt: now,
      activity: [
        {
          id: `${id}-activity-${Date.now()}`,
          type: 'status',
          description: `Cambió el estado a ${body.status}`,
          createdAt: now,
        },
        ...user.activity,
      ],
    }

    usersData = usersData.map((entry) => (entry.id === id ? updatedUser : entry))
    await persistMockData()
    return HttpResponse.json(updatedUser)
  }),

  http.delete('/api/users/:id', async ({ params, request }) => {
    await ensureMockData()
    const { id } = params as { id: string }
    const user = usersData.find((entry) => entry.id === id)

    if (!user) {
      return HttpResponse.json({ message: 'Usuario no encontrado.' }, { status: 404 })
    }

    if (getAuthenticatedUserId(request) === id) {
      return HttpResponse.json({ message: 'No puedes eliminar tu propia cuenta.' }, { status: 409 })
    }

    if (isLastActiveAdmin(user)) {
      return HttpResponse.json({ message: 'No puedes eliminar al último administrador activo del sistema.' }, { status: 409 })
    }

    if (user.activeOperations > 0) {
      return HttpResponse.json({ message: 'Este usuario tiene operaciones activas. Finalízalas o reasígnalas antes de eliminarlo.' }, { status: 409 })
    }

    usersData = usersData.filter((entry) => entry.id !== id)
    deleteCredential(id)
    await persistMockData()
    return new HttpResponse(null, { status: 204 })
  }),
  ...menuHandlers,
  ...tableHandlers,
  ...orderHandlers,
]
