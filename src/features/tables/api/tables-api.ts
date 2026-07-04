import { apiClient } from '../../../services/api/client'
import { TABLES_ENDPOINTS } from '../../../services/contracts/tables'
import type {
  AssignWaiterPayload,
  CreateTableAreaPayload,
  CreateTablePayload,
  OccupyTablePayload,
  ReorderTableAreasPayload,
  ReserveTablePayload,
  RestaurantTable,
  TableActivity,
  TableArea,
  TablesListParams,
  TablesListResponse,
  TableStats,
  UpdateTableAreaPayload,
  UpdateTableAreaStatusPayload,
  UpdateTablePayload,
  UpdateTableStatusPayload,
} from '../types/table-types'

export const getTables = async (params: TablesListParams) => {
  const response = await apiClient.get<TablesListResponse>(TABLES_ENDPOINTS.list, { params })
  return response.data
}

export const getTable = async (id: string) => {
  const response = await apiClient.get<RestaurantTable>(TABLES_ENDPOINTS.detail(id))
  return response.data
}

export const createTable = async (payload: CreateTablePayload) => {
  const response = await apiClient.post<RestaurantTable>(TABLES_ENDPOINTS.create, payload)
  return response.data
}

export const updateTable = async (id: string, payload: UpdateTablePayload) => {
  const response = await apiClient.put<RestaurantTable>(TABLES_ENDPOINTS.update(id), payload)
  return response.data
}

export const updateTableStatus = async (id: string, payload: UpdateTableStatusPayload) => {
  const response = await apiClient.patch<RestaurantTable>(TABLES_ENDPOINTS.updateStatus(id), payload)
  return response.data
}

export const assignTableWaiter = async (id: string, payload: AssignWaiterPayload) => {
  const response = await apiClient.patch<RestaurantTable>(TABLES_ENDPOINTS.assignWaiter(id), payload)
  return response.data
}

export const occupyTable = async (id: string, payload: OccupyTablePayload) => {
  const response = await apiClient.post<RestaurantTable>(TABLES_ENDPOINTS.occupy(id), payload)
  return response.data
}

export const reserveTable = async (id: string, payload: ReserveTablePayload) => {
  const response = await apiClient.post<RestaurantTable>(TABLES_ENDPOINTS.reserve(id), payload)
  return response.data
}

export const cancelTableReservation = async (id: string) => {
  const response = await apiClient.post<RestaurantTable>(TABLES_ENDPOINTS.cancelReservation(id))
  return response.data
}

export const startTableCleaning = async (id: string) => {
  const response = await apiClient.post<RestaurantTable>(TABLES_ENDPOINTS.startCleaning(id))
  return response.data
}

export const finishTableCleaning = async (id: string) => {
  const response = await apiClient.post<RestaurantTable>(TABLES_ENDPOINTS.finishCleaning(id))
  return response.data
}

export const deleteTable = async (id: string) => {
  await apiClient.delete(TABLES_ENDPOINTS.delete(id))
}

export const getTableAreas = async () => {
  const response = await apiClient.get<TableArea[]>(TABLES_ENDPOINTS.areas.list)
  return response.data
}

export const createTableArea = async (payload: CreateTableAreaPayload) => {
  const response = await apiClient.post<TableArea>(TABLES_ENDPOINTS.areas.create, payload)
  return response.data
}

export const updateTableArea = async (id: string, payload: UpdateTableAreaPayload) => {
  const response = await apiClient.put<TableArea>(TABLES_ENDPOINTS.areas.update(id), payload)
  return response.data
}

export const updateTableAreaStatus = async (id: string, payload: UpdateTableAreaStatusPayload) => {
  const response = await apiClient.patch<TableArea>(TABLES_ENDPOINTS.areas.updateStatus(id), payload)
  return response.data
}

export const reorderTableAreas = async (payload: ReorderTableAreasPayload) => {
  const response = await apiClient.patch<TableArea[]>(TABLES_ENDPOINTS.areas.reorder, payload)
  return response.data
}

export const deleteTableArea = async (id: string) => {
  await apiClient.delete(TABLES_ENDPOINTS.areas.delete(id))
}

export const getTableStats = async () => {
  const response = await apiClient.get<TableStats>(TABLES_ENDPOINTS.stats)
  return response.data
}

export const getTableActivity = async (id: string) => {
  const response = await apiClient.get<TableActivity[]>(TABLES_ENDPOINTS.activity(id))
  return response.data
}
