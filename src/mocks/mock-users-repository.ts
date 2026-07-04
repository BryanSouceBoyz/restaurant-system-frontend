import type { User } from '../features/users/types/user-types'

export interface MockCredentialSeed {
  userId: string
  email: string
  password: string
}

export interface MockCredentialRecord {
  userId: string
  email: string
  passwordHash: string
  salt: string
  iterations: number
}

export type MockPasswordRecoveryFailureReason = 'invalid-code' | 'expired-code' | 'too-many-attempts' | 'invalid-token'

export interface MockPasswordRecoveryRecord {
  userId: string
  email: string
  codeHash: string
  codeSalt: string
  codeIterations: number
  createdAt: string
  expiresAt: string
  attempts: number
  maxAttempts: number
  usedAt: string | null
  invalidatedReason: MockPasswordRecoveryFailureReason | null
  resetTokenHash: string | null
  resetTokenSalt: string | null
  resetTokenIterations: number | null
  resetTokenExpiresAt: string | null
  resetTokenUsedAt: string | null
}

export interface MockPasswordRecoveryVerificationSuccess {
  ok: true
  resetToken: string
}

export interface MockPasswordRecoveryFailure {
  ok: false
  reason: MockPasswordRecoveryFailureReason
}

export type MockPasswordRecoveryVerificationResult =
  | MockPasswordRecoveryVerificationSuccess
  | MockPasswordRecoveryFailure

export interface MockPasswordRecoveryResetSuccess {
  ok: true
}

export type MockPasswordRecoveryResetResult =
  | MockPasswordRecoveryResetSuccess
  | MockPasswordRecoveryFailure

interface MockRepositorySeed {
  users: User[]
  credentials: MockCredentialSeed[]
  nextUserCounter: number
}

interface MockRepositoryState {
  users: User[]
  credentials: MockCredentialRecord[]
  passwordRecoveries?: MockPasswordRecoveryRecord[]
  nextUserCounter: number
}

const dbName = 'restaurant-system-mock-repository'
const dbVersion = 2
const usersStoreName = 'users'
const credentialsStoreName = 'credentials'
const passwordRecoveriesStoreName = 'passwordRecoveries'
const metaStoreName = 'meta'
const nextUserCounterKey = 'nextUserCounter'
const credentialIterations = 120_000
export const passwordRecoveryExpirationMs = 10 * 60 * 1000
export const resetTokenExpirationMs = 10 * 60 * 1000
export const maxPasswordRecoveryAttempts = 5
const base64Alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'

let initialized = false
let usersCache: User[] = []
let credentialsCache: MockCredentialRecord[] = []
let passwordRecoveriesCache: MockPasswordRecoveryRecord[] = []
let nextUserCounterCache = 1
let memoryState: MockRepositoryState | null = null

const getStablePhotoUrl = (photoUrl?: string) => (photoUrl?.startsWith('blob:') ? undefined : photoUrl)
const cloneUsers = (users: User[]): User[] => users.map((user) => ({
  ...user,
  photoUrl: getStablePhotoUrl(user.photoUrl),
  activity: user.activity.map((activity) => ({ ...activity })),
}))
const cloneCredentials = (credentials: MockCredentialRecord[]) => credentials.map((credential) => ({ ...credential }))
const clonePasswordRecoveries = (recoveries: MockPasswordRecoveryRecord[] = []) => (
  recoveries.map((recovery) => ({ ...recovery }))
)
const normalizeEmail = (email: string) => email.trim().toLowerCase()

const hasIndexedDb = () => typeof indexedDB !== 'undefined'

const requestToPromise = <T>(request: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })

const waitForTransaction = (transaction: IDBTransaction) =>
  new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(transaction.error)
    transaction.onabort = () => reject(transaction.error)
  })

const openDatabase = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(dbName, dbVersion)

    request.onupgradeneeded = () => {
      const database = request.result

      if (!database.objectStoreNames.contains(usersStoreName)) {
        database.createObjectStore(usersStoreName, { keyPath: 'id' })
      }

      if (!database.objectStoreNames.contains(credentialsStoreName)) {
        const credentialsStore = database.createObjectStore(credentialsStoreName, { keyPath: 'userId' })
        credentialsStore.createIndex('email', 'email', { unique: true })
      }

      if (!database.objectStoreNames.contains(passwordRecoveriesStoreName)) {
        const passwordRecoveriesStore = database.createObjectStore(passwordRecoveriesStoreName, { keyPath: 'userId' })
        passwordRecoveriesStore.createIndex('email', 'email', { unique: true })
      }

      if (!database.objectStoreNames.contains(metaStoreName)) {
        database.createObjectStore(metaStoreName, { keyPath: 'key' })
      }
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })

const toBase64 = (bytes: Uint8Array) => {
  const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('')
  if (typeof btoa === 'function') return btoa(binary)

  let output = ''
  for (let index = 0; index < bytes.length; index += 3) {
    const first = bytes[index]
    const second = bytes[index + 1]
    const third = bytes[index + 2]
    const triplet = (first << 16) | ((second ?? 0) << 8) | (third ?? 0)

    output += base64Alphabet[(triplet >> 18) & 63]
    output += base64Alphabet[(triplet >> 12) & 63]
    output += index + 1 < bytes.length ? base64Alphabet[(triplet >> 6) & 63] : '='
    output += index + 2 < bytes.length ? base64Alphabet[triplet & 63] : '='
  }

  return output
}

const fromBase64 = (value: string) => {
  if (typeof atob === 'function') {
    return Uint8Array.from(atob(value), (character) => character.charCodeAt(0))
  }

  let bitBuffer = 0
  let bitCount = 0
  const bytes: number[] = []

  for (const character of value.replace(/=+$/u, '')) {
    const characterValue = base64Alphabet.indexOf(character)
    if (characterValue < 0) continue

    bitBuffer = (bitBuffer << 6) | characterValue
    bitCount += 6

    if (bitCount >= 8) {
      bitCount -= 8
      bytes.push((bitBuffer >> bitCount) & 255)
    }
  }

  return Uint8Array.from(bytes)
}

const getCrypto = () => {
  if (!globalThis.crypto?.subtle) {
    throw new Error('Web Crypto no esta disponible para el repositorio mock.')
  }

  return globalThis.crypto
}

const createRandomBytes = (length: number) => {
  const bytes = new Uint8Array(length)
  getCrypto().getRandomValues(bytes)
  return bytes
}

const toBase64Url = (bytes: Uint8Array) => (
  toBase64(bytes)
    .replace(/\+/gu, '-')
    .replace(/\//gu, '_')
    .replace(/=+$/u, '')
)

export const createMockPasswordRecoveryCode = () => {
  const cryptoApi = getCrypto()
  const max = Math.floor(0xffffffff / 1_000_000) * 1_000_000
  const randomValue = new Uint32Array(1)

  do {
    cryptoApi.getRandomValues(randomValue)
  } while (randomValue[0] >= max)

  return String(randomValue[0] % 1_000_000).padStart(6, '0')
}

const createResetToken = () => toBase64Url(createRandomBytes(32))

const createSalt = () => {
  const salt = new Uint8Array(16)
  getCrypto().getRandomValues(salt)
  return toBase64(salt)
}

const derivePasswordHash = async (password: string, salt: string, iterations = credentialIterations) => {
  const cryptoApi = getCrypto()
  const keyMaterial = await cryptoApi.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const bits = await cryptoApi.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: fromBase64(salt),
      iterations,
    },
    keyMaterial,
    256,
  )

  return toBase64(new Uint8Array(bits))
}

export const createMockCredentialRecord = async ({ userId, email, password }: MockCredentialSeed): Promise<MockCredentialRecord> => {
  const salt = createSalt()

  return {
    userId,
    email: normalizeEmail(email),
    salt,
    iterations: credentialIterations,
    passwordHash: await derivePasswordHash(password, salt),
  }
}

export const verifyMockCredentialPassword = async (credential: MockCredentialRecord, password: string) => {
  const passwordHash = await derivePasswordHash(password, credential.salt, credential.iterations)
  return passwordHash === credential.passwordHash
}

const createSeedState = async (seed: MockRepositorySeed): Promise<MockRepositoryState> => ({
  users: cloneUsers(seed.users),
  credentials: await Promise.all(seed.credentials.map(createMockCredentialRecord)),
  passwordRecoveries: [],
  nextUserCounter: seed.nextUserCounter,
})

const setCache = (state: MockRepositoryState) => {
  usersCache = cloneUsers(state.users)
  credentialsCache = cloneCredentials(state.credentials)
  passwordRecoveriesCache = clonePasswordRecoveries(state.passwordRecoveries)
  nextUserCounterCache = state.nextUserCounter
}

const normalizeRepositoryState = (state: MockRepositoryState): MockRepositoryState => ({
  users: cloneUsers(state.users),
  credentials: cloneCredentials(state.credentials),
  passwordRecoveries: clonePasswordRecoveries(state.passwordRecoveries),
  nextUserCounter: state.nextUserCounter,
})

const readIndexedDbState = async (): Promise<MockRepositoryState | null> => {
  if (!hasIndexedDb()) return null

  const database = await openDatabase()
  const transaction = database.transaction([usersStoreName, credentialsStoreName, passwordRecoveriesStoreName, metaStoreName], 'readonly')
  const transactionDone = waitForTransaction(transaction)
  const users = await requestToPromise(transaction.objectStore(usersStoreName).getAll()) as User[]
  const credentials = await requestToPromise(transaction.objectStore(credentialsStoreName).getAll()) as MockCredentialRecord[]
  const passwordRecoveries = await requestToPromise(transaction.objectStore(passwordRecoveriesStoreName).getAll()) as MockPasswordRecoveryRecord[]
  const meta = await requestToPromise(transaction.objectStore(metaStoreName).get(nextUserCounterKey)) as { key: string; value: number } | undefined
  await transactionDone
  database.close()

  if (users.length === 0) return null

  return {
    users: cloneUsers(users),
    credentials: cloneCredentials(credentials),
    passwordRecoveries: clonePasswordRecoveries(passwordRecoveries),
    nextUserCounter: meta?.value ?? users.length + 1,
  }
}

const writeIndexedDbState = async (state: MockRepositoryState) => {
  if (!hasIndexedDb()) return

  const database = await openDatabase()
  const transaction = database.transaction([usersStoreName, credentialsStoreName, passwordRecoveriesStoreName, metaStoreName], 'readwrite')
  const usersStore = transaction.objectStore(usersStoreName)
  const credentialsStore = transaction.objectStore(credentialsStoreName)
  const passwordRecoveriesStore = transaction.objectStore(passwordRecoveriesStoreName)
  const metaStore = transaction.objectStore(metaStoreName)

  usersStore.clear()
  credentialsStore.clear()
  passwordRecoveriesStore.clear()

  state.users.forEach((user) => usersStore.put(user))
  state.credentials.forEach((credential) => credentialsStore.put(credential))
  state.passwordRecoveries?.forEach((recovery) => passwordRecoveriesStore.put(recovery))
  metaStore.put({ key: nextUserCounterKey, value: state.nextUserCounter })

  await waitForTransaction(transaction)
  database.close()
}

const writeState = async (state: MockRepositoryState) => {
  const stableState = normalizeRepositoryState(state)
  setCache(stableState)

  if (hasIndexedDb()) {
    await writeIndexedDbState(stableState)
    return
  }

  memoryState = {
    users: cloneUsers(stableState.users),
    credentials: cloneCredentials(stableState.credentials),
    passwordRecoveries: clonePasswordRecoveries(stableState.passwordRecoveries),
    nextUserCounter: stableState.nextUserCounter,
  }
}

export const ensureMockUsersRepository = async (seed: MockRepositorySeed) => {
  if (initialized) return

  const persistentState = hasIndexedDb() ? await readIndexedDbState() : memoryState

  if (persistentState) {
    setCache(persistentState)
  } else {
    await writeState(await createSeedState(seed))
  }

  initialized = true
}

export const resetMockUsersRepository = async (seed: MockRepositorySeed) => {
  const seedState = await createSeedState(seed)
  await writeState(seedState)
  initialized = true
}

export const reloadMockUsersRepository = async (seed: MockRepositorySeed) => {
  initialized = false
  await ensureMockUsersRepository(seed)
}

const writeCurrentState = async (
  overrides: Partial<Pick<MockRepositoryState, 'credentials' | 'passwordRecoveries' | 'users' | 'nextUserCounter'>>,
) => {
  await writeState({
    users: overrides.users ?? cloneUsers(usersCache),
    credentials: overrides.credentials ?? cloneCredentials(credentialsCache),
    passwordRecoveries: overrides.passwordRecoveries ?? clonePasswordRecoveries(passwordRecoveriesCache),
    nextUserCounter: overrides.nextUserCounter ?? nextUserCounterCache,
  })
}

const updatePasswordRecovery = async (recovery: MockPasswordRecoveryRecord) => {
  await writeCurrentState({
    passwordRecoveries: passwordRecoveriesCache.map((entry) => (
      entry.userId === recovery.userId ? recovery : entry
    )),
  })
}

const createPasswordRecoveryFailure = (reason: MockPasswordRecoveryFailureReason): MockPasswordRecoveryFailure => ({
  ok: false,
  reason,
})

export const createMockPasswordRecovery = async ({
  userId,
  email,
  code,
  nowMs = Date.now(),
}: {
  userId: string
  email: string
  code: string
  nowMs?: number
}) => {
  const normalizedEmail = normalizeEmail(email)
  const codeSalt = createSalt()
  const createdAt = new Date(nowMs).toISOString()
  const recovery: MockPasswordRecoveryRecord = {
    userId,
    email: normalizedEmail,
    codeHash: await derivePasswordHash(code, codeSalt),
    codeSalt,
    codeIterations: credentialIterations,
    createdAt,
    expiresAt: new Date(nowMs + passwordRecoveryExpirationMs).toISOString(),
    attempts: 0,
    maxAttempts: maxPasswordRecoveryAttempts,
    usedAt: null,
    invalidatedReason: null,
    resetTokenHash: null,
    resetTokenSalt: null,
    resetTokenIterations: null,
    resetTokenExpiresAt: null,
    resetTokenUsedAt: null,
  }

  await writeCurrentState({
    passwordRecoveries: [
      ...passwordRecoveriesCache.filter((entry) => entry.userId !== userId && entry.email !== normalizedEmail),
      recovery,
    ],
  })

  return { ...recovery }
}

export const verifyMockPasswordRecoveryCode = async ({
  email,
  code,
  nowMs = Date.now(),
}: {
  email: string
  code: string
  nowMs?: number
}): Promise<MockPasswordRecoveryVerificationResult> => {
  const normalizedEmail = normalizeEmail(email)
  const recovery = passwordRecoveriesCache.find((entry) => entry.email === normalizedEmail)
  const nowIso = new Date(nowMs).toISOString()

  if (!recovery) {
    return createPasswordRecoveryFailure('invalid-code')
  }

  if (recovery.invalidatedReason === 'too-many-attempts') {
    return createPasswordRecoveryFailure('too-many-attempts')
  }

  if (recovery.invalidatedReason === 'expired-code') {
    return createPasswordRecoveryFailure('expired-code')
  }

  if (recovery.usedAt) {
    return createPasswordRecoveryFailure('invalid-code')
  }

  if (new Date(recovery.expiresAt).getTime() <= nowMs) {
    await updatePasswordRecovery({
      ...recovery,
      usedAt: nowIso,
      invalidatedReason: 'expired-code',
    })
    return createPasswordRecoveryFailure('expired-code')
  }

  const codeHash = await derivePasswordHash(code.trim(), recovery.codeSalt, recovery.codeIterations)

  if (codeHash !== recovery.codeHash) {
    const attempts = recovery.attempts + 1
    const hasTooManyAttempts = attempts >= recovery.maxAttempts

    await updatePasswordRecovery({
      ...recovery,
      attempts,
      usedAt: hasTooManyAttempts ? nowIso : null,
      invalidatedReason: hasTooManyAttempts ? 'too-many-attempts' : null,
    })

    return createPasswordRecoveryFailure(hasTooManyAttempts ? 'too-many-attempts' : 'invalid-code')
  }

  const resetToken = createResetToken()
  const resetTokenSalt = createSalt()

  await updatePasswordRecovery({
    ...recovery,
    usedAt: nowIso,
    resetTokenHash: await derivePasswordHash(resetToken, resetTokenSalt),
    resetTokenSalt,
    resetTokenIterations: credentialIterations,
    resetTokenExpiresAt: new Date(nowMs + resetTokenExpirationMs).toISOString(),
    resetTokenUsedAt: null,
  })

  return {
    ok: true,
    resetToken,
  }
}

export const resetMockPasswordWithToken = async ({
  resetToken,
  newPassword,
  nowMs = Date.now(),
}: {
  resetToken: string
  newPassword: string
  nowMs?: number
}): Promise<MockPasswordRecoveryResetResult> => {
  const trimmedToken = resetToken.trim()

  if (!trimmedToken) {
    return createPasswordRecoveryFailure('invalid-token')
  }

  let matchedRecovery: MockPasswordRecoveryRecord | undefined

  for (const recovery of passwordRecoveriesCache) {
    if (!recovery.resetTokenHash || !recovery.resetTokenSalt || !recovery.resetTokenIterations) continue

    const tokenHash = await derivePasswordHash(trimmedToken, recovery.resetTokenSalt, recovery.resetTokenIterations)
    if (tokenHash === recovery.resetTokenHash) {
      matchedRecovery = recovery
      break
    }
  }

  if (!matchedRecovery || matchedRecovery.resetTokenUsedAt || !matchedRecovery.resetTokenExpiresAt) {
    return createPasswordRecoveryFailure('invalid-token')
  }

  if (new Date(matchedRecovery.resetTokenExpiresAt).getTime() <= nowMs) {
    await updatePasswordRecovery({
      ...matchedRecovery,
      resetTokenUsedAt: new Date(nowMs).toISOString(),
      invalidatedReason: 'invalid-token',
    })
    return createPasswordRecoveryFailure('invalid-token')
  }

  const user = usersCache.find((entry) => entry.id === matchedRecovery.userId)

  if (!user) {
    return createPasswordRecoveryFailure('invalid-token')
  }

  const credential = credentialsCache.find((entry) => entry.userId === matchedRecovery.userId)
  const updatedCredential = await createMockCredentialRecord({
    userId: matchedRecovery.userId,
    email: credential?.email ?? user.email,
    password: newPassword,
  })

  await writeCurrentState({
    credentials: credential
      ? credentialsCache.map((entry) => (entry.userId === credential.userId ? updatedCredential : entry))
      : [...credentialsCache, updatedCredential],
    passwordRecoveries: passwordRecoveriesCache.map((entry) => (
      entry.userId === matchedRecovery.userId
        ? { ...matchedRecovery, resetTokenUsedAt: new Date(nowMs).toISOString() }
        : entry
    )),
  })

  return { ok: true }
}

export const expireMockPasswordRecoveryForEmail = async (email: string, nowMs = Date.now()) => {
  const normalizedEmail = normalizeEmail(email)
  await writeCurrentState({
    passwordRecoveries: passwordRecoveriesCache.map((entry) => (
      entry.email === normalizedEmail
        ? { ...entry, expiresAt: new Date(nowMs - 1000).toISOString() }
        : entry
    )),
  })
}

export const getMockUsersCache = () => usersCache
export const getMockCredentialsCache = () => credentialsCache
export const getMockPasswordRecoveriesCache = () => passwordRecoveriesCache
export const getNextUserCounterCache = () => nextUserCounterCache

export const replaceMockUsers = async (users: User[], nextUserCounter = nextUserCounterCache) => {
  await writeState({
    users: cloneUsers(users),
    credentials: cloneCredentials(credentialsCache),
    passwordRecoveries: clonePasswordRecoveries(passwordRecoveriesCache),
    nextUserCounter,
  })
}

export const replaceMockCredentials = async (credentials: MockCredentialRecord[]) => {
  await writeState({
    users: cloneUsers(usersCache),
    credentials: cloneCredentials(credentials),
    passwordRecoveries: clonePasswordRecoveries(passwordRecoveriesCache),
    nextUserCounter: nextUserCounterCache,
  })
}

export const replaceMockRepositoryState = async (state: MockRepositoryState) => {
  await writeState({
    ...state,
    passwordRecoveries: state.passwordRecoveries ?? passwordRecoveriesCache,
  })
}
