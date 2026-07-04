import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowDown, ArrowUp, Loader2, Pencil, Plus, Power, Trash2, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { useForm } from 'react-hook-form'
import type { Resolver } from 'react-hook-form'
import type { TableArea, TableAreaStatus } from '../types/table-types'
import { buildTableAreaSchema, type TableAreaFormValues } from '../schemas/table-schema'

interface TableAreasDrawerProps {
  open: boolean
  areas: TableArea[]
  isSubmitting: boolean
  onClose: () => void
  onSubmit: (mode: 'create' | 'edit', values: TableAreaFormValues, area?: TableArea) => Promise<void> | void
  onStatusChange: (area: TableArea, status: TableAreaStatus) => void
  onDelete: (area: TableArea) => void
  onReorder: (orderedIds: string[]) => void
}

const inputClass = 'h-11 w-full rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] px-3 text-sm text-[var(--color-charcoal)] outline-none transition focus:border-[var(--color-burgundy)] focus:ring-2 focus:ring-[rgba(122,15,46,0.16)] aria-[invalid=true]:border-[var(--color-red)]'
const textareaClass = 'min-h-20 w-full rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] px-3 py-2 text-sm text-[var(--color-charcoal)] outline-none transition focus:border-[var(--color-burgundy)] focus:ring-2 focus:ring-[rgba(122,15,46,0.16)] aria-[invalid=true]:border-[var(--color-red)]'
const iconButtonClass = 'inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--color-gray-light)] text-[var(--color-burgundy)] transition hover:bg-[rgba(122,15,46,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)] disabled:cursor-not-allowed disabled:opacity-50'

export function TableAreasDrawer({ open, areas, isSubmitting, onClose, onSubmit, onStatusChange, onDelete, onReorder }: TableAreasDrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null)
  const [editingArea, setEditingArea] = useState<TableArea | null>(null)
  const schema = useMemo(() => buildTableAreaSchema(areas, editingArea?.id), [areas, editingArea?.id])
  const defaultValues = useMemo<TableAreaFormValues>(() => ({
    name: editingArea?.name ?? '',
    description: editingArea?.description ?? '',
    status: editingArea?.status ?? 'active',
  }), [editingArea])

  const {
    register,
    handleSubmit,
    reset,
    setFocus,
    formState: { errors },
  } = useForm<TableAreaFormValues>({
    resolver: zodResolver(schema) as Resolver<TableAreaFormValues>,
    defaultValues,
  })

  useEffect(() => {
    if (!open) return undefined
    reset(defaultValues)
    const timer = window.setTimeout(() => setFocus('name'), 0)
    return () => window.clearTimeout(timer)
  }, [defaultValues, open, reset, setFocus])

  if (!open) return null

  const submit = handleSubmit(async (values) => {
    await onSubmit(editingArea ? 'edit' : 'create', {
      ...values,
      name: values.name.trim(),
      description: values.description?.trim() || undefined,
    }, editingArea ?? undefined)
    setEditingArea(null)
    reset({ name: '', description: '', status: 'active' })
  })

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') onClose()
  }

  const moveArea = (area: TableArea, direction: 'up' | 'down') => {
    const ordered = [...areas].sort((first, second) => first.displayOrder - second.displayOrder)
    const index = ordered.findIndex((entry) => entry.id === area.id)
    const nextIndex = direction === 'up' ? index - 1 : index + 1
    if (index < 0 || nextIndex < 0 || nextIndex >= ordered.length) return
    const [current] = ordered.splice(index, 1)
    ordered.splice(nextIndex, 0, current)
    onReorder(ordered.map((entry) => entry.id))
  }

  return (
    <div className="fixed inset-0 z-50 bg-[rgba(31,31,31,0.45)]" role="presentation">
      <aside ref={drawerRef} role="dialog" aria-modal="true" aria-labelledby="table-areas-title" onKeyDown={handleKeyDown} className="ml-auto flex h-full w-full max-w-2xl flex-col bg-[var(--color-white)] shadow-2xl sm:w-[92vw] md:w-[680px]">
        <div className="flex flex-shrink-0 items-start justify-between gap-4 border-b border-[var(--color-gray-light)] px-5 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-burgundy)]">Áreas</p>
            <h2 id="table-areas-title" className="text-xl font-semibold text-[var(--color-charcoal)]">Administrar áreas</h2>
          </div>
          <button type="button" aria-label="Cerrar administración de áreas" onClick={onClose} className="rounded-lg p-2 text-[var(--color-gray-medium)] transition hover:bg-[var(--color-gray-light)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)]">
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
          <form noValidate onSubmit={submit} className="rounded-lg border border-[var(--color-gray-light)] bg-[rgba(251,247,242,0.6)] p-4">
            <h3 className="text-sm font-semibold text-[var(--color-charcoal)]">{editingArea ? 'Editar área' : 'Nueva área'}</h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label htmlFor="table-area-name" className="text-sm font-medium text-[var(--color-charcoal)]">Nombre</label>
                <input id="table-area-name" className={inputClass} aria-invalid={Boolean(errors.name)} {...register('name')} />
                {errors.name?.message && <p className="text-xs font-medium text-[var(--color-red)]">{errors.name.message}</p>}
              </div>
              <div className="space-y-1">
                <label htmlFor="table-area-status" className="text-sm font-medium text-[var(--color-charcoal)]">Estado</label>
                <select id="table-area-status" className={inputClass} {...register('status')}>
                  <option value="active">Activa</option>
                  <option value="inactive">Inactiva</option>
                </select>
              </div>
            </div>
            <div className="mt-3 space-y-1">
              <label htmlFor="table-area-description" className="text-sm font-medium text-[var(--color-charcoal)]">Descripción</label>
              <textarea id="table-area-description" className={textareaClass} aria-invalid={Boolean(errors.description)} {...register('description')} />
              {errors.description?.message && <p className="text-xs font-medium text-[var(--color-red)]">{errors.description.message}</p>}
            </div>
            <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              {editingArea && <button type="button" onClick={() => setEditingArea(null)} className="rounded-lg border border-[var(--color-gray-light)] px-4 py-2 text-sm font-semibold text-[var(--color-charcoal)] transition hover:bg-[var(--color-gray-light)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)]">Cancelar edición</button>}
              <button type="submit" disabled={isSubmitting} className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--color-burgundy)] px-4 py-2 text-sm font-semibold text-[var(--color-white)] transition hover:bg-[var(--color-burgundy-dark)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70">
                {isSubmitting ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Plus size={16} aria-hidden="true" />}
                {editingArea ? 'Guardar área' : 'Crear área'}
              </button>
            </div>
          </form>

          <div className="mt-5 space-y-3">
            {areas.map((area, index) => {
              const nextStatus: TableAreaStatus = area.status === 'active' ? 'inactive' : 'active'
              return (
                <article key={area.id} className="rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold text-[var(--color-charcoal)]">{area.name}</h3>
                        <span className="rounded-full bg-[rgba(122,15,46,0.08)] px-2.5 py-1 text-xs font-semibold text-[var(--color-burgundy)]">{area.status === 'active' ? 'Activa' : 'Inactiva'}</span>
                      </div>
                      <p className="mt-1 text-sm text-[var(--color-gray-medium)]">{area.description || 'Sin descripción.'}</p>
                      <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-[var(--color-gray-medium)]">Posición {area.displayOrder} · {area.tableCount} mesas · {area.occupiedCount} ocupadas · {area.reservedCount} reservadas</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button type="button" title={`Subir ${area.name}`} aria-label={`Subir ${area.name}`} disabled={index === 0 || isSubmitting} onClick={() => moveArea(area, 'up')} className={iconButtonClass}><ArrowUp size={16} aria-hidden="true" /></button>
                      <button type="button" title={`Bajar ${area.name}`} aria-label={`Bajar ${area.name}`} disabled={index === areas.length - 1 || isSubmitting} onClick={() => moveArea(area, 'down')} className={iconButtonClass}><ArrowDown size={16} aria-hidden="true" /></button>
                      <button type="button" title={`Editar ${area.name}`} aria-label={`Editar ${area.name}`} onClick={() => setEditingArea(area)} className={iconButtonClass}><Pencil size={16} aria-hidden="true" /></button>
                      <button type="button" title={nextStatus === 'active' ? `Activar ${area.name}` : `Desactivar ${area.name}`} aria-label={nextStatus === 'active' ? `Activar ${area.name}` : `Desactivar ${area.name}`} disabled={isSubmitting} onClick={() => onStatusChange(area, nextStatus)} className={iconButtonClass}><Power size={16} aria-hidden="true" /></button>
                      <button type="button" title={`Eliminar ${area.name}`} aria-label={`Eliminar ${area.name}`} disabled={isSubmitting} onClick={() => onDelete(area)} className={`${iconButtonClass} text-[var(--color-red)]`}><Trash2 size={16} aria-hidden="true" /></button>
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
