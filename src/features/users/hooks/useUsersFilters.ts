import { useEffect, useMemo, useState } from 'react'
import type { UserRole } from '../../../types/auth'
import type { SortDirection, UserSortBy, UserStatus, UsersListParams } from '../types/user-types'
import { hasActiveUserFilters } from '../utils/user-utils'

export type UserRoleFilter = UserRole | 'all'
export type UserStatusFilter = UserStatus | 'all'

export function useUsersFilters() {
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [role, setRole] = useState<UserRoleFilter>('all')
  const [status, setStatus] = useState<UserStatusFilter>('all')
  const [sortBy, setSortBy] = useState<UserSortBy>('createdAt')
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  useEffect(() => {
    const nextSearch = searchInput.trim()
    if (nextSearch === search) return undefined

    const timer = window.setTimeout(() => {
      setSearch(nextSearch)
      setPage(1)
    }, 350)

    return () => window.clearTimeout(timer)
  }, [search, searchInput])

  const params = useMemo<UsersListParams>(
    () => ({
      page,
      pageSize,
      search: search || undefined,
      role: role === 'all' ? undefined : role,
      status: status === 'all' ? undefined : status,
      sortBy,
      sortDirection,
    }),
    [page, pageSize, role, search, sortBy, sortDirection, status],
  )

  const activeFiltersCount = useMemo(() => {
    let count = 0
    if (search) count += 1
    if (role !== 'all') count += 1
    if (status !== 'all') count += 1
    return count
  }, [role, search, status])

  const clearFilters = () => {
    setSearchInput('')
    setSearch('')
    setRole('all')
    setStatus('all')
    setSortBy('createdAt')
    setSortDirection('desc')
    setPage(1)
  }

  const updateRole = (nextRole: UserRoleFilter) => {
    setRole(nextRole)
    setPage(1)
  }

  const updateStatus = (nextStatus: UserStatusFilter) => {
    setStatus(nextStatus)
    setPage(1)
  }

  const updateSortBy = (nextSortBy: UserSortBy) => {
    setSortBy(nextSortBy)
    setPage(1)
  }

  const updateSortDirection = (nextDirection: SortDirection) => {
    setSortDirection(nextDirection)
    setPage(1)
  }

  const updatePageSize = (nextPageSize: number) => {
    setPageSize(nextPageSize)
    setPage(1)
  }

  return {
    searchInput,
    search,
    role,
    status,
    sortBy,
    sortDirection,
    page,
    pageSize,
    params,
    activeFiltersCount,
    hasActiveFilters: hasActiveUserFilters(search, role, status),
    setSearchInput,
    setRole: updateRole,
    setStatus: updateStatus,
    setSortBy: updateSortBy,
    setSortDirection: updateSortDirection,
    setPage,
    setPageSize: updatePageSize,
    clearFilters,
  }
}
