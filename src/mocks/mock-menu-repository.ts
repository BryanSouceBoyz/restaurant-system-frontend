import type { MenuCategory, MenuItem } from '../features/menu/types/menu-types'

interface MockMenuRepositorySeed {
  categories: MenuCategory[]
  items: MenuItem[]
  nextCategoryCounter: number
  nextItemCounter: number
}

interface MockMenuRepositoryState {
  categories: MenuCategory[]
  items: MenuItem[]
  nextCategoryCounter: number
  nextItemCounter: number
}

const dbName = 'restaurant-system-menu-repository'
const dbVersion = 2
const categoriesStoreName = 'categories'
const itemsStoreName = 'items'
const metaStoreName = 'meta'
const nextCategoryCounterKey = 'nextCategoryCounter'
const nextItemCounterKey = 'nextItemCounter'

let initialized = false
let categoriesCache: MenuCategory[] = []
let itemsCache: MenuItem[] = []
let nextCategoryCounterCache = 1
let nextItemCounterCache = 1
let memoryState: MockMenuRepositoryState | null = null

const getStableImageUrl = (imageUrl?: string) => (imageUrl?.startsWith('blob:') ? undefined : imageUrl)

const cloneCategories = (categories: MenuCategory[]): MenuCategory[] => (
  categories.map((category) => ({ ...category }))
)

const cloneItems = (items: MenuItem[]): MenuItem[] => (
  items.map((item) => ({
    ...item,
    imageUrl: getStableImageUrl(item.imageUrl),
    allergens: [...item.allergens],
    dietaryTags: [...item.dietaryTags],
    activity: item.activity.map((activity) => ({ ...activity })),
  }))
)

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

      if (!database.objectStoreNames.contains(categoriesStoreName)) {
        database.createObjectStore(categoriesStoreName, { keyPath: 'id' })
      }

      let itemsStore: IDBObjectStore | undefined
      if (!database.objectStoreNames.contains(itemsStoreName)) {
        itemsStore = database.createObjectStore(itemsStoreName, { keyPath: 'id' })
      } else {
        itemsStore = transaction?.objectStore(itemsStoreName)
      }

      if (itemsStore && !itemsStore.indexNames.contains('categoryId')) {
        itemsStore.createIndex('categoryId', 'categoryId', { unique: false })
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
    request.onblocked = () => reject(new Error('IndexedDB bloqueó la migración del repositorio mock de menú.'))
  })

const setCache = (state: MockMenuRepositoryState) => {
  categoriesCache = cloneCategories(state.categories)
  itemsCache = cloneItems(state.items)
  nextCategoryCounterCache = state.nextCategoryCounter
  nextItemCounterCache = state.nextItemCounter
}

const normalizeState = (state: MockMenuRepositoryState): MockMenuRepositoryState => ({
  categories: cloneCategories(state.categories),
  items: cloneItems(state.items),
  nextCategoryCounter: state.nextCategoryCounter,
  nextItemCounter: state.nextItemCounter,
})

const readIndexedDbState = async (): Promise<MockMenuRepositoryState | null> => {
  if (!hasIndexedDb()) return null

  const database = await openDatabase()
  const transaction = database.transaction([categoriesStoreName, itemsStoreName, metaStoreName], 'readonly')
  const transactionDone = waitForTransaction(transaction)
  const categories = await requestToPromise(transaction.objectStore(categoriesStoreName).getAll()) as MenuCategory[]
  const items = await requestToPromise(transaction.objectStore(itemsStoreName).getAll()) as MenuItem[]
  const nextCategoryMeta = await requestToPromise(transaction.objectStore(metaStoreName).get(nextCategoryCounterKey)) as { key: string; value: number } | undefined
  const nextItemMeta = await requestToPromise(transaction.objectStore(metaStoreName).get(nextItemCounterKey)) as { key: string; value: number } | undefined
  await transactionDone
  database.close()

  if (categories.length === 0 && items.length === 0) return null

  return {
    categories: cloneCategories(categories),
    items: cloneItems(items),
    nextCategoryCounter: nextCategoryMeta?.value ?? categories.length + 1,
    nextItemCounter: nextItemMeta?.value ?? items.length + 1,
  }
}

const writeIndexedDbState = async (state: MockMenuRepositoryState) => {
  if (!hasIndexedDb()) return

  const database = await openDatabase()
  const transaction = database.transaction([categoriesStoreName, itemsStoreName, metaStoreName], 'readwrite')
  const transactionDone = waitForTransaction(transaction)
  const categoriesStore = transaction.objectStore(categoriesStoreName)
  const itemsStore = transaction.objectStore(itemsStoreName)
  const metaStore = transaction.objectStore(metaStoreName)

  categoriesStore.clear()
  itemsStore.clear()

  state.categories.forEach((category) => categoriesStore.put(category))
  state.items.forEach((item) => itemsStore.put(item))
  metaStore.put({ key: nextCategoryCounterKey, value: state.nextCategoryCounter })
  metaStore.put({ key: nextItemCounterKey, value: state.nextItemCounter })

  await transactionDone
  database.close()
}

const writeState = async (state: MockMenuRepositoryState) => {
  const stableState = normalizeState(state)
  setCache(stableState)

  if (hasIndexedDb()) {
    await writeIndexedDbState(stableState)
    return
  }

  memoryState = normalizeState(stableState)
}

export const ensureMockMenuRepository = async (seed: MockMenuRepositorySeed) => {
  if (initialized) return

  const persistentState = hasIndexedDb() ? await readIndexedDbState() : memoryState

  if (persistentState) {
    setCache(persistentState)
  } else {
    await writeState(seed)
  }

  initialized = true
}

export const resetMockMenuRepository = async (seed: MockMenuRepositorySeed) => {
  await writeState(seed)
  initialized = true
}

export const reloadMockMenuRepository = async (seed: MockMenuRepositorySeed) => {
  initialized = false
  await ensureMockMenuRepository(seed)
}

export const replaceMockMenuRepositoryState = async (state: MockMenuRepositoryState) => {
  await writeState(state)
}

export const getMockMenuCategoriesCache = () => categoriesCache
export const getMockMenuItemsCache = () => itemsCache
export const getNextMenuCategoryCounterCache = () => nextCategoryCounterCache
export const getNextMenuItemCounterCache = () => nextItemCounterCache
