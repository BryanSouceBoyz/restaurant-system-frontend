import { SlidersHorizontal, X } from 'lucide-react'
import { useState } from 'react'
import type { User } from '../../users/types/user-types'
import type { TableArea, TableSortBy, TableSortDirection } from '../types/table-types'
import type { TableStatusFilter } from '../hooks/useTablesFilters'
import { tableStatusOptions } from '../utils/table-utils'

interface TablesFiltersProps {
  areas: TableArea[]
  waiters: User[]
  searchInput: string
  areaId: string
  status: TableStatusFilter
  capacity: string
  assignedWaiterId: string
  sortBy: TableSortBy
  sortDirection: TableSortDirection
  activeFiltersCount: number
  hasActiveFilters: boolean
  setSearchInput: (value: string) => void
  setAreaId: (value: string) => void
  setStatus: (value: TableStatusFilter) => void
  setCapacity: (value: string) => void
  setAssignedWaiterId: (value: string) => void
  setSortBy: (value: TableSortBy) => void
  setSortDirection: (value: TableSortDirection) => void
  clearFilters: () => void
}

const selectClass = 'h-11 rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] px-3 text-sm text-[var(--color-charcoal)] outline-none transition focus:border-[var(--color-burgundy)] focus:ring-2 focus:ring-[rgba(122,15,46,0.16)]'
const labelClass = 'text-xs font-semibold uppercase tracking-wide text-[var(--color-gray-medium)]'

export function TablesFilters({
  areas,
  waiters,
  searchInput,
  areaId,
  status,
  capacity,
  assignedWaiterId,
  sortBy,
  sortDirection,
  activeFiltersCount,
  hasActiveFilters,
  setSearchInput,
  setAreaId,
  setStatus,
  setCapacity,
  setAssignedWaiterId,
  setSortBy,
  setSortDirection,
  clearFilters,
}: TablesFiltersProps) {
  const [filtersOpen, setFiltersOpen] = useState(false)

  return (
    <section className="rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] p-4 shadow-[var(--shadow-soft)]" aria-label="Filtros de mesas">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-[var(--color-charcoal)]">Búsqueda y filtros</h2>
          {hasActiveFilters && (
            <p className="mt-1 text-xs font-medium text-[var(--color-burgundy)]" role="status">
              {activeFiltersCount} filtro{activeFiltersCount === 1 ? '' : 's'} activo{activeFiltersCount === 1 ? '' : 's'}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button type="button" className="inline-flex items-center gap-2 rounded-lg border border-[var(--color-gray-light)] px-3 py-2 text-sm font-medium text-[var(--color-burgundy)] transition hover:bg-[rgba(122,15,46,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)] lg:hidden" onClick={() => setFiltersOpen((value) => !value)}>
            <SlidersHorizontal size={16} aria-hidden="true" />
            Filtros
          </button>
          <button type="button" onClick={clearFilters} disabled={!hasActiveFilters && sortBy === 'displayOrder' && sortDirection === 'asc'} className="inline-flex items-center gap-2 rounded-lg border border-[var(--color-gray-light)] px-3 py-2 text-sm font-medium text-[var(--color-charcoal)] transition hover:bg-[var(--color-gray-light)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)] disabled:cursor-not-allowed disabled:opacity-50">
            <X size={16} aria-hidden="true" />
            Limpiar filtros
          </button>
        </div>
      </div>

      <div className={`${filtersOpen ? 'grid' : 'hidden'} mt-4 gap-4 lg:grid lg:grid-cols-6`}>
        <div className="space-y-1 lg:col-span-2">
          <label className={labelClass} htmlFor="tables-search">Buscar</label>
          <input id="tables-search" type="search" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Código, nombre, área o reserva" className={`${selectClass} w-full`} />
        </div>
        <div className="space-y-1">
          <label className={labelClass} htmlFor="tables-area-filter">Área</label>
          <select id="tables-area-filter" value={areaId} onChange={(event) => setAreaId(event.target.value)} className={`${selectClass} w-full`}>
            <option value="all">Todas</option>
            {areas.map((area) => <option key={area.id} value={area.id}>{area.name}</option>)}
          </select>
        </div>
        <div className="space-y-1">
          <label className={labelClass} htmlFor="tables-status-filter">Estado</label>
          <select id="tables-status-filter" value={status} onChange={(event) => setStatus(event.target.value as TableStatusFilter)} className={`${selectClass} w-full`}>
            <option value="all">Todos</option>
            {tableStatusOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </div>
        <div className="space-y-1">
          <label className={labelClass} htmlFor="tables-capacity-filter">Capacidad</label>
          <select id="tables-capacity-filter" value={capacity} onChange={(event) => setCapacity(event.target.value)} className={`${selectClass} w-full`}>
            <option value="all">Todas</option>
            {[2, 4, 6, 8, 10].map((value) => <option key={value} value={value}>{value}+ personas</option>)}
          </select>
        </div>
        <div className="space-y-1">
          <label className={labelClass} htmlFor="tables-waiter-filter">Mesero</label>
          <select id="tables-waiter-filter" value={assignedWaiterId} onChange={(event) => setAssignedWaiterId(event.target.value)} className={`${selectClass} w-full`}>
            <option value="all">Todos</option>
            {waiters.map((waiter) => <option key={waiter.id} value={waiter.id}>{waiter.firstName} {waiter.lastName}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:col-span-2">
          <div className="space-y-1">
            <label className={labelClass} htmlFor="tables-sort-by">Ordenar</label>
            <select id="tables-sort-by" value={sortBy} onChange={(event) => setSortBy(event.target.value as TableSortBy)} className={`${selectClass} w-full`}>
              <option value="displayOrder">Orden visual</option>
              <option value="code">Código</option>
              <option value="area">Área</option>
              <option value="capacity">Capacidad</option>
              <option value="status">Estado</option>
              <option value="updatedAt">Actualización</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className={labelClass} htmlFor="tables-sort-direction">Dirección</label>
            <select id="tables-sort-direction" value={sortDirection} onChange={(event) => setSortDirection(event.target.value as TableSortDirection)} className={`${selectClass} w-full`}>
              <option value="asc">Asc</option>
              <option value="desc">Desc</option>
            </select>
          </div>
        </div>
      </div>
    </section>
  )
}
