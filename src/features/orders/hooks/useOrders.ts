import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { menuQueryKeys } from '../../menu/hooks/useMenu'
import { tablesQueryKeys } from '../../tables/hooks/useTables'
import { createOrder, getOrder, getOrders, getOrderStats, updateOrder, updateOrderStatus } from '../api/orders-api'
import type { CreateOrderPayload, OrdersListParams, UpdateOrderPayload, UpdateOrderStatusPayload } from '../types/order-types'

export const ordersQueryKeys = {
  all: ['orders'] as const,
  lists: () => [...ordersQueryKeys.all, 'list'] as const,
  list: (params: OrdersListParams) => [...ordersQueryKeys.lists(), params] as const,
  details: () => [...ordersQueryKeys.all, 'detail'] as const,
  detail: (id: string) => [...ordersQueryKeys.details(), id] as const,
  stats: () => [...ordersQueryKeys.all, 'stats'] as const,
}

const invalidateOrderCollections = (queryClient: ReturnType<typeof useQueryClient>) => {
  void queryClient.invalidateQueries({ queryKey: ordersQueryKeys.lists() })
  void queryClient.invalidateQueries({ queryKey: ordersQueryKeys.stats() })
  void queryClient.invalidateQueries({ queryKey: tablesQueryKeys.all })
  void queryClient.invalidateQueries({ queryKey: menuQueryKeys.all })
}

export function useOrders(params: OrdersListParams) {
  return useQuery({
    queryKey: ordersQueryKeys.list(params),
    queryFn: () => getOrders(params),
    placeholderData: keepPreviousData,
  })
}

export function useAllOrders() {
  return useQuery({
    queryKey: [...ordersQueryKeys.lists(), 'all'],
    queryFn: () => getOrders({ sortBy: 'updatedAt', sortDirection: 'desc' }),
  })
}

export function useOrderDetails(id: string | null) {
  return useQuery({
    queryKey: id ? ordersQueryKeys.detail(id) : [...ordersQueryKeys.details(), 'empty'],
    queryFn: () => getOrder(id ?? ''),
    enabled: Boolean(id),
  })
}

export function useOrderStats() {
  return useQuery({ queryKey: ordersQueryKeys.stats(), queryFn: getOrderStats })
}

export function useCreateOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateOrderPayload) => createOrder(payload),
    onSuccess: (data) => {
      queryClient.setQueryData(ordersQueryKeys.detail(data.id), data)
      invalidateOrderCollections(queryClient)
    },
  })
}

export function useUpdateOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateOrderPayload }) => updateOrder(id, payload),
    onSuccess: (data, variables) => {
      queryClient.setQueryData(ordersQueryKeys.detail(variables.id), data)
      invalidateOrderCollections(queryClient)
    },
  })
}

export function useUpdateOrderStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateOrderStatusPayload }) => updateOrderStatus(id, payload),
    onSuccess: (data, variables) => {
      queryClient.setQueryData(ordersQueryKeys.detail(variables.id), data)
      invalidateOrderCollections(queryClient)
    },
  })
}
