import type { MenuCategory, MenuItem, MenuItemAvailability, MenuItemStatus } from '../types/menu-types'
import {
  availabilityLabels,
  formatMenuPrice,
  getAvailabilityBadgeClass,
  getCategoryName,
  getStatusBadgeClass,
  itemStatusLabels,
} from '../utils/menu-utils'
import { MenuItemActions } from './MenuItemActions'
import { MenuItemImage } from './MenuItemImage'

interface MenuMobileListProps {
  items: MenuItem[]
  categories: MenuCategory[]
  canManage: boolean
  isActionBusy: boolean
  onView: (item: MenuItem) => void
  onEdit: (item: MenuItem) => void
  onStatusChange: (item: MenuItem, status: MenuItemStatus) => void
  onAvailabilityChange: (item: MenuItem, availability: MenuItemAvailability) => void
  onFeaturedChange: (item: MenuItem, featured: boolean) => void
  onDelete: (item: MenuItem) => void
}

export function MenuMobileList({
  items,
  categories,
  canManage,
  isActionBusy,
  onView,
  onEdit,
  onStatusChange,
  onAvailabilityChange,
  onFeaturedChange,
  onDelete,
}: MenuMobileListProps) {
  return (
    <div className="space-y-3 lg:hidden" aria-label="Listado móvil de platos">
      {items.map((item) => (
        <article key={item.id} className="rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] p-4 shadow-[var(--shadow-soft)]">
          <div className="flex items-start gap-3">
            <MenuItemImage item={item} className="h-16 w-16" />
            <div className="min-w-0 flex-1">
              <h3 className="text-base font-semibold text-[var(--color-charcoal)]">{item.name}</h3>
              <p className="mt-1 text-sm text-[var(--color-gray-medium)]">{getCategoryName(categories, item.categoryId)}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <span className="text-sm font-semibold text-[var(--color-charcoal)]">{formatMenuPrice(item.price)}</span>
                <span className="text-sm text-[var(--color-gray-medium)]">{item.preparationTimeMinutes} min</span>
              </div>
            </div>
          </div>

          <p className="mt-3 text-sm text-[var(--color-gray-medium)]">{item.description}</p>

          <div className="mt-3 flex flex-wrap gap-2">
            <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${getAvailabilityBadgeClass(item.availability)}`}>
              {availabilityLabels[item.availability]}
            </span>
            <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${getStatusBadgeClass(item.status)}`}>
              {itemStatusLabels[item.status]}
            </span>
            {item.featured && (
              <span className="inline-flex rounded-full bg-[rgba(212,175,55,0.16)] px-2.5 py-1 text-xs font-semibold text-[var(--color-gold-dark)] ring-1 ring-[rgba(212,175,55,0.24)]">
                Destacado
              </span>
            )}
          </div>

          <div className="mt-3 border-t border-[var(--color-gray-light)] pt-2">
            <MenuItemActions
              item={item}
              canManage={canManage}
              isBusy={isActionBusy}
              onView={onView}
              onEdit={onEdit}
              onStatusChange={onStatusChange}
              onAvailabilityChange={onAvailabilityChange}
              onFeaturedChange={onFeaturedChange}
              onDelete={onDelete}
            />
          </div>
        </article>
      ))}
    </div>
  )
}
