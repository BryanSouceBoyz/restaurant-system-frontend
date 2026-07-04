import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createMenuCategory,
  createMenuItem,
  deleteMenuCategory,
  deleteMenuItem,
  getMenuCategories,
  getMenuItem,
  getMenuItems,
  getMenuStats,
  reorderMenuCategories,
  updateMenuCategory,
  updateMenuCategoryStatus,
  updateMenuItem,
  updateMenuItemAvailability,
  updateMenuItemFeatured,
  updateMenuItemStatus,
} from '../api/menu-api'
import type {
  CreateMenuCategoryPayload,
  CreateMenuItemPayload,
  MenuListParams,
  ReorderMenuCategoriesPayload,
  UpdateMenuCategoryPayload,
  UpdateMenuCategoryStatusPayload,
  UpdateMenuItemAvailabilityPayload,
  UpdateMenuItemFeaturedPayload,
  UpdateMenuItemPayload,
  UpdateMenuItemStatusPayload,
} from '../types/menu-types'

export const menuQueryKeys = {
  all: ['menu'] as const,
  lists: () => [...menuQueryKeys.all, 'items'] as const,
  list: (params: MenuListParams) => [...menuQueryKeys.lists(), params] as const,
  details: () => [...menuQueryKeys.all, 'detail'] as const,
  detail: (id: string) => [...menuQueryKeys.details(), id] as const,
  categories: () => [...menuQueryKeys.all, 'categories'] as const,
  stats: () => [...menuQueryKeys.all, 'stats'] as const,
}

const invalidateMenuCollections = (queryClient: ReturnType<typeof useQueryClient>) => {
  void queryClient.invalidateQueries({ queryKey: menuQueryKeys.lists() })
  void queryClient.invalidateQueries({ queryKey: menuQueryKeys.categories() })
  void queryClient.invalidateQueries({ queryKey: menuQueryKeys.stats() })
}

export function useMenuItems(params: MenuListParams) {
  return useQuery({
    queryKey: menuQueryKeys.list(params),
    queryFn: () => getMenuItems(params),
    placeholderData: keepPreviousData,
  })
}

export function useAllMenuItems() {
  return useQuery({
    queryKey: [...menuQueryKeys.lists(), 'all'],
    queryFn: () =>
      getMenuItems({
        page: 1,
        pageSize: 200,
        sortBy: 'createdAt',
        sortDirection: 'desc',
      }),
  })
}

export function useMenuItemDetails(id: string | null) {
  return useQuery({
    queryKey: id ? menuQueryKeys.detail(id) : [...menuQueryKeys.details(), 'empty'],
    queryFn: () => getMenuItem(id ?? ''),
    enabled: Boolean(id),
  })
}

export function useMenuCategories() {
  return useQuery({
    queryKey: menuQueryKeys.categories(),
    queryFn: getMenuCategories,
  })
}

export function useMenuStats() {
  return useQuery({
    queryKey: menuQueryKeys.stats(),
    queryFn: getMenuStats,
  })
}

export function useCreateMenuItem() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: CreateMenuItemPayload) => createMenuItem(payload),
    onSuccess: () => invalidateMenuCollections(queryClient),
  })
}

export function useUpdateMenuItem() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateMenuItemPayload }) => updateMenuItem(id, payload),
    onSuccess: (data, variables) => {
      queryClient.setQueryData(menuQueryKeys.detail(variables.id), data)
      invalidateMenuCollections(queryClient)
      void queryClient.invalidateQueries({ queryKey: menuQueryKeys.detail(variables.id) })
    },
  })
}

export function useUpdateMenuItemStatus() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateMenuItemStatusPayload }) => updateMenuItemStatus(id, payload),
    onSuccess: (data, variables) => {
      queryClient.setQueryData(menuQueryKeys.detail(variables.id), data)
      invalidateMenuCollections(queryClient)
    },
  })
}

export function useUpdateMenuItemAvailability() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateMenuItemAvailabilityPayload }) => updateMenuItemAvailability(id, payload),
    onSuccess: (data, variables) => {
      queryClient.setQueryData(menuQueryKeys.detail(variables.id), data)
      invalidateMenuCollections(queryClient)
    },
  })
}

export function useUpdateMenuItemFeatured() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateMenuItemFeaturedPayload }) => updateMenuItemFeatured(id, payload),
    onSuccess: (data, variables) => {
      queryClient.setQueryData(menuQueryKeys.detail(variables.id), data)
      invalidateMenuCollections(queryClient)
    },
  })
}

export function useDeleteMenuItem() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => deleteMenuItem(id),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: menuQueryKeys.detail(id) })
      invalidateMenuCollections(queryClient)
    },
  })
}

export function useCreateMenuCategory() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: CreateMenuCategoryPayload) => createMenuCategory(payload),
    onSuccess: () => invalidateMenuCollections(queryClient),
  })
}

export function useUpdateMenuCategory() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateMenuCategoryPayload }) => updateMenuCategory(id, payload),
    onSuccess: () => invalidateMenuCollections(queryClient),
  })
}

export function useUpdateMenuCategoryStatus() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateMenuCategoryStatusPayload }) => updateMenuCategoryStatus(id, payload),
    onSuccess: () => invalidateMenuCollections(queryClient),
  })
}

export function useReorderMenuCategories() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: ReorderMenuCategoriesPayload) => reorderMenuCategories(payload),
    onSuccess: () => invalidateMenuCollections(queryClient),
  })
}

export function useDeleteMenuCategory() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => deleteMenuCategory(id),
    onSuccess: () => invalidateMenuCollections(queryClient),
  })
}
