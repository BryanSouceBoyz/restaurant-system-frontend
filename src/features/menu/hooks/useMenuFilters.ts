import { useEffect, useMemo, useState } from 'react'
import type { MenuItemAvailability, MenuItemStatus, MenuListParams, MenuSortBy, MenuSortDirection } from '../types/menu-types'

export type MenuCategoryFilter = string
export type MenuStatusFilter = MenuItemStatus | 'all'
export type MenuAvailabilityFilter = MenuItemAvailability | 'all'
export type MenuFeaturedFilter = 'all' | 'true' | 'false'

export function useMenuFilters() {
  const [page, setPage] = useState(1)
  const [pageSize, setPageSizeState] = useState(10)
  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [categoryId, setCategoryIdState] = useState<MenuCategoryFilter>('all')
  const [status, setStatusState] = useState<MenuStatusFilter>('all')
  const [availability, setAvailabilityState] = useState<MenuAvailabilityFilter>('all')
  const [featured, setFeaturedState] = useState<MenuFeaturedFilter>('all')
  const [sortBy, setSortBy] = useState<MenuSortBy>('createdAt')
  const [sortDirection, setSortDirection] = useState<MenuSortDirection>('desc')

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim())
      setPage(1)
    }, 320)

    return () => window.clearTimeout(timer)
  }, [searchInput])

  const setPageSize = (nextPageSize: number) => {
    setPageSizeState(nextPageSize)
    setPage(1)
  }

  const setCategoryId = (value: MenuCategoryFilter) => {
    setCategoryIdState(value)
    setPage(1)
  }

  const setStatus = (value: MenuStatusFilter) => {
    setStatusState(value)
    setPage(1)
  }

  const setAvailability = (value: MenuAvailabilityFilter) => {
    setAvailabilityState(value)
    setPage(1)
  }

  const setFeatured = (value: MenuFeaturedFilter) => {
    setFeaturedState(value)
    setPage(1)
  }

  const clearFilters = () => {
    setSearchInput('')
    setDebouncedSearch('')
    setCategoryIdState('all')
    setStatusState('all')
    setAvailabilityState('all')
    setFeaturedState('all')
    setSortBy('createdAt')
    setSortDirection('desc')
    setPage(1)
  }

  const params = useMemo<MenuListParams>(() => ({
    page,
    pageSize,
    search: debouncedSearch || undefined,
    categoryId: categoryId === 'all' ? undefined : categoryId,
    status: status === 'all' ? undefined : status,
    availability: availability === 'all' ? undefined : availability,
    featured: featured === 'all' ? undefined : featured === 'true',
    sortBy,
    sortDirection,
  }), [availability, categoryId, debouncedSearch, featured, page, pageSize, sortBy, sortDirection, status])

  const activeFiltersCount = [
    debouncedSearch,
    categoryId !== 'all',
    status !== 'all',
    availability !== 'all',
    featured !== 'all',
  ].filter(Boolean).length

  return {
    page,
    pageSize,
    searchInput,
    categoryId,
    status,
    availability,
    featured,
    sortBy,
    sortDirection,
    params,
    activeFiltersCount,
    hasActiveFilters: activeFiltersCount > 0,
    setPage,
    setPageSize,
    setSearchInput,
    setCategoryId,
    setStatus,
    setAvailability,
    setFeatured,
    setSortBy,
    setSortDirection,
    clearFilters,
  }
}
