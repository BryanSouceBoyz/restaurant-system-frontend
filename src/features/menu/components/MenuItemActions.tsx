import { CheckCircle2, Eye, Pencil, Power, Star, Trash2 } from 'lucide-react'
import type { MenuItem, MenuItemAvailability, MenuItemStatus } from '../types/menu-types'

interface MenuItemActionsProps {
  item: MenuItem
  canManage: boolean
  isBusy: boolean
  onView: (item: MenuItem) => void
  onEdit: (item: MenuItem) => void
  onStatusChange: (item: MenuItem, status: MenuItemStatus) => void
  onAvailabilityChange: (item: MenuItem, availability: MenuItemAvailability) => void
  onFeaturedChange: (item: MenuItem, featured: boolean) => void
  onDelete: (item: MenuItem) => void
}

const actionButtonClass =
  'inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--color-gray-light)] text-[var(--color-burgundy)] transition hover:bg-[rgba(122,15,46,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)] disabled:cursor-not-allowed disabled:opacity-50'

export function MenuItemActions({
  item,
  canManage,
  isBusy,
  onView,
  onEdit,
  onStatusChange,
  onAvailabilityChange,
  onFeaturedChange,
  onDelete,
}: MenuItemActionsProps) {
  const nextStatus: MenuItemStatus = item.status === 'active' ? 'inactive' : 'active'
  const nextAvailability: MenuItemAvailability = item.availability === 'available' ? 'unavailable' : 'available'

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex items-center gap-1.5">
        <button type="button" title={`Ver ${item.name}`} aria-label={`Ver ${item.name}`} onClick={() => onView(item)} className={actionButtonClass}>
          <Eye size={16} aria-hidden="true" />
        </button>
        {canManage && (
          <button type="button" title={`Editar ${item.name}`} aria-label={`Editar ${item.name}`} onClick={() => onEdit(item)} className={actionButtonClass}>
            <Pencil size={16} aria-hidden="true" />
          </button>
        )}
      </div>
      {canManage && (
        <>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              title={nextAvailability === 'available' ? `Marcar disponible ${item.name}` : `Marcar no disponible ${item.name}`}
              aria-label={nextAvailability === 'available' ? `Marcar disponible ${item.name}` : `Marcar no disponible ${item.name}`}
              disabled={isBusy}
              onClick={() => onAvailabilityChange(item, nextAvailability)}
              className={actionButtonClass}
            >
              <CheckCircle2 size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              title={item.featured ? `Quitar destacado ${item.name}` : `Destacar ${item.name}`}
              aria-label={item.featured ? `Quitar destacado ${item.name}` : `Destacar ${item.name}`}
              disabled={isBusy}
              onClick={() => onFeaturedChange(item, !item.featured)}
              className={actionButtonClass}
            >
              <Star size={16} aria-hidden="true" fill={item.featured ? 'currentColor' : 'none'} />
            </button>
            <button
              type="button"
              title={nextStatus === 'active' ? `Activar ${item.name}` : `Desactivar ${item.name}`}
              aria-label={nextStatus === 'active' ? `Activar ${item.name}` : `Desactivar ${item.name}`}
              disabled={isBusy}
              onClick={() => onStatusChange(item, nextStatus)}
              className={actionButtonClass}
            >
              <Power size={16} aria-hidden="true" />
            </button>
          </div>
          <div className="flex items-center border-l border-[var(--color-gray-light)] pl-2">
            <button
              type="button"
              title={`Eliminar ${item.name}`}
              aria-label={`Eliminar ${item.name}`}
              disabled={isBusy}
              onClick={() => onDelete(item)}
              className={`${actionButtonClass} text-[var(--color-red)]`}
            >
              <Trash2 size={16} aria-hidden="true" />
            </button>
          </div>
        </>
      )}
    </div>
  )
}
