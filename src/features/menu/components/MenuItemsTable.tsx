import type { MenuCategory, MenuItem, MenuItemAvailability, MenuItemStatus } from '../types/menu-types'
import {
  availabilityLabels,
  dietaryTagLabels,
  formatMenuPrice,
  getAvailabilityBadgeClass,
  getCategoryName,
  getStatusBadgeClass,
  itemStatusLabels,
} from '../utils/menu-utils'
import { MenuItemActions } from './MenuItemActions'
import { MenuItemImage } from './MenuItemImage'

interface MenuItemsTableProps {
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

export function MenuItemsTable({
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
}: MenuItemsTableProps) {
  return (
    <div className="hidden overflow-hidden rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] shadow-[var(--shadow-soft)] lg:block">
      <div className="overflow-x-auto">
        <table className="min-w-[1040px] w-full table-fixed divide-y divide-[var(--color-gray-light)]">
          <colgroup>
            <col className="w-[26%]" />
            <col className="w-[13%]" />
            <col className="w-[10%]" />
            <col className="w-[10%]" />
            <col className="w-[12%]" />
            <col className="w-[9%]" />
            <col className="w-[9%]" />
            <col className="w-[11%]" />
          </colgroup>
          <thead className="bg-[rgba(122,15,46,0.04)]">
            <tr>
              {['Plato', 'Categoría', 'Precio', 'Preparación', 'Disponibilidad', 'Estado', 'Destacado', 'Acciones'].map((heading) => (
                <th key={heading} className="px-3 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[var(--color-gray-medium)]">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-gray-light)]">
            {items.map((item) => (
              <tr key={item.id} className="transition hover:bg-[rgba(122,15,46,0.03)]">
                <td className="px-3 py-4">
                  <div className="flex items-start gap-3">
                    <MenuItemImage item={item} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-[var(--color-charcoal)]">{item.name}</span>
                      <span className="mt-1 block line-clamp-2 text-xs text-[var(--color-gray-medium)]">{item.description}</span>
                      {item.dietaryTags.length > 0 && (
                        <span className="mt-2 flex flex-wrap gap-1">
                          {item.dietaryTags.slice(0, 2).map((tag) => (
                            <span key={tag} className="rounded-full bg-[rgba(212,175,55,0.14)] px-2 py-0.5 text-[0.68rem] font-semibold text-[var(--color-gold-dark)]">
                              {dietaryTagLabels[tag]}
                            </span>
                          ))}
                        </span>
                      )}
                    </span>
                  </div>
                </td>
                <td className="px-3 py-4 text-sm font-medium text-[var(--color-charcoal)]">{getCategoryName(categories, item.categoryId)}</td>
                <td className="px-3 py-4 text-sm font-semibold text-[var(--color-charcoal)]">{formatMenuPrice(item.price)}</td>
                <td className="px-3 py-4 text-sm text-[var(--color-gray-medium)]">{item.preparationTimeMinutes} min</td>
                <td className="px-3 py-4">
                  <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${getAvailabilityBadgeClass(item.availability)}`}>
                    {availabilityLabels[item.availability]}
                  </span>
                </td>
                <td className="px-3 py-4">
                  <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${getStatusBadgeClass(item.status)}`}>
                    {itemStatusLabels[item.status]}
                  </span>
                </td>
                <td className="px-3 py-4 text-sm font-semibold text-[var(--color-charcoal)]">{item.featured ? 'Sí' : 'No'}</td>
                <td className="px-3 py-4">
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
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
