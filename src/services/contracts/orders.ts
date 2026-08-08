const ordersBase = '/orders'

export const ORDERS_ENDPOINTS = {
  list: ordersBase,
  detail: (id: string) => `${ordersBase}/${id}`,
  create: ordersBase,
  update: (id: string) => `${ordersBase}/${id}`,
  updateStatus: (id: string) => `${ordersBase}/${id}/status`,
  stats: `${ordersBase}/stats`,
} as const
