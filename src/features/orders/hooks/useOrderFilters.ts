import { useMemo, useState } from 'react'
import type { OrderSortBy, OrderSortDirection, OrderStatus, OrdersListParams } from '../types/order-types'

export function useOrderFilters(defaultWaiterId?: string) {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<OrderStatus | ''>('')
  const [tableId, setTableId] = useState('')
  const [sortBy, setSortBy] = useState<OrderSortBy>('updatedAt')
  const [sortDirection, setSortDirection] = useState<OrderSortDirection>('desc')

  const params = useMemo<OrdersListParams>(() => ({
    search: search.trim() || undefined,
    status: status || undefined,
    tableId: tableId || undefined,
    waiterId: defaultWaiterId,
    sortBy,
    sortDirection,
  }), [defaultWaiterId, search, sortBy, sortDirection, status, tableId])

  const reset = () => {
    setSearch('')
    setStatus('')
    setTableId('')
    setSortBy('updatedAt')
    setSortDirection('desc')
  }

  return {
    params,
    search,
    setSearch,
    status,
    setStatus,
    tableId,
    setTableId,
    sortBy,
    setSortBy,
    sortDirection,
    setSortDirection,
    reset,
  }
}
