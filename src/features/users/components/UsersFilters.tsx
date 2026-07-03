import { SlidersHorizontal, X } from 'lucide-react'
import { useState } from 'react'
import type { SortDirection, UserSortBy } from '../types/user-types'
import type { UserRoleFilter, UserStatusFilter } from '../hooks/useUsersFilters'
import { roleOptions, statusOptions } from '../utils/user-utils'

interface UsersFiltersProps {
  searchInput: string
  role: UserRoleFilter
  status: UserStatusFilter
  sortBy: UserSortBy
  sortDirection: SortDirection
  activeFiltersCount: number
  hasActiveFilters: boolean
  setSearchInput: (value: string) => void
  setRole: (value: UserRoleFilter) => void
  setStatus: (value: UserStatusFilter) => void
  setSortBy: (value: UserSortBy) => void
  setSortDirection: (value: SortDirection) => void
  clearFilters: () => void
}

const selectClass =
  'h-11 rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] px-3 text-sm text-[var(--color-charcoal)] outline-none transition focus:border-[var(--color-burgundy)] focus:ring-2 focus:ring-[rgba(122,15,46,0.16)]'

const labelClass = 'text-xs font-semibold uppercase tracking-wide text-[var(--color-gray-medium)]'

export function UsersFilters({
  searchInput,
  role,
  status,
  sortBy,
  sortDirection,
  activeFiltersCount,
  hasActiveFilters,
  setSearchInput,
  setRole,
  setStatus,
  setSortBy,
  setSortDirection,
  clearFilters,
}: UsersFiltersProps) {
  const [filtersOpen, setFiltersOpen] = useState(false)

  return (
    <section className="rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] p-4 shadow-[var(--shadow-soft)]" aria-label="Filtros de usuarios">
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
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--color-gray-light)] px-3 py-2 text-sm font-medium text-[var(--color-burgundy)] transition hover:bg-[rgba(122,15,46,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)] md:hidden"
            onClick={() => setFiltersOpen((value) => !value)}
          >
            <SlidersHorizontal size={16} aria-hidden="true" />
            Filtros
          </button>
          <button
            type="button"
            onClick={clearFilters}
            disabled={!hasActiveFilters && sortBy === 'createdAt' && sortDirection === 'desc'}
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--color-gray-light)] px-3 py-2 text-sm font-medium text-[var(--color-charcoal)] transition hover:bg-[var(--color-gray-light)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X size={16} aria-hidden="true" />
            Limpiar filtros
          </button>
        </div>
      </div>

      <div className={`${filtersOpen ? 'grid' : 'hidden'} mt-4 gap-4 md:grid md:grid-cols-2 xl:grid-cols-5`}>
        <div className="space-y-1 xl:col-span-2">
          <label className={labelClass} htmlFor="users-search">
            Buscar
          </label>
          <input
            id="users-search"
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Nombre, correo o teléfono"
            className={`${selectClass} w-full`}
          />
        </div>

        <div className="space-y-1">
          <label className={labelClass} htmlFor="users-role-filter">
            Rol
          </label>
          <select id="users-role-filter" value={role} onChange={(event) => setRole(event.target.value as UserRoleFilter)} className={`${selectClass} w-full`}>
            <option value="all">Todos</option>
            {roleOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label className={labelClass} htmlFor="users-status-filter">
            Estado
          </label>
          <select id="users-status-filter" value={status} onChange={(event) => setStatus(event.target.value as UserStatusFilter)} className={`${selectClass} w-full`}>
            <option value="all">Todos</option>
            {statusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3 xl:col-span-1">
          <div className="space-y-1">
            <label className={labelClass} htmlFor="users-sort-by">
              Ordenar
            </label>
            <select id="users-sort-by" value={sortBy} onChange={(event) => setSortBy(event.target.value as UserSortBy)} className={`${selectClass} w-full`}>
              <option value="name">Nombre</option>
              <option value="role">Rol</option>
              <option value="status">Estado</option>
              <option value="createdAt">Creación</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className={labelClass} htmlFor="users-sort-direction">
              Dirección
            </label>
            <select id="users-sort-direction" value={sortDirection} onChange={(event) => setSortDirection(event.target.value as SortDirection)} className={`${selectClass} w-full`}>
              <option value="asc">Asc</option>
              <option value="desc">Desc</option>
            </select>
          </div>
        </div>
      </div>
    </section>
  )
}
