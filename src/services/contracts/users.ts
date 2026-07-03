export const USERS_ENDPOINTS = {
  list: '/users',
  detail: (id: string) => `/users/${id}`,
  create: '/users',
  update: (id: string) => `/users/${id}`,
  updateStatus: (id: string) => `/users/${id}/status`,
  delete: (id: string) => `/users/${id}`,
} as const

export const USERS_LIST_PARAMS = [
  'page',
  'pageSize',
  'search',
  'role',
  'status',
  'sortBy',
  'sortDirection',
] as const
