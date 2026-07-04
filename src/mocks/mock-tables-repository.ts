import type { RestaurantTable, TableActivity, TableArea } from '../features/tables/types/table-types'

interface MockTablesRepositorySeed {
  areas: TableArea[]
  tables: RestaurantTable[]
  activity: TableActivity[]
  nextAreaCounter: number
  nextTableCounter: number
  nextActivityCounter: number
  nextReservationCounter: number
}

type MockTablesRepositoryState = MockTablesRepositorySeed

const dbName = 'restaurant-system-tables-repository'
const dbVersion = 1
const areasStoreName = 'areas'
const tablesStoreName = 'tables'
const activityStoreName = 'tableActivity'
const metaStoreName = 'meta'
const nextAreaCounterKey = 'nextAreaCounter'
const nextTableCounterKey = 'nextTableCounter'
const nextActivityCounterKey = 'nextActivityCounter'
const nextReservationCounterKey = 'nextReservationCounter'

let initialized = false
let areasCache: TableArea[] = []
let tablesCache: RestaurantTable[] = []
let activityCache: TableActivity[] = []
let nextAreaCounterCache = 1
let nextTableCounterCache = 1
let nextActivityCounterCache = 1
let nextReservationCounterCache = 1
let memoryState: MockTablesRepositoryState | null = null

const cloneAreas = (areas: TableArea[]): TableArea[] => areas.map((area) => ({ ...area }))

const cloneTables = (tables: RestaurantTable[]): RestaurantTable[] => (
  tables.map((table) => ({
    ...table,
    reservation: table.reservation ? { ...table.reservation } : undefined,
  }))
)

const cloneActivity = (activity: TableActivity[]): TableActivity[] => activity.map((entry) => ({ ...entry }))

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
      const transaction = request.transaction

      if (!database.objectStoreNames.contains(areasStoreName)) {
        database.createObjectStore(areasStoreName, { keyPath: 'id' })
      }

      let tablesStore: IDBObjectStore | undefined
      if (!database.objectStoreNames.contains(tablesStoreName)) {
        tablesStore = database.createObjectStore(tablesStoreName, { keyPath: 'id' })
      } else {
        tablesStore = transaction?.objectStore(tablesStoreName)
      }

      if (tablesStore && !tablesStore.indexNames.contains('areaId')) {
        tablesStore.createIndex('areaId', 'areaId', { unique: false })
      }

      let activityStore: IDBObjectStore | undefined
      if (!database.objectStoreNames.contains(activityStoreName)) {
        activityStore = database.createObjectStore(activityStoreName, { keyPath: 'id' })
      } else {
        activityStore = transaction?.objectStore(activityStoreName)
      }

      if (activityStore && !activityStore.indexNames.contains('tableId')) {
        activityStore.createIndex('tableId', 'tableId', { unique: false })
      }

      if (!database.objectStoreNames.contains(metaStoreName)) {
        database.createObjectStore(metaStoreName, { keyPath: 'key' })
      }
    }

    request.onsuccess = () => {
      const database = request.result
      database.onversionchange = () => database.close()
      resolve(database)
    }
    request.onerror = () => reject(request.error)
    request.onblocked = () => reject(new Error('IndexedDB bloqueó la migración del repositorio mock de mesas.'))
  })

const setCache = (state: MockTablesRepositoryState) => {
  areasCache = cloneAreas(state.areas)
  tablesCache = cloneTables(state.tables)
  activityCache = cloneActivity(state.activity)
  nextAreaCounterCache = state.nextAreaCounter
  nextTableCounterCache = state.nextTableCounter
  nextActivityCounterCache = state.nextActivityCounter
  nextReservationCounterCache = state.nextReservationCounter
}

const normalizeState = (state: MockTablesRepositoryState): MockTablesRepositoryState => ({
  areas: cloneAreas(state.areas),
  tables: cloneTables(state.tables),
  activity: cloneActivity(state.activity),
  nextAreaCounter: state.nextAreaCounter,
  nextTableCounter: state.nextTableCounter,
  nextActivityCounter: state.nextActivityCounter,
  nextReservationCounter: state.nextReservationCounter,
})

const readMetaNumber = async (transaction: IDBTransaction, key: string) => {
  const result = await requestToPromise(transaction.objectStore(metaStoreName).get(key)) as { key: string; value: number } | undefined
  return result?.value
}

const readIndexedDbState = async (): Promise<MockTablesRepositoryState | null> => {
  if (!hasIndexedDb()) return null

  const database = await openDatabase()
  const transaction = database.transaction([areasStoreName, tablesStoreName, activityStoreName, metaStoreName], 'readonly')
  const transactionDone = waitForTransaction(transaction)
  const areas = await requestToPromise(transaction.objectStore(areasStoreName).getAll()) as TableArea[]
  const tables = await requestToPromise(transaction.objectStore(tablesStoreName).getAll()) as RestaurantTable[]
  const activity = await requestToPromise(transaction.objectStore(activityStoreName).getAll()) as TableActivity[]
  const nextAreaCounter = await readMetaNumber(transaction, nextAreaCounterKey)
  const nextTableCounter = await readMetaNumber(transaction, nextTableCounterKey)
  const nextActivityCounter = await readMetaNumber(transaction, nextActivityCounterKey)
  const nextReservationCounter = await readMetaNumber(transaction, nextReservationCounterKey)
  await transactionDone
  database.close()

  if (areas.length === 0 && tables.length === 0) return null

  return {
    areas: cloneAreas(areas),
    tables: cloneTables(tables),
    activity: cloneActivity(activity),
    nextAreaCounter: nextAreaCounter ?? areas.length + 1,
    nextTableCounter: nextTableCounter ?? tables.length + 1,
    nextActivityCounter: nextActivityCounter ?? activity.length + 1,
    nextReservationCounter: nextReservationCounter ?? 1,
  }
}

const writeIndexedDbState = async (state: MockTablesRepositoryState) => {
  if (!hasIndexedDb()) return

  const database = await openDatabase()
  const transaction = database.transaction([areasStoreName, tablesStoreName, activityStoreName, metaStoreName], 'readwrite')
  const transactionDone = waitForTransaction(transaction)
  const areasStore = transaction.objectStore(areasStoreName)
  const tablesStore = transaction.objectStore(tablesStoreName)
  const activityStore = transaction.objectStore(activityStoreName)
  const metaStore = transaction.objectStore(metaStoreName)

  areasStore.clear()
  tablesStore.clear()
  activityStore.clear()

  state.areas.forEach((area) => areasStore.put(area))
  state.tables.forEach((table) => tablesStore.put(table))
  state.activity.forEach((activity) => activityStore.put(activity))
  metaStore.put({ key: nextAreaCounterKey, value: state.nextAreaCounter })
  metaStore.put({ key: nextTableCounterKey, value: state.nextTableCounter })
  metaStore.put({ key: nextActivityCounterKey, value: state.nextActivityCounter })
  metaStore.put({ key: nextReservationCounterKey, value: state.nextReservationCounter })

  await transactionDone
  database.close()
}

const writeState = async (state: MockTablesRepositoryState) => {
  const stableState = normalizeState(state)
  setCache(stableState)

  if (hasIndexedDb()) {
    await writeIndexedDbState(stableState)
    return
  }

  memoryState = normalizeState(stableState)
}

export const ensureMockTablesRepository = async (seed: MockTablesRepositorySeed) => {
  if (initialized) return

  const persistentState = hasIndexedDb() ? await readIndexedDbState() : memoryState

  if (persistentState) {
    setCache(persistentState)
  } else {
    await writeState(seed)
  }

  initialized = true
}

export const resetMockTablesRepository = async (seed: MockTablesRepositorySeed) => {
  await writeState(seed)
  initialized = true
}

export const reloadMockTablesRepository = async (seed: MockTablesRepositorySeed) => {
  initialized = false
  await ensureMockTablesRepository(seed)
}

export const replaceMockTablesRepositoryState = async (state: MockTablesRepositoryState) => {
  await writeState(state)
}

export const getMockTableAreasCache = () => areasCache
export const getMockTablesCache = () => tablesCache
export const getMockTableActivityCache = () => activityCache
export const getNextTableAreaCounterCache = () => nextAreaCounterCache
export const getNextTableCounterCache = () => nextTableCounterCache
export const getNextTableActivityCounterCache = () => nextActivityCounterCache
export const getNextTableReservationCounterCache = () => nextReservationCounterCache
