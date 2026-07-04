import { Clock3, Loader2, Tag, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import type { KeyboardEvent } from 'react'
import type { MenuCategory, MenuItem, MenuItemAvailability, MenuItemStatus } from '../types/menu-types'
import {
  allergenLabels,
  availabilityLabels,
  dietaryTagLabels,
  formatMenuDateTime,
  formatMenuPrice,
  getAvailabilityBadgeClass,
  getCategoryName,
  getStatusBadgeClass,
  itemStatusLabels,
} from '../utils/menu-utils'
import { MenuItemActions } from './MenuItemActions'
import { MenuItemImage } from './MenuItemImage'

interface MenuItemDetailsDrawerProps {
  open: boolean
  item?: MenuItem
  categories: MenuCategory[]
  canManage: boolean
  isLoading: boolean
  isActionBusy: boolean
  onClose: () => void
  onEdit: (item: MenuItem) => void
  onStatusChange: (item: MenuItem, status: MenuItemStatus) => void
  onAvailabilityChange: (item: MenuItem, availability: MenuItemAvailability) => void
  onFeaturedChange: (item: MenuItem, featured: boolean) => void
  onDelete: (item: MenuItem) => void
}

export function MenuItemDetailsDrawer({
  open,
  item,
  categories,
  canManage,
  isLoading,
  isActionBusy,
  onClose,
  onEdit,
  onStatusChange,
  onAvailabilityChange,
  onFeaturedChange,
  onDelete,
}: MenuItemDetailsDrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open) return undefined

    const handleDocumentKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      onCloseRef.current()
    }

    document.addEventListener('keydown', handleDocumentKeyDown)
    return () => document.removeEventListener('keydown', handleDocumentKeyDown)
  }, [open])

  if (!open) return null

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      onClose()
      return
    }

    if (event.key !== 'Tab') return

    const focusable = drawerRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    )
    if (!focusable || focusable.length === 0) return

    const first = focusable[0]
    const last = focusable[focusable.length - 1]

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-[rgba(31,31,31,0.45)]" role="presentation">
      <aside
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="menu-details-title"
        onKeyDown={handleKeyDown}
        className="ml-auto flex h-full w-full max-w-xl flex-col bg-[var(--color-white)] shadow-2xl sm:w-[92vw] md:w-[600px]"
      >
        <div className="flex flex-shrink-0 items-start justify-between gap-4 border-b border-[var(--color-gray-light)] px-5 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-burgundy)]">Detalle de plato</p>
            <h2 id="menu-details-title" className="text-xl font-semibold text-[var(--color-charcoal)]">
              {item?.name ?? 'Cargando plato'}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Cerrar detalle de plato"
            onClick={onClose}
            className="rounded-lg p-2 text-[var(--color-gray-medium)] transition hover:bg-[var(--color-gray-light)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)]"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
          {isLoading || !item ? (
            <div className="flex min-h-80 items-center justify-center gap-2 text-sm text-[var(--color-gray-medium)]">
              <Loader2 size={18} className="animate-spin" aria-hidden="true" />
              Cargando información
            </div>
          ) : (
            <div className="space-y-6">
              <section className="rounded-lg border border-[var(--color-gray-light)] bg-[rgba(251,247,242,0.72)] p-4">
                <div className="flex items-start gap-4">
                  <MenuItemImage item={item} className="h-24 w-24" />
                  <div className="min-w-0 flex-1">
                    <h3 className="text-lg font-semibold text-[var(--color-charcoal)]">{item.name}</h3>
                    <p className="mt-1 text-sm text-[var(--color-gray-medium)]">{getCategoryName(categories, item.categoryId)}</p>
                    <p className="mt-3 text-xl font-semibold text-[var(--color-burgundy-dark)]">{formatMenuPrice(item.price)}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${getAvailabilityBadgeClass(item.availability)}`}>
                        {availabilityLabels[item.availability]}
                      </span>
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${getStatusBadgeClass(item.status)}`}>
                        {itemStatusLabels[item.status]}
                      </span>
                      {item.featured && <span className="inline-flex rounded-full bg-[rgba(212,175,55,0.16)] px-2.5 py-1 text-xs font-semibold text-[var(--color-gold-dark)] ring-1 ring-[rgba(212,175,55,0.24)]">Destacado</span>}
                    </div>
                  </div>
                </div>
                <p className="mt-4 text-sm leading-6 text-[var(--color-charcoal)]">{item.description}</p>
              </section>

              <section className="grid gap-3 sm:grid-cols-2">
                <InfoItem label="Preparación" value={`${item.preparationTimeMinutes} minutos`} icon={<Clock3 size={16} aria-hidden="true" />} />
                <InfoItem label="Referencias activas" value={String(item.activeOrderReferences)} />
                <InfoItem label="Creado" value={formatMenuDateTime(item.createdAt)} />
                <InfoItem label="Actualizado" value={formatMenuDateTime(item.updatedAt)} />
              </section>

              <TagsSection title="Alérgenos" values={item.allergens.map((allergen) => allergenLabels[allergen])} />
              <TagsSection title="Etiquetas alimentarias" values={item.dietaryTags.map((tag) => dietaryTagLabels[tag])} />

              <section>
                <h3 className="mb-3 text-sm font-semibold text-[var(--color-charcoal)]">Acciones disponibles</h3>
                <div className="rounded-lg border border-[var(--color-gray-light)] p-2">
                  <MenuItemActions
                    item={item}
                    canManage={canManage}
                    isBusy={isActionBusy}
                    onView={() => undefined}
                    onEdit={onEdit}
                    onStatusChange={onStatusChange}
                    onAvailabilityChange={onAvailabilityChange}
                    onFeaturedChange={onFeaturedChange}
                    onDelete={onDelete}
                  />
                </div>
              </section>

              <section>
                <h3 className="mb-3 text-sm font-semibold text-[var(--color-charcoal)]">Actividad reciente</h3>
                <div className="space-y-2">
                  {item.activity.map((activity) => (
                    <div key={activity.id} className="rounded-lg border border-[var(--color-gray-light)] p-3">
                      <p className="text-sm font-medium text-[var(--color-charcoal)]">{activity.description}</p>
                      <p className="mt-1 text-xs text-[var(--color-gray-medium)]">{formatMenuDateTime(activity.createdAt)}</p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </div>
      </aside>
    </div>
  )
}

function InfoItem({ label, value, icon }: { label: string; value: string; icon?: ReactNode }) {
  return (
    <div className="rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] p-3">
      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[var(--color-gray-medium)]">
        {icon}
        {label}
      </p>
      <p className="mt-1 text-sm font-medium text-[var(--color-charcoal)]">{value}</p>
    </div>
  )
}

function TagsSection({ title, values }: { title: string; values: string[] }) {
  return (
    <section>
      <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-[var(--color-charcoal)]">
        <Tag size={16} className="text-[var(--color-burgundy)]" aria-hidden="true" />
        {title}
      </h3>
      {values.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {values.map((value) => (
            <span key={value} className="rounded-full border border-[var(--color-gray-light)] px-2.5 py-1 text-xs font-semibold text-[var(--color-charcoal)]">
              {value}
            </span>
          ))}
        </div>
      ) : (
        <p className="text-sm text-[var(--color-gray-medium)]">Sin registros.</p>
      )}
    </section>
  )
}
