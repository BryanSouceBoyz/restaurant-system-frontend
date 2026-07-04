import { apiClient } from '../../../services/api/client'
import { MENU_ENDPOINTS } from '../../../services/contracts/menu'
import type {
  CreateMenuCategoryPayload,
  CreateMenuItemPayload,
  MenuCategory,
  MenuItem,
  MenuListParams,
  MenuStats,
  PaginatedMenuItemsResponse,
  ReorderMenuCategoriesPayload,
  UpdateMenuCategoryPayload,
  UpdateMenuCategoryStatusPayload,
  UpdateMenuItemAvailabilityPayload,
  UpdateMenuItemFeaturedPayload,
  UpdateMenuItemPayload,
  UpdateMenuItemStatusPayload,
} from '../types/menu-types'

export const getMenuItems = async (params: MenuListParams) => {
  const response = await apiClient.get<PaginatedMenuItemsResponse>(MENU_ENDPOINTS.items.list, { params })
  return response.data
}

export const getMenuItem = async (id: string) => {
  const response = await apiClient.get<MenuItem>(MENU_ENDPOINTS.items.detail(id))
  return response.data
}

export const createMenuItem = async (payload: CreateMenuItemPayload) => {
  const response = await apiClient.post<MenuItem>(MENU_ENDPOINTS.items.create, payload)
  return response.data
}

export const updateMenuItem = async (id: string, payload: UpdateMenuItemPayload) => {
  const response = await apiClient.put<MenuItem>(MENU_ENDPOINTS.items.update(id), payload)
  return response.data
}

export const updateMenuItemStatus = async (id: string, payload: UpdateMenuItemStatusPayload) => {
  const response = await apiClient.patch<MenuItem>(MENU_ENDPOINTS.items.updateStatus(id), payload)
  return response.data
}

export const updateMenuItemAvailability = async (id: string, payload: UpdateMenuItemAvailabilityPayload) => {
  const response = await apiClient.patch<MenuItem>(MENU_ENDPOINTS.items.updateAvailability(id), payload)
  return response.data
}

export const updateMenuItemFeatured = async (id: string, payload: UpdateMenuItemFeaturedPayload) => {
  const response = await apiClient.patch<MenuItem>(MENU_ENDPOINTS.items.updateFeatured(id), payload)
  return response.data
}

export const deleteMenuItem = async (id: string) => {
  await apiClient.delete(MENU_ENDPOINTS.items.delete(id))
}

export const getMenuCategories = async () => {
  const response = await apiClient.get<MenuCategory[]>(MENU_ENDPOINTS.categories.list)
  return response.data
}

export const createMenuCategory = async (payload: CreateMenuCategoryPayload) => {
  const response = await apiClient.post<MenuCategory>(MENU_ENDPOINTS.categories.create, payload)
  return response.data
}

export const updateMenuCategory = async (id: string, payload: UpdateMenuCategoryPayload) => {
  const response = await apiClient.put<MenuCategory>(MENU_ENDPOINTS.categories.update(id), payload)
  return response.data
}

export const updateMenuCategoryStatus = async (id: string, payload: UpdateMenuCategoryStatusPayload) => {
  const response = await apiClient.patch<MenuCategory>(MENU_ENDPOINTS.categories.updateStatus(id), payload)
  return response.data
}

export const reorderMenuCategories = async (payload: ReorderMenuCategoriesPayload) => {
  const response = await apiClient.patch<MenuCategory[]>(MENU_ENDPOINTS.categories.reorder, payload)
  return response.data
}

export const deleteMenuCategory = async (id: string) => {
  await apiClient.delete(MENU_ENDPOINTS.categories.delete(id))
}

export const getMenuStats = async () => {
  const response = await apiClient.get<MenuStats>(MENU_ENDPOINTS.stats)
  return response.data
}
