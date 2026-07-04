import { useEffect, useMemo, useState } from 'react'
import type { TableSortBy, TableSortDirection, TableStatus, TablesListParams } from '../types/table-types'

export type TableStatusFilter = TableStatus | 'all'

export function useTablesFilters() {
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [areaId, setAreaId] = useState('all')
  const [status, setStatus] = useState<TableStatusFilter>('all')
  const [capacity, setCapacity] = useState('all')
  const [assignedWaiterId, setAssignedWaiterId] = useState('all')
  const [sortBy, setSortBy] = useState<TableSortBy>('displayOrder')
  const [sortDirection, setSortDirection] = useState<TableSortDirection>('asc')

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(searchInput.trim()), 280)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  const params = useMemo<TablesListParams>(() => ({
    search: search || undefined,
    areaId: areaId === 'all' ? undefined : areaId,
    status: status === 'all' ? undefined : status,
    capacity: capacity === 'all' ? undefined : Number(capacity),
    assignedWaiterId: assignedWaiterId === 'all' ? undefined : assignedWaiterId,
    sortBy,
    sortDirection,
  }), [areaId, assignedWaiterId, capacity, search, sortBy, sortDirection, status])

  const activeFiltersCount = [
    search,
    areaId !== 'all' ? areaId : '',
    status !== 'all' ? status : '',
    capacity !== 'all' ? capacity : '',
    assignedWaiterId !== 'all' ? assignedWaiterId : '',
  ].filter(Boolean).length

  const hasActiveFilters = activeFiltersCount > 0

  const clearFilters = () => {
    setSearchInput('')
    setSearch('')
    setAreaId('all')
    setStatus('all')
    setCapacity('all')
    setAssignedWaiterId('all')
    setSortBy('displayOrder')
    setSortDirection('asc')
  }

  return {
    searchInput,
    areaId,
    status,
    capacity,
    assignedWaiterId,
    sortBy,
    sortDirection,
    activeFiltersCount,
    hasActiveFilters,
    params,
    setSearchInput,
    setAreaId,
    setStatus,
    setCapacity,
    setAssignedWaiterId,
    setSortBy,
    setSortDirection,
    clearFilters,
  }
}
