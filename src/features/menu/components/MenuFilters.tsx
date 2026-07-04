import { SlidersHorizontal, X } from 'lucide-react'
import { useState } from 'react'
import type { MenuCategory, MenuSortBy, MenuSortDirection } from '../types/menu-types'
import type { MenuAvailabilityFilter, MenuFeaturedFilter, MenuStatusFilter } from '../hooks/useMenuFilters'
import { availabilityOptions, itemStatusOptions } from '../utils/menu-utils'

interface MenuFiltersProps {
  categories: MenuCategory[]
  searchInput: string
  categoryId: string
  status: MenuStatusFilter
  availability: MenuAvailabilityFilter
  featured: MenuFeaturedFilter
  sortBy: MenuSortBy
  sortDirection: MenuSortDirection
  activeFiltersCount: number
  hasActiveFilters: boolean
  setSearchInput: (value: string) => void
  setCategoryId: (value: string) => void
  setStatus: (value: MenuStatusFilter) => void
  setAvailability: (value: MenuAvailabilityFilter) => void
  setFeatured: (value: MenuFeaturedFilter) => void
  setSortBy: (value: MenuSortBy) => void
  setSortDirection: (value: MenuSortDirection) => void
  clearFilters: () => void
}

const selectClass =
  'h-11 rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] px-3 text-sm text-[var(--color-charcoal)] outline-none transition focus:border-[var(--color-burgundy)] focus:ring-2 focus:ring-[rgba(122,15,46,0.16)]'

const labelClass = 'text-xs font-semibold uppercase tracking-wide text-[var(--color-gray-medium)]'

export function MenuFilters({
  categories,
  searchInput,
  categoryId,
  status,
  availability,
  featured,
  sortBy,
  sortDirection,
  activeFiltersCount,
  hasActiveFilters,
  setSearchInput,
  setCategoryId,
  setStatus,
  setAvailability,
  setFeatured,
  setSortBy,
  setSortDirection,
  clearFilters,
}: MenuFiltersProps) {
  const [filtersOpen, setFiltersOpen] = useState(false)

  return (
    <section className="rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] p-4 shadow-[var(--shadow-soft)]" aria-label="Filtros de menú">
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
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--color-gray-light)] px-3 py-2 text-sm font-medium text-[var(--color-burgundy)] transition hover:bg-[rgba(122,15,46,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)] lg:hidden"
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

      <div className={`${filtersOpen ? 'grid' : 'hidden'} mt-4 gap-4 lg:grid lg:grid-cols-6`}>
        <div className="space-y-1 lg:col-span-2">
          <label className={labelClass} htmlFor="menu-search">
            Buscar
          </label>
          <input
            id="menu-search"
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Plato, descripción o categoría"
            className={`${selectClass} w-full`}
          />
        </div>

        <div className="space-y-1">
          <label className={labelClass} htmlFor="menu-category-filter">
            Categoría
          </label>
          <select id="menu-category-filter" value={categoryId} onChange={(event) => setCategoryId(event.target.value)} className={`${selectClass} w-full`}>
            <option value="all">Todas</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label className={labelClass} htmlFor="menu-status-filter">
            Estado
          </label>
          <select id="menu-status-filter" value={status} onChange={(event) => setStatus(event.target.value as MenuStatusFilter)} className={`${selectClass} w-full`}>
            <option value="all">Todos</option>
            {itemStatusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label className={labelClass} htmlFor="menu-availability-filter">
            Disponibilidad
          </label>
          <select id="menu-availability-filter" value={availability} onChange={(event) => setAvailability(event.target.value as MenuAvailabilityFilter)} className={`${selectClass} w-full`}>
            <option value="all">Todas</option>
            {availabilityOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label className={labelClass} htmlFor="menu-featured-filter">
            Destacado
          </label>
          <select id="menu-featured-filter" value={featured} onChange={(event) => setFeatured(event.target.value as MenuFeaturedFilter)} className={`${selectClass} w-full`}>
            <option value="all">Todos</option>
            <option value="true">Destacados</option>
            <option value="false">No destacados</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:col-span-2">
          <div className="space-y-1">
            <label className={labelClass} htmlFor="menu-sort-by">
              Ordenar
            </label>
            <select id="menu-sort-by" value={sortBy} onChange={(event) => setSortBy(event.target.value as MenuSortBy)} className={`${selectClass} w-full`}>
              <option value="name">Nombre</option>
              <option value="category">Categoría</option>
              <option value="price">Precio</option>
              <option value="preparationTimeMinutes">Preparación</option>
              <option value="status">Estado</option>
              <option value="availability">Disponibilidad</option>
              <option value="createdAt">Creación</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className={labelClass} htmlFor="menu-sort-direction">
              Dirección
            </label>
            <select id="menu-sort-direction" value={sortDirection} onChange={(event) => setSortDirection(event.target.value as MenuSortDirection)} className={`${selectClass} w-full`}>
              <option value="asc">Asc</option>
              <option value="desc">Desc</option>
            </select>
          </div>
        </div>
      </div>
    </section>
  )
}
