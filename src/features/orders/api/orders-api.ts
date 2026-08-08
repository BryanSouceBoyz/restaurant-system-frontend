import { apiClient } from '../../../services/api/client'
import { ORDERS_ENDPOINTS } from '../../../services/contracts/orders'
import type {
  CreateOrderPayload,
  OrderStats,
  OrdersListParams,
  OrdersListResponse,
  RestaurantOrder,
  UpdateOrderPayload,
  UpdateOrderStatusPayload,
} from '../types/order-types'

export const getOrders = async (params: OrdersListParams) => {
  const response = await apiClient.get<OrdersListResponse>(ORDERS_ENDPOINTS.list, { params })
  return response.data
}

export const getOrder = async (id: string) => {
  const response = await apiClient.get<RestaurantOrder>(ORDERS_ENDPOINTS.detail(id))
  return response.data
}

export const createOrder = async (payload: CreateOrderPayload) => {
  const response = await apiClient.post<RestaurantOrder>(ORDERS_ENDPOINTS.create, payload)
  return response.data
}

export const updateOrder = async (id: string, payload: UpdateOrderPayload) => {
  const response = await apiClient.put<RestaurantOrder>(ORDERS_ENDPOINTS.update(id), payload)
  return response.data
}

export const updateOrderStatus = async (id: string, payload: UpdateOrderStatusPayload) => {
  const response = await apiClient.patch<RestaurantOrder>(ORDERS_ENDPOINTS.updateStatus(id), payload)
  return response.data
}

export const getOrderStats = async () => {
  const response = await apiClient.get<OrderStats>(ORDERS_ENDPOINTS.stats)
  return response.data
}
