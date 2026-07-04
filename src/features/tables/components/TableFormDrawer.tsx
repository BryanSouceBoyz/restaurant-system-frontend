import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2, X } from 'lucide-react'
import { useEffect, useMemo, useRef } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import type { Resolver } from 'react-hook-form'
import type { RestaurantTable, TableArea } from '../types/table-types'
import { buildTableSchema, type TableFormValues } from '../schemas/table-schema'
import { tableShapeOptions, tableStatusOptions } from '../utils/table-utils'

interface TableFormDrawerProps {
  open: boolean
  mode: 'create' | 'edit'
  table?: RestaurantTable | null
  tables: RestaurantTable[]
  areas: TableArea[]
  isSubmitting: boolean
  onClose: () => void
  onSubmit: (values: TableFormValues) => Promise<void> | void
}

const inputClass = 'h-11 w-full rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] px-3 text-sm text-[var(--color-charcoal)] outline-none transition focus:border-[var(--color-burgundy)] focus:ring-2 focus:ring-[rgba(122,15,46,0.16)] aria-[invalid=true]:border-[var(--color-red)]'
const textareaClass = 'min-h-24 w-full rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] px-3 py-2 text-sm text-[var(--color-charcoal)] outline-none transition focus:border-[var(--color-burgundy)] focus:ring-2 focus:ring-[rgba(122,15,46,0.16)] aria-[invalid=true]:border-[var(--color-red)]'
const labelClass = 'text-sm font-medium text-[var(--color-charcoal)]'

export function TableFormDrawer({ open, mode, table, tables, areas, isSubmitting, onClose, onSubmit }: TableFormDrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null)
  const isCreate = mode === 'create'
  const activeAreas = useMemo(() => areas.filter((area) => area.status === 'active' || area.id === table?.areaId), [areas, table?.areaId])
  const schema = useMemo(() => buildTableSchema({ tables, areas: activeAreas, currentId: table?.id, currentPartySize: table?.currentPartySize }), [activeAreas, table, tables])
  const defaultValues = useMemo<TableFormValues>(() => ({
    code: table?.code ?? '',
    name: table?.name ?? '',
    areaId: table?.areaId ?? activeAreas[0]?.id ?? '',
    capacity: table?.capacity ?? 4,
    shape: table?.shape ?? 'square',
    status: table?.status ?? 'available',
    notes: table?.notes ?? '',
    displayOrder: table?.displayOrder ?? undefined,
  }), [activeAreas, table])

  const {
    register,
    handleSubmit,
    reset,
    setFocus,
    formState: { errors, isDirty },
  } = useForm<TableFormValues>({
    resolver: zodResolver(schema) as Resolver<TableFormValues>,
    defaultValues,
  })

  useEffect(() => {
    if (!open) return undefined
    reset(defaultValues)
    const timer = window.setTimeout(() => setFocus('code'), 0)
    return () => window.clearTimeout(timer)
  }, [defaultValues, open, reset, setFocus])

  if (!open) return null

  const closeSafely = () => {
    if (isDirty && !window.confirm('Hay cambios sin guardar. ¿Deseas cerrar el formulario?')) return
    onClose()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') closeSafely()
  }

  const submit = handleSubmit((values) => {
    void onSubmit({
      ...values,
      code: values.code.trim().toUpperCase(),
      name: values.name?.trim() || undefined,
      notes: values.notes?.trim() || undefined,
      capacity: Number(values.capacity),
      displayOrder: values.displayOrder ? Number(values.displayOrder) : undefined,
    })
  })

  const renderError = (field: keyof TableFormValues) => errors[field]?.message ? <p className="text-xs font-medium text-[var(--color-red)]">{String(errors[field]?.message)}</p> : null

  return (
    <div className="fixed inset-0 z-50 bg-[rgba(31,31,31,0.45)]" role="presentation">
      <div ref={drawerRef} role="dialog" aria-modal="true" aria-labelledby="table-form-title" onKeyDown={handleKeyDown} className="ml-auto flex h-full w-full max-w-2xl flex-col bg-[var(--color-white)] shadow-2xl sm:w-[94vw] md:w-[680px]">
        <div className="flex flex-shrink-0 items-start justify-between gap-4 border-b border-[var(--color-gray-light)] px-5 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-burgundy)]">{isCreate ? 'Nueva mesa' : 'Editar mesa'}</p>
            <h2 id="table-form-title" className="text-xl font-semibold text-[var(--color-charcoal)]">{isCreate ? 'Crear mesa' : `Editar ${table?.code ?? ''}`}</h2>
          </div>
          <button type="button" aria-label="Cerrar formulario de mesa" onClick={closeSafely} className="rounded-lg p-2 text-[var(--color-gray-medium)] transition hover:bg-[var(--color-gray-light)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)]">
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <form noValidate onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Código" id="table-code" error={renderError('code')}>
                <input id="table-code" aria-invalid={Boolean(errors.code)} className={inputClass} {...register('code')} />
              </Field>
              <Field label="Nombre opcional" id="table-name" error={renderError('name')}>
                <input id="table-name" aria-invalid={Boolean(errors.name)} className={inputClass} {...register('name')} />
              </Field>
              <Field label="Área" id="table-area" error={renderError('areaId')}>
                <select id="table-area" aria-invalid={Boolean(errors.areaId)} className={inputClass} {...register('areaId')}>
                  {activeAreas.map((area) => <option key={area.id} value={area.id}>{area.name}</option>)}
                </select>
              </Field>
              <Field label="Capacidad" id="table-capacity" error={renderError('capacity')}>
                <input id="table-capacity" type="number" min="1" max="20" aria-invalid={Boolean(errors.capacity)} className={inputClass} {...register('capacity')} />
              </Field>
              <Field label="Forma" id="table-shape" error={renderError('shape')}>
                <select id="table-shape" aria-invalid={Boolean(errors.shape)} className={inputClass} {...register('shape')}>
                  {tableShapeOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
              </Field>
              <Field label="Estado" id="table-status" error={renderError('status')}>
                <select id="table-status" aria-invalid={Boolean(errors.status)} className={inputClass} {...register('status')}>
                  {tableStatusOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
              </Field>
            </div>
            <Field label="Notas" id="table-notes" error={renderError('notes')}>
              <textarea id="table-notes" aria-invalid={Boolean(errors.notes)} className={textareaClass} {...register('notes')} />
            </Field>
          </div>
          <div className="flex flex-shrink-0 flex-col-reverse gap-3 border-t border-[var(--color-gray-light)] bg-[var(--color-white)] px-5 py-4 sm:flex-row sm:justify-end">
            <button type="button" onClick={closeSafely} className="rounded-lg border border-[var(--color-gray-light)] px-4 py-2 text-sm font-semibold text-[var(--color-charcoal)] transition hover:bg-[var(--color-gray-light)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)]">Cancelar</button>
            <button type="submit" disabled={isSubmitting} className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--color-burgundy)] px-4 py-2 text-sm font-semibold text-[var(--color-white)] transition hover:bg-[var(--color-burgundy-dark)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70">
              {isSubmitting && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
              {isCreate ? 'Crear mesa' : 'Guardar cambios'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function Field({ label, id, error, children }: { label: string; id: string; error: ReactNode; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <label className={labelClass} htmlFor={id}>{label}</label>
      {children}
      {error}
    </div>
  )
}
