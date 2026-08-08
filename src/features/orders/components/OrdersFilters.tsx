


import { RotateCcw, Search } from 'lucide-react'
import type { RestaurantTable } from '../../tables/types/table-types'
import type { OrderSortBy, OrderSortDirection, OrderStatus } from '../types/order-types'
import { orderStatusOptions } from '../utils/order-utils'

interface OrdersFiltersProps {
  search: string
  status: OrderStatus | ''
  tableId: string
  sortBy: OrderSortBy
  sortDirection: OrderSortDirection
  tables: RestaurantTable[]
  onSearchChange: (value: string) => void
  onStatusChange: (value: OrderStatus | '') => void
  onTableChange: (value: string) => void
  onSortByChange: (value: OrderSortBy) => void
  onSortDirectionChange: (value: OrderSortDirection) => void
  onReset: () => void
}

const selectClass =
  'h-10 w-full min-w-0 rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] px-3 text-sm text-[var(--color-charcoal)] outline-none focus:border-[var(--color-burgundy)] focus:ring-2 focus:ring-[rgba(122,15,46,0.14)]'

export function OrdersFilters({
  search,
  status,
  tableId,
  sortBy,
  sortDirection,
  tables,
  onSearchChange,
  onStatusChange,
  onTableChange,
  onSortByChange,
  onSortDirectionChange,
  onReset,
}: OrdersFiltersProps) {
  return (
    <section
      className="min-w-0 rounded-2xl border border-[var(--color-gray-light)] bg-[var(--color-white)] p-4 shadow-[var(--shadow-soft)]"
      aria-label="Filtros de pedidos"
    >
      <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <label className="relative min-w-0 sm:col-span-2 xl:col-span-1">
          <span className="sr-only">Buscar pedido</span>
          <Search
            size={17}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-gray-medium)]"
            aria-hidden="true"
          />
          <input
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Buscar por pedido, mesa o cliente"
            className="h-10 w-full min-w-0 rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] pl-9 pr-3 text-sm outline-none focus:border-[var(--color-burgundy)] focus:ring-2 focus:ring-[rgba(122,15,46,0.14)]"
          />
        </label>

        <select
          aria-label="Filtrar por estado"
          className={selectClass}
          value={status}
          onChange={(event) => onStatusChange(event.target.value as OrderStatus | '')}
        >
          <option value="">Todos los estados</option>
          {orderStatusOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filtrar por mesa"
          className={selectClass}
          value={tableId}
          onChange={(event) => onTableChange(event.target.value)}
        >
          <option value="">Todas las mesas</option>
          {tables.map((table) => (
            <option key={table.id} value={table.id}>
              {table.code}
              {table.name ? ` · ${table.name}` : ''}
            </option>
          ))}
        </select>

        <select
          aria-label="Ordenar pedidos"
          className={selectClass}
          value={sortBy}
          onChange={(event) => onSortByChange(event.target.value as OrderSortBy)}
        >
          <option value="updatedAt">Última actualización</option>
          <option value="createdAt">Fecha de creación</option>
          <option value="code">Código</option>
          <option value="status">Estado</option>
          <option value="total">Total</option>
        </select>

        <select
          aria-label="Dirección del orden"
          className={selectClass}
          value={sortDirection}
          onChange={(event) => onSortDirectionChange(event.target.value as OrderSortDirection)}
        >
          <option value="desc">Descendente</option>
          <option value="asc">Ascendente</option>
        </select>

        <button
          type="button"
          onClick={onReset}
          className="flex h-10 w-full min-w-0 items-center justify-center gap-2 rounded-lg border border-[var(--color-gray-light)] px-3 text-sm font-semibold text-[var(--color-charcoal)] transition hover:bg-[var(--color-gray-light)]"
        >
          <RotateCcw size={16} aria-hidden="true" />
          Limpiar
        </button>
      </div>
    </section>
  )
}