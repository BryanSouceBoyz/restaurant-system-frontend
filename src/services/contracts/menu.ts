export const MENU_ENDPOINTS = {
  items: {
    list: '/menu/items',
    detail: (id: string) => `/menu/items/${id}`,
    create: '/menu/items',
    update: (id: string) => `/menu/items/${id}`,
    updateStatus: (id: string) => `/menu/items/${id}/status`,
    updateAvailability: (id: string) => `/menu/items/${id}/availability`,
    updateFeatured: (id: string) => `/menu/items/${id}/featured`,
    delete: (id: string) => `/menu/items/${id}`,
  },
  categories: {
    list: '/menu/categories',
    create: '/menu/categories',
    update: (id: string) => `/menu/categories/${id}`,
    updateStatus: (id: string) => `/menu/categories/${id}/status`,
    reorder: '/menu/categories/reorder',
    delete: (id: string) => `/menu/categories/${id}`,
  },
  stats: '/menu/stats',
} as const

export const MENU_LIST_PARAMS = [
  'page',
  'pageSize',
  'search',
  'categoryId',
  'status',
  'availability',
  'featured',
  'sortBy',
  'sortDirection',
] as const
