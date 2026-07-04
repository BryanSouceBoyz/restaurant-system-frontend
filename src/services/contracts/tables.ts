const tablesBase = '/tables'

export const TABLES_ENDPOINTS = {
  list: tablesBase,
  detail: (id: string) => `${tablesBase}/${id}`,
  create: tablesBase,
  update: (id: string) => `${tablesBase}/${id}`,
  updateStatus: (id: string) => `${tablesBase}/${id}/status`,
  assignWaiter: (id: string) => `${tablesBase}/${id}/assign-waiter`,
  occupy: (id: string) => `${tablesBase}/${id}/occupy`,
  reserve: (id: string) => `${tablesBase}/${id}/reserve`,
  cancelReservation: (id: string) => `${tablesBase}/${id}/cancel-reservation`,
  startCleaning: (id: string) => `${tablesBase}/${id}/start-cleaning`,
  finishCleaning: (id: string) => `${tablesBase}/${id}/finish-cleaning`,
  delete: (id: string) => `${tablesBase}/${id}`,
  areas: {
    list: `${tablesBase}/areas`,
    create: `${tablesBase}/areas`,
    update: (id: string) => `${tablesBase}/areas/${id}`,
    updateStatus: (id: string) => `${tablesBase}/areas/${id}/status`,
    reorder: `${tablesBase}/areas/reorder`,
    delete: (id: string) => `${tablesBase}/areas/${id}`,
  },
  stats: `${tablesBase}/stats`,
  activity: (id: string) => `${tablesBase}/${id}/activity`,
} as const
