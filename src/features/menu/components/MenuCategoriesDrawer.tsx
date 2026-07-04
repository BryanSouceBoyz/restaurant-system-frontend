import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowDown, ArrowUp, Loader2, Pencil, Plus, Power, Trash2, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { useForm } from 'react-hook-form'
import type { Resolver } from 'react-hook-form'
import type { MenuCategory, MenuCategoryStatus } from '../types/menu-types'
import { buildMenuCategorySchema } from '../schemas/menu-schema'
import type { MenuCategoryFormValues } from '../schemas/menu-schema'
import { categoryStatusLabels, categoryStatusOptions, getStatusBadgeClass } from '../utils/menu-utils'

interface MenuCategoriesDrawerProps {
  open: boolean
  categories: MenuCategory[]
  isSubmitting: boolean
  onClose: () => void
  onSubmit: (mode: 'create' | 'edit', values: MenuCategoryFormValues, category?: MenuCategory) => Promise<void> | void
  onStatusChange: (category: MenuCategory, status: MenuCategoryStatus) => void
  onDelete: (category: MenuCategory) => void
  onReorder: (orderedIds: string[]) => void
}

const inputClass =
  'h-11 w-full rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] px-3 text-sm text-[var(--color-charcoal)] outline-none transition focus:border-[var(--color-burgundy)] focus:ring-2 focus:ring-[rgba(122,15,46,0.16)] aria-[invalid=true]:border-[var(--color-red)]'
const textareaClass =
  'min-h-20 w-full rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] px-3 py-2 text-sm text-[var(--color-charcoal)] outline-none transition focus:border-[var(--color-burgundy)] focus:ring-2 focus:ring-[rgba(122,15,46,0.16)] aria-[invalid=true]:border-[var(--color-red)]'
const iconButtonClass =
  'inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--color-gray-light)] text-[var(--color-burgundy)] transition hover:bg-[rgba(122,15,46,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)] disabled:cursor-not-allowed disabled:opacity-50'

export function MenuCategoriesDrawer({
  open,
  categories,
  isSubmitting,
  onClose,
  onSubmit,
  onStatusChange,
  onDelete,
  onReorder,
}: MenuCategoriesDrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null)
  const [editingCategory, setEditingCategory] = useState<MenuCategory | null>(null)
  const schema = useMemo(() => buildMenuCategorySchema(categories, editingCategory?.id), [categories, editingCategory?.id])
  const defaultValues = useMemo<MenuCategoryFormValues>(
    () => ({
      name: editingCategory?.name ?? '',
      description: editingCategory?.description ?? '',
      status: editingCategory?.status ?? 'active',
    }),
    [editingCategory],
  )

  const {
    register,
    handleSubmit,
    reset,
    setFocus,
    formState: { errors },
  } = useForm<MenuCategoryFormValues>({
    resolver: zodResolver(schema) as Resolver<MenuCategoryFormValues>,
    defaultValues,
  })

  useEffect(() => {
    if (!open) return undefined
    reset(defaultValues)
    const timer = window.setTimeout(() => setFocus('name'), 0)
    return () => window.clearTimeout(timer)
  }, [defaultValues, open, reset, setFocus])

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

  const submit = handleSubmit(async (values) => {
    await onSubmit(editingCategory ? 'edit' : 'create', {
      ...values,
      name: values.name.trim(),
      description: values.description?.trim() || undefined,
    }, editingCategory ?? undefined)
    setEditingCategory(null)
    reset({ name: '', description: '', status: 'active' })
  })

  const moveCategory = (category: MenuCategory, direction: 'up' | 'down') => {
    const ordered = [...categories].sort((first, second) => first.displayOrder - second.displayOrder)
    const index = ordered.findIndex((entry) => entry.id === category.id)
    const nextIndex = direction === 'up' ? index - 1 : index + 1
    if (index < 0 || nextIndex < 0 || nextIndex >= ordered.length) return

    const [current] = ordered.splice(index, 1)
    ordered.splice(nextIndex, 0, current)
    onReorder(ordered.map((entry) => entry.id))
  }

  return (
    <div className="fixed inset-0 z-50 bg-[rgba(31,31,31,0.45)]" role="presentation">
      <aside
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="menu-categories-title"
        onKeyDown={handleKeyDown}
        className="ml-auto flex h-full w-full max-w-2xl flex-col bg-[var(--color-white)] shadow-2xl sm:w-[92vw] md:w-[680px]"
      >
        <div className="flex flex-shrink-0 items-start justify-between gap-4 border-b border-[var(--color-gray-light)] px-5 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-burgundy)]">Categorías</p>
            <h2 id="menu-categories-title" className="text-xl font-semibold text-[var(--color-charcoal)]">Administrar categorías</h2>
          </div>
          <button type="button" aria-label="Cerrar administración de categorías" onClick={onClose} className="rounded-lg p-2 text-[var(--color-gray-medium)] transition hover:bg-[var(--color-gray-light)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)]">
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
          <form noValidate onSubmit={submit} className="rounded-lg border border-[var(--color-gray-light)] bg-[rgba(251,247,242,0.6)] p-4">
            <h3 className="text-sm font-semibold text-[var(--color-charcoal)]">{editingCategory ? 'Editar categoría' : 'Nueva categoría'}</h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label htmlFor="menu-category-name" className="text-sm font-medium text-[var(--color-charcoal)]">Nombre</label>
                <input id="menu-category-name" className={inputClass} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'category-name-error' : undefined} {...register('name')} />
                {errors.name?.message && <p id="category-name-error" className="text-xs font-medium text-[var(--color-red)]">{errors.name.message}</p>}
              </div>
              <div className="space-y-1">
                <label htmlFor="menu-category-status" className="text-sm font-medium text-[var(--color-charcoal)]">Estado</label>
                <select id="menu-category-status" className={inputClass} {...register('status')}>
                  {categoryStatusOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
              </div>
            </div>
            <div className="mt-3 space-y-1">
              <label htmlFor="menu-category-description" className="text-sm font-medium text-[var(--color-charcoal)]">Descripción</label>
              <textarea id="menu-category-description" className={textareaClass} aria-invalid={Boolean(errors.description)} {...register('description')} />
              {errors.description?.message && <p className="text-xs font-medium text-[var(--color-red)]">{errors.description.message}</p>}
            </div>
            <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              {editingCategory && (
                <button type="button" onClick={() => setEditingCategory(null)} className="rounded-lg border border-[var(--color-gray-light)] px-4 py-2 text-sm font-semibold text-[var(--color-charcoal)] transition hover:bg-[var(--color-gray-light)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)]">
                  Cancelar edición
                </button>
              )}
              <button type="submit" disabled={isSubmitting} className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--color-burgundy)] px-4 py-2 text-sm font-semibold text-[var(--color-white)] transition hover:bg-[var(--color-burgundy-dark)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70">
                {isSubmitting ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Plus size={16} aria-hidden="true" />}
                {editingCategory ? 'Guardar categoría' : 'Crear categoría'}
              </button>
            </div>
          </form>

          <div className="mt-5 space-y-3">
            {categories.map((category, index) => {
              const nextStatus: MenuCategoryStatus = category.status === 'active' ? 'inactive' : 'active'

              return (
                <article key={category.id} className="rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold text-[var(--color-charcoal)]">{category.name}</h3>
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${getStatusBadgeClass(category.status)}`}>
                          {categoryStatusLabels[category.status]}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-[var(--color-gray-medium)]">{category.description || 'Sin descripción.'}</p>
                      <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-[var(--color-gray-medium)]">
                        Posición {category.displayOrder} - {category.itemCount} plato{category.itemCount === 1 ? '' : 's'}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button type="button" title={`Subir ${category.name}`} aria-label={`Subir ${category.name}`} disabled={index === 0 || isSubmitting} onClick={() => moveCategory(category, 'up')} className={iconButtonClass}>
                        <ArrowUp size={16} aria-hidden="true" />
                      </button>
                      <button type="button" title={`Bajar ${category.name}`} aria-label={`Bajar ${category.name}`} disabled={index === categories.length - 1 || isSubmitting} onClick={() => moveCategory(category, 'down')} className={iconButtonClass}>
                        <ArrowDown size={16} aria-hidden="true" />
                      </button>
                      <button type="button" title={`Editar ${category.name}`} aria-label={`Editar ${category.name}`} onClick={() => setEditingCategory(category)} className={iconButtonClass}>
                        <Pencil size={16} aria-hidden="true" />
                      </button>
                      <button type="button" title={nextStatus === 'active' ? `Activar ${category.name}` : `Desactivar ${category.name}`} aria-label={nextStatus === 'active' ? `Activar ${category.name}` : `Desactivar ${category.name}`} disabled={isSubmitting} onClick={() => onStatusChange(category, nextStatus)} className={iconButtonClass}>
                        <Power size={16} aria-hidden="true" />
                      </button>
                      <button type="button" title={`Eliminar ${category.name}`} aria-label={`Eliminar ${category.name}`} disabled={isSubmitting} onClick={() => onDelete(category)} className={`${iconButtonClass} text-[var(--color-red)]`}>
                        <Trash2 size={16} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      </aside>
    </div>
  )
}
