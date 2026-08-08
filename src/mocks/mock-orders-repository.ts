import type { RestaurantOrder } from '../features/orders/types/order-types'

interface MockOrdersRepositoryState {
  orders: RestaurantOrder[]
  nextOrderCounter: number
  nextLineCounter: number
  nextActivityCounter: number
}

const dbName = 'restaurant-system-orders-repository-v2'
const dbVersion = 1
const ordersStoreName = 'orders'
const metaStoreName = 'meta'
const nextOrderCounterKey = 'nextOrderCounter'
const nextLineCounterKey = 'nextLineCounter'
const nextActivityCounterKey = 'nextActivityCounter'

let initialized = false
let ordersCache: RestaurantOrder[] = []
let nextOrderCounterCache = 1
let nextLineCounterCache = 1
let nextActivityCounterCache = 1
let memoryState: MockOrdersRepositoryState | null = null

const cloneOrders = (orders: RestaurantOrder[]): RestaurantOrder[] => orders.map((order) => ({
  ...order,
  items: order.items.map((item) => ({ ...item })),
  activity: order.activity.map((entry) => ({ ...entry })),
}))

const hasIndexedDb = () => typeof indexedDB !== 'undefined'

const requestToPromise = <T>(request: IDBRequest<T>) => new Promise<T>((resolve, reject) => {
  request.onsuccess = () => resolve(request.result)
  request.onerror = () => reject(request.error)
})

const waitForTransaction = (transaction: IDBTransaction) => new Promise<void>((resolve, reject) => {
  transaction.oncomplete = () => resolve()
  transaction.onerror = () => reject(transaction.error)
  transaction.onabort = () => reject(transaction.error)
})

const openDatabase = () => new Promise<IDBDatabase>((resolve, reject) => {
  const request = indexedDB.open(dbName, dbVersion)

  request.onupgradeneeded = () => {
    const database = request.result
    const transaction = request.transaction

    let ordersStore: IDBObjectStore | undefined
    if (!database.objectStoreNames.contains(ordersStoreName)) {
      ordersStore = database.createObjectStore(ordersStoreName, { keyPath: 'id' })
    } else {
      ordersStore = transaction?.objectStore(ordersStoreName)
    }

    if (ordersStore && !ordersStore.indexNames.contains('tableId')) ordersStore.createIndex('tableId', 'tableId', { unique: false })
    if (ordersStore && !ordersStore.indexNames.contains('waiterId')) ordersStore.createIndex('waiterId', 'waiterId', { unique: false })
    if (ordersStore && !ordersStore.indexNames.contains('status')) ordersStore.createIndex('status', 'status', { unique: false })
    if (!database.objectStoreNames.contains(metaStoreName)) database.createObjectStore(metaStoreName, { keyPath: 'key' })
  }

  request.onsuccess = () => {
    const database = request.result
    database.onversionchange = () => database.close()
    resolve(database)
  }
  request.onerror = () => reject(request.error)
  request.onblocked = () => reject(new Error('IndexedDB bloqueó la migración del repositorio mock de pedidos.'))
})

const normalizeState = (state: MockOrdersRepositoryState): MockOrdersRepositoryState => ({
  orders: cloneOrders(state.orders),
  nextOrderCounter: state.nextOrderCounter,
  nextLineCounter: state.nextLineCounter,
  nextActivityCounter: state.nextActivityCounter,
})

const setCache = (state: MockOrdersRepositoryState) => {
  ordersCache = cloneOrders(state.orders)
  nextOrderCounterCache = state.nextOrderCounter
  nextLineCounterCache = state.nextLineCounter
  nextActivityCounterCache = state.nextActivityCounter
}

const readMetaNumber = async (transaction: IDBTransaction, key: string) => {
  const result = await requestToPromise(transaction.objectStore(metaStoreName).get(key)) as { key: string; value: number } | undefined
  return result?.value
}

const readIndexedDbState = async (): Promise<MockOrdersRepositoryState | null> => {
  if (!hasIndexedDb()) return null
  const database = await openDatabase()
  const transaction = database.transaction([ordersStoreName, metaStoreName], 'readonly')
  const transactionDone = waitForTransaction(transaction)
  const orders = await requestToPromise(transaction.objectStore(ordersStoreName).getAll()) as RestaurantOrder[]
  const nextOrderCounter = await readMetaNumber(transaction, nextOrderCounterKey)
  const nextLineCounter = await readMetaNumber(transaction, nextLineCounterKey)
  const nextActivityCounter = await readMetaNumber(transaction, nextActivityCounterKey)
  await transactionDone
  database.close()

  if (orders.length === 0) return null
  return {
    orders: cloneOrders(orders),
    nextOrderCounter: nextOrderCounter ?? orders.length + 1,
    nextLineCounter: nextLineCounter ?? 1,
    nextActivityCounter: nextActivityCounter ?? 1,
  }
}

const writeIndexedDbState = async (state: MockOrdersRepositoryState) => {
  if (!hasIndexedDb()) return
  const database = await openDatabase()
  const transaction = database.transaction([ordersStoreName, metaStoreName], 'readwrite')
  const transactionDone = waitForTransaction(transaction)
  const ordersStore = transaction.objectStore(ordersStoreName)
  const metaStore = transaction.objectStore(metaStoreName)
  ordersStore.clear()
  state.orders.forEach((order) => ordersStore.put(order))
  metaStore.put({ key: nextOrderCounterKey, value: state.nextOrderCounter })
  metaStore.put({ key: nextLineCounterKey, value: state.nextLineCounter })
  metaStore.put({ key: nextActivityCounterKey, value: state.nextActivityCounter })
  await transactionDone
  database.close()
}

const writeState = async (state: MockOrdersRepositoryState) => {
  const stableState = normalizeState(state)
  setCache(stableState)
  if (hasIndexedDb()) {
    await writeIndexedDbState(stableState)
    return
  }
  memoryState = normalizeState(stableState)
}

export const ensureMockOrdersRepository = async (seed: MockOrdersRepositoryState) => {
  if (initialized) return
  const persistentState = hasIndexedDb() ? await readIndexedDbState() : memoryState
  if (persistentState) setCache(persistentState)
  else await writeState(seed)
  initialized = true
}

export const resetMockOrdersRepository = async (seed: MockOrdersRepositoryState) => {
  await writeState(seed)
  initialized = true
}

export const reloadMockOrdersRepository = async (seed: MockOrdersRepositoryState) => {
  initialized = false
  await ensureMockOrdersRepository(seed)
}

export const replaceMockOrdersRepositoryState = async (state: MockOrdersRepositoryState) => writeState(state)
export const getMockOrdersCache = () => ordersCache
export const getNextOrderCounterCache = () => nextOrderCounterCache
export const getNextOrderLineCounterCache = () => nextLineCounterCache
export const getNextOrderActivityCounterCache = () => nextActivityCounterCache