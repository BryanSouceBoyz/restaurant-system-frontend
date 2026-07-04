import { http, HttpResponse } from 'msw'
import type { HttpResponseResolver } from 'msw'
import type {
  CreateMenuCategoryPayload,
  CreateMenuItemPayload,
  MenuCategory,
  MenuCategoryStatus,
  MenuItem,
  MenuItemAvailability,
  MenuItemStatus,
  MenuListParams,
  MenuSortBy,
  MenuSortDirection,
  ReorderMenuCategoriesPayload,
  UpdateMenuCategoryPayload,
  UpdateMenuCategoryStatusPayload,
  UpdateMenuItemAvailabilityPayload,
  UpdateMenuItemFeaturedPayload,
  UpdateMenuItemPayload,
  UpdateMenuItemStatusPayload,
} from '../features/menu/types/menu-types'
import { MENU_ITEM_AVAILABILITIES, MENU_ITEM_STATUSES } from '../features/menu/types/menu-types'
import { calculateMenuStats, normalizeText } from '../features/menu/utils/menu-utils'
import { menuRepositorySeed } from './menu-seed'
import {
  ensureMockMenuRepository,
  getMockMenuCategoriesCache,
  getMockMenuItemsCache,
  getNextMenuCategoryCounterCache,
  getNextMenuItemCounterCache,
  reloadMockMenuRepository,
  replaceMockMenuRepositoryState,
  resetMockMenuRepository,
} from './mock-menu-repository'

let categoriesData: MenuCategory[] = []
let itemsData: MenuItem[] = []
let nextCategoryCounter = menuRepositorySeed.nextCategoryCounter
let nextItemCounter = menuRepositorySeed.nextItemCounter

const getMockFailureMessage = (error: unknown) => {
  if (error instanceof DOMException && error.name === 'QuotaExceededError') {
    return 'No se pudo guardar el menú mock porque IndexedDB no tiene espacio suficiente.'
  }

  if (error instanceof Error && (error.name === 'NotFoundError' || /object store/iu.test(error.message))) {
    return 'La base mock de menú tenía una estructura anterior. Recarga la página e inténtalo nuevamente.'
  }

  return 'No se pudo completar la operación mock del menú.'
}

const withMenuMockErrorResponse = (resolver: HttpResponseResolver): HttpResponseResolver => async (info) => {
  try {
    return await resolver(info)
  } catch (error) {
    return HttpResponse.json({ message: getMockFailureMessage(error) }, { status: 500 })
  }
}

const cloneCategories = (categories: MenuCategory[]) => categories.map((category) => ({ ...category }))
const cloneItems = (items: MenuItem[]) => items.map((item) => ({
  ...item,
  allergens: [...item.allergens],
  dietaryTags: [...item.dietaryTags],
  activity: item.activity.map((activity) => ({ ...activity })),
}))

const withItemCounts = (categories: MenuCategory[]) => (
  categories.map((category) => ({
    ...category,
    itemCount: itemsData.filter((item) => item.categoryId === category.id).length,
  }))
)

const syncMenuCacheFromRepository = () => {
  itemsData = cloneItems(getMockMenuItemsCache())
  categoriesData = withItemCounts(cloneCategories(getMockMenuCategoriesCache()))
  nextCategoryCounter = getNextMenuCategoryCounterCache()
  nextItemCounter = getNextMenuItemCounterCache()
}

const ensureMockMenuData = async () => {
  await ensureMockMenuRepository(menuRepositorySeed)
  syncMenuCacheFromRepository()
}

const persistMockMenuData = async () => {
  const categories = withItemCounts(categoriesData)
  await replaceMockMenuRepositoryState({
    categories,
    items: itemsData,
    nextCategoryCounter,
    nextItemCounter,
  })
  syncMenuCacheFromRepository()
}

export const resetMockMenuData = async () => {
  await resetMockMenuRepository(menuRepositorySeed)
  syncMenuCacheFromRepository()
}

export const reloadMockMenuData = async () => {
  await reloadMockMenuRepository(menuRepositorySeed)
  syncMenuCacheFromRepository()
}

export const getMockMenuCategoriesSnapshot = () => withItemCounts(cloneCategories(categoriesData))
export const getMockMenuItemsSnapshot = () => cloneItems(itemsData)

const getStableImageUrl = (imageUrl?: string) => (imageUrl?.startsWith('blob:') ? undefined : imageUrl)

const getQueryNumber = (value: string | null, fallback: number) => {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

const isStatus = (value: string | null): value is MenuItemStatus => (
  Boolean(value && MENU_ITEM_STATUSES.includes(value as MenuItemStatus))
)

const isAvailability = (value: string | null): value is MenuItemAvailability => (
  Boolean(value && MENU_ITEM_AVAILABILITIES.includes(value as MenuItemAvailability))
)

const isSortBy = (value: string | null): value is MenuSortBy => (
  value === 'name' ||
  value === 'category' ||
  value === 'price' ||
  value === 'preparationTimeMinutes' ||
  value === 'status' ||
  value === 'availability' ||
  value === 'createdAt'
)

const isSortDirection = (value: string | null): value is MenuSortDirection => value === 'asc' || value === 'desc'

const isCategoryStatus = (value: string): value is MenuCategoryStatus => value === 'active' || value === 'inactive'

const getCategoryName = (categoryId: string) => (
  categoriesData.find((category) => category.id === categoryId)?.name ?? ''
)

const hasDuplicateCategoryName = (name: string, currentId?: string) => {
  const normalizedName = normalizeText(name)
  return categoriesData.some((category) => normalizeText(category.name) === normalizedName && category.id !== currentId)
}

const hasDuplicateItemName = (name: string, categoryId: string, currentId?: string) => {
  const normalizedName = normalizeText(name)
  return itemsData.some((item) => (
    item.categoryId === categoryId &&
    normalizeText(item.name) === normalizedName &&
    item.id !== currentId
  ))
}

const getListParams = (url: URL): MenuListParams => {
  const featuredParam = url.searchParams.get('featured')

  return {
    page: getQueryNumber(url.searchParams.get('page'), 1),
    pageSize: getQueryNumber(url.searchParams.get('pageSize'), 10),
    search: url.searchParams.get('search')?.trim() || undefined,
    categoryId: url.searchParams.get('categoryId') || undefined,
    status: isStatus(url.searchParams.get('status')) ? url.searchParams.get('status') as MenuItemStatus : undefined,
    availability: isAvailability(url.searchParams.get('availability')) ? url.searchParams.get('availability') as MenuItemAvailability : undefined,
    featured: featuredParam === 'true' ? true : featuredParam === 'false' ? false : undefined,
    sortBy: isSortBy(url.searchParams.get('sortBy')) ? url.searchParams.get('sortBy') as MenuSortBy : 'createdAt',
    sortDirection: isSortDirection(url.searchParams.get('sortDirection')) ? url.searchParams.get('sortDirection') as MenuSortDirection : 'desc',
  }
}

const filterItems = (params: MenuListParams) => (
  itemsData.filter((item) => {
    const search = normalizeText(params.search ?? '')
    const matchesSearch = search
      ? [item.name, item.description, getCategoryName(item.categoryId)].some((value) => normalizeText(value).includes(search))
      : true
    const matchesCategory = params.categoryId ? item.categoryId === params.categoryId : true
    const matchesStatus = params.status ? item.status === params.status : true
    const matchesAvailability = params.availability ? item.availability === params.availability : true
    const matchesFeatured = typeof params.featured === 'boolean' ? item.featured === params.featured : true

    return matchesSearch && matchesCategory && matchesStatus && matchesAvailability && matchesFeatured
  })
)

const sortItems = (items: MenuItem[], sortBy: MenuSortBy, direction: MenuSortDirection) => {
  const multiplier = direction === 'asc' ? 1 : -1

  return [...items].sort((first, second) => {
    if (sortBy === 'name') return first.name.localeCompare(second.name, 'es') * multiplier
    if (sortBy === 'category') return getCategoryName(first.categoryId).localeCompare(getCategoryName(second.categoryId), 'es') * multiplier
    if (sortBy === 'price') return (first.price - second.price) * multiplier
    if (sortBy === 'preparationTimeMinutes') return (first.preparationTimeMinutes - second.preparationTimeMinutes) * multiplier
    if (sortBy === 'status') return first.status.localeCompare(second.status) * multiplier
    if (sortBy === 'availability') return first.availability.localeCompare(second.availability) * multiplier
    return (new Date(first.createdAt).getTime() - new Date(second.createdAt).getTime()) * multiplier
  })
}

const validateItemPayload = (body: CreateMenuItemPayload | UpdateMenuItemPayload, currentId?: string) => {
  const category = categoriesData.find((entry) => entry.id === body.categoryId)

  if (!category || category.status !== 'active') {
    return 'Selecciona una categoría activa.'
  }

  if (hasDuplicateItemName(body.name, body.categoryId, currentId)) {
    return 'Ya existe un plato con ese nombre en esta categoría.'
  }

  if (body.price <= 0) {
    return 'El precio debe ser mayor que cero.'
  }

  if (body.preparationTimeMinutes < 1 || body.preparationTimeMinutes > 180) {
    return 'El tiempo de preparación debe estar entre 1 y 180 minutos.'
  }

  if (body.imageUrl?.startsWith('blob:')) {
    return 'La imagen debe guardarse como Data URL, no como blob temporal.'
  }

  return ''
}

const createItemActivity = (description: string) => ({
  id: `menu-activity-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  description,
  createdAt: new Date().toISOString(),
})

export const menuHandlers = [
  http.get('/api/menu/categories', withMenuMockErrorResponse(async () => {
    await ensureMockMenuData()
    return HttpResponse.json(withItemCounts(categoriesData).sort((first, second) => first.displayOrder - second.displayOrder))
  })),

  http.post('/api/menu/categories', withMenuMockErrorResponse(async ({ request }) => {
    await ensureMockMenuData()
    const body = await request.json() as CreateMenuCategoryPayload

    if (hasDuplicateCategoryName(body.name)) {
      return HttpResponse.json({ message: 'Ya existe una categoría con ese nombre.' }, { status: 409 })
    }

    const now = new Date().toISOString()
    const category: MenuCategory = {
      id: `category-${nextCategoryCounter}`,
      name: body.name.trim(),
      description: body.description?.trim() || undefined,
      status: body.status,
      displayOrder: categoriesData.length + 1,
      itemCount: 0,
      createdAt: now,
      updatedAt: now,
    }

    nextCategoryCounter += 1
    categoriesData = [...categoriesData, category]
    await persistMockMenuData()
    return HttpResponse.json(category, { status: 201 })
  })),

  http.put('/api/menu/categories/:id', withMenuMockErrorResponse(async ({ params, request }) => {
    await ensureMockMenuData()
    const { id } = params as { id: string }
    const body = await request.json() as UpdateMenuCategoryPayload
    const category = categoriesData.find((entry) => entry.id === id)

    if (!category) return HttpResponse.json({ message: 'Categoría no encontrada.' }, { status: 404 })

    if (hasDuplicateCategoryName(body.name, id)) {
      return HttpResponse.json({ message: 'Ya existe una categoría con ese nombre.' }, { status: 409 })
    }

    const updatedCategory: MenuCategory = {
      ...category,
      name: body.name.trim(),
      description: body.description?.trim() || undefined,
      status: body.status,
      updatedAt: new Date().toISOString(),
    }

    categoriesData = categoriesData.map((entry) => (entry.id === id ? updatedCategory : entry))
    await persistMockMenuData()
    return HttpResponse.json(updatedCategory)
  })),

  http.patch('/api/menu/categories/:id/status', withMenuMockErrorResponse(async ({ params, request }) => {
    await ensureMockMenuData()
    const { id } = params as { id: string }
    const body = await request.json() as UpdateMenuCategoryStatusPayload
    const category = categoriesData.find((entry) => entry.id === id)

    if (!category) return HttpResponse.json({ message: 'Categoría no encontrada.' }, { status: 404 })
    if (!isCategoryStatus(body.status)) return HttpResponse.json({ message: 'Estado de categoría no válido.' }, { status: 400 })

    const updatedCategory = { ...category, status: body.status, updatedAt: new Date().toISOString() }
    categoriesData = categoriesData.map((entry) => (entry.id === id ? updatedCategory : entry))
    await persistMockMenuData()
    return HttpResponse.json(updatedCategory)
  })),

  http.patch('/api/menu/categories/reorder', withMenuMockErrorResponse(async ({ request }) => {
    await ensureMockMenuData()
    const body = await request.json() as ReorderMenuCategoriesPayload
    const categoryById = new Map(categoriesData.map((category) => [category.id, category]))

    if (body.orderedIds.length !== categoriesData.length || body.orderedIds.some((id) => !categoryById.has(id))) {
      return HttpResponse.json({ message: 'El orden enviado no coincide con las categorías actuales.' }, { status: 400 })
    }

    categoriesData = body.orderedIds.map((id, index) => ({
      ...categoryById.get(id) as MenuCategory,
      displayOrder: index + 1,
      updatedAt: new Date().toISOString(),
    }))
    await persistMockMenuData()
    return HttpResponse.json(withItemCounts(categoriesData))
  })),

  http.delete('/api/menu/categories/:id', withMenuMockErrorResponse(async ({ params }) => {
    await ensureMockMenuData()
    const { id } = params as { id: string }
    const category = categoriesData.find((entry) => entry.id === id)

    if (!category) return HttpResponse.json({ message: 'Categoría no encontrada.' }, { status: 404 })

    if (itemsData.some((item) => item.categoryId === id)) {
      return HttpResponse.json(
        { message: 'No puedes eliminar una categoría que contiene platos. Mueve o elimina sus platos primero.' },
        { status: 409 },
      )
    }

    categoriesData = categoriesData
      .filter((entry) => entry.id !== id)
      .map((entry, index) => ({ ...entry, displayOrder: index + 1 }))
    await persistMockMenuData()
    return new HttpResponse(null, { status: 204 })
  })),

  http.get('/api/menu/items', withMenuMockErrorResponse(async ({ request }) => {
    await ensureMockMenuData()
    const params = getListParams(new URL(request.url))
    const filteredItems = filterItems(params)
    const sortedItems = sortItems(filteredItems, params.sortBy, params.sortDirection)
    const totalItems = sortedItems.length
    const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / params.pageSize)
    const start = (params.page - 1) * params.pageSize

    return HttpResponse.json({
      items: sortedItems.slice(start, start + params.pageSize),
      page: params.page,
      pageSize: params.pageSize,
      totalItems,
      totalPages,
    })
  })),

  http.get('/api/menu/items/:id', withMenuMockErrorResponse(async ({ params }) => {
    await ensureMockMenuData()
    const { id } = params as { id: string }
    const item = itemsData.find((entry) => entry.id === id)

    if (!item) return HttpResponse.json({ message: 'Plato no encontrado.' }, { status: 404 })

    return HttpResponse.json(item)
  })),

  http.post('/api/menu/items', withMenuMockErrorResponse(async ({ request }) => {
    await ensureMockMenuData()
    const body = await request.json() as CreateMenuItemPayload
    const validationMessage = validateItemPayload(body)

    if (validationMessage) return HttpResponse.json({ message: validationMessage }, { status: 400 })

    const now = new Date().toISOString()
    const item: MenuItem = {
      id: `item-${nextItemCounter}`,
      ...body,
      name: body.name.trim(),
      description: body.description.trim(),
      imageUrl: getStableImageUrl(body.imageUrl),
      activeOrderReferences: 0,
      createdAt: now,
      updatedAt: now,
      activity: [createItemActivity('Plato creado desde administración.')],
    }

    nextItemCounter += 1
    itemsData = [item, ...itemsData]
    await persistMockMenuData()
    return HttpResponse.json(item, { status: 201 })
  })),

  http.put('/api/menu/items/:id', withMenuMockErrorResponse(async ({ params, request }) => {
    await ensureMockMenuData()
    const { id } = params as { id: string }
    const body = await request.json() as UpdateMenuItemPayload
    const currentItem = itemsData.find((entry) => entry.id === id)

    if (!currentItem) return HttpResponse.json({ message: 'Plato no encontrado.' }, { status: 404 })

    const validationMessage = validateItemPayload(body, id)
    if (validationMessage) return HttpResponse.json({ message: validationMessage }, { status: 400 })

    const updatedItem: MenuItem = {
      ...currentItem,
      ...body,
      name: body.name.trim(),
      description: body.description.trim(),
      imageUrl: getStableImageUrl(body.imageUrl),
      activeOrderReferences: currentItem.activeOrderReferences,
      updatedAt: new Date().toISOString(),
      activity: [createItemActivity('Plato actualizado desde administración.'), ...currentItem.activity],
    }

    itemsData = itemsData.map((entry) => (entry.id === id ? updatedItem : entry))
    await persistMockMenuData()
    return HttpResponse.json(updatedItem)
  })),

  http.patch('/api/menu/items/:id/status', withMenuMockErrorResponse(async ({ params, request }) => {
    await ensureMockMenuData()
    const { id } = params as { id: string }
    const body = await request.json() as UpdateMenuItemStatusPayload
    const currentItem = itemsData.find((entry) => entry.id === id)

    if (!currentItem) return HttpResponse.json({ message: 'Plato no encontrado.' }, { status: 404 })
    if (!isStatus(body.status)) return HttpResponse.json({ message: 'Estado de plato no válido.' }, { status: 400 })

    const updatedItem: MenuItem = {
      ...currentItem,
      status: body.status,
      updatedAt: new Date().toISOString(),
      activity: [createItemActivity(`Estado cambiado a ${body.status}.`), ...currentItem.activity],
    }

    itemsData = itemsData.map((entry) => (entry.id === id ? updatedItem : entry))
    await persistMockMenuData()
    return HttpResponse.json(updatedItem)
  })),

  http.patch('/api/menu/items/:id/availability', withMenuMockErrorResponse(async ({ params, request }) => {
    await ensureMockMenuData()
    const { id } = params as { id: string }
    const body = await request.json() as UpdateMenuItemAvailabilityPayload
    const currentItem = itemsData.find((entry) => entry.id === id)

    if (!currentItem) return HttpResponse.json({ message: 'Plato no encontrado.' }, { status: 404 })
    if (!isAvailability(body.availability)) return HttpResponse.json({ message: 'Disponibilidad no válida.' }, { status: 400 })

    const updatedItem: MenuItem = {
      ...currentItem,
      availability: body.availability,
      updatedAt: new Date().toISOString(),
      activity: [createItemActivity(`Disponibilidad cambiada a ${body.availability}.`), ...currentItem.activity],
    }

    itemsData = itemsData.map((entry) => (entry.id === id ? updatedItem : entry))
    await persistMockMenuData()
    return HttpResponse.json(updatedItem)
  })),

  http.patch('/api/menu/items/:id/featured', withMenuMockErrorResponse(async ({ params, request }) => {
    await ensureMockMenuData()
    const { id } = params as { id: string }
    const body = await request.json() as UpdateMenuItemFeaturedPayload
    const currentItem = itemsData.find((entry) => entry.id === id)

    if (!currentItem) return HttpResponse.json({ message: 'Plato no encontrado.' }, { status: 404 })

    const updatedItem: MenuItem = {
      ...currentItem,
      featured: Boolean(body.featured),
      updatedAt: new Date().toISOString(),
      activity: [createItemActivity(body.featured ? 'Marcado como destacado.' : 'Retirado de destacados.'), ...currentItem.activity],
    }

    itemsData = itemsData.map((entry) => (entry.id === id ? updatedItem : entry))
    await persistMockMenuData()
    return HttpResponse.json(updatedItem)
  })),

  http.delete('/api/menu/items/:id', withMenuMockErrorResponse(async ({ params }) => {
    await ensureMockMenuData()
    const { id } = params as { id: string }
    const item = itemsData.find((entry) => entry.id === id)

    if (!item) return HttpResponse.json({ message: 'Plato no encontrado.' }, { status: 404 })

    if (item.activeOrderReferences > 0) {
      return HttpResponse.json(
        { message: 'Este plato está asociado a pedidos activos. Finaliza los pedidos o desactiva el plato antes de eliminarlo.' },
        { status: 409 },
      )
    }

    itemsData = itemsData.filter((entry) => entry.id !== id)
    await persistMockMenuData()
    return new HttpResponse(null, { status: 204 })
  })),

  http.get('/api/menu/stats', withMenuMockErrorResponse(async () => {
    await ensureMockMenuData()
    return HttpResponse.json(calculateMenuStats(itemsData, categoriesData))
  })),
]
