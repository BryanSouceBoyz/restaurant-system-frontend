import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2, X } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import type { Resolver } from 'react-hook-form'
import type { User } from '../../users/types/user-types'
import {
  assignWaiterSchema,
  buildOccupyTableSchema,
  buildReserveTableSchema,
  type AssignWaiterFormValues,
  type OccupyTableFormValues,
  type ReserveTableFormValues,
} from '../schemas/table-schema'
import type { RestaurantTable } from '../types/table-types'
import { getWaiterName } from '../utils/table-utils'

interface TableOperationDialogBaseProps {
  table: RestaurantTable | null
  waiters: User[]
  isSubmitting: boolean
  onClose: () => void
}

interface OccupyTableDialogProps extends TableOperationDialogBaseProps {
  onSubmit: (values: OccupyTableFormValues) => Promise<void> | void
}

interface ReserveTableDialogProps extends TableOperationDialogBaseProps {
  onSubmit: (values: ReserveTableFormValues) => Promise<void> | void
}

interface AssignWaiterDialogProps extends TableOperationDialogBaseProps {
  onSubmit: (values: AssignWaiterFormValues) => Promise<void> | void
}

const inputClass = 'h-11 w-full rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] px-3 text-sm text-[var(--color-charcoal)] outline-none transition focus:border-[var(--color-burgundy)] focus:ring-2 focus:ring-[rgba(122,15,46,0.16)] aria-[invalid=true]:border-[var(--color-red)]'
const textareaClass = 'min-h-24 w-full rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] px-3 py-2 text-sm text-[var(--color-charcoal)] outline-none transition focus:border-[var(--color-burgundy)] focus:ring-2 focus:ring-[rgba(122,15,46,0.16)] aria-[invalid=true]:border-[var(--color-red)]'
const labelClass = 'text-sm font-medium text-[var(--color-charcoal)]'

const getDefaultDateTimeLocal = () => {
  const date = new Date(Date.now() + 60 * 60 * 1000)
  date.setMinutes(Math.ceil(date.getMinutes() / 15) * 15, 0, 0)
  const offsetMs = date.getTimezoneOffset() * 60_000
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16)
}

export function OccupyTableDialog({ table, waiters, isSubmitting, onClose, onSubmit }: OccupyTableDialogProps) {
  const schema = useMemo(() => buildOccupyTableSchema(table?.capacity ?? 20), [table?.capacity])
  const defaultValues = useMemo<OccupyTableFormValues>(() => ({
    partySize: table?.reservation?.partySize ?? table?.currentPartySize ?? 2,
    assignedWaiterId: table?.assignedWaiterId ?? '',
    guestName: table?.reservation?.guestName ?? '',
    notes: '',
  }), [table])

  const {
    register,
    handleSubmit,
    reset,
    setFocus,
    formState: { errors },
  } = useForm<OccupyTableFormValues>({
    resolver: zodResolver(schema) as Resolver<OccupyTableFormValues>,
    defaultValues,
  })

  useEffect(() => {
    if (!table) return undefined
    reset(defaultValues)
    const timer = window.setTimeout(() => setFocus('partySize'), 0)
    return () => window.clearTimeout(timer)
  }, [defaultValues, reset, setFocus, table])

  if (!table) return null

  const submit = handleSubmit((values) => {
    void onSubmit({
      ...values,
      partySize: Number(values.partySize),
      assignedWaiterId: values.assignedWaiterId || undefined,
      guestName: values.guestName?.trim() || undefined,
      notes: values.notes?.trim() || undefined,
    })
  })

  return (
    <OperationDialog
      title={`Sentar clientes en ${table.code}`}
      description={`Capacidad máxima: ${table.capacity} personas.`}
      submitLabel="Ocupar mesa"
      isSubmitting={isSubmitting}
      onClose={onClose}
      onSubmit={submit}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="occupy-party-size" label="Cantidad de personas" error={errors.partySize?.message}>
          <input id="occupy-party-size" type="number" min="1" max={table.capacity} className={inputClass} aria-invalid={Boolean(errors.partySize)} {...register('partySize')} />
        </Field>
        <Field id="occupy-waiter" label="Mesero asignado" error={errors.assignedWaiterId?.message}>
          <select id="occupy-waiter" className={inputClass} aria-invalid={Boolean(errors.assignedWaiterId)} {...register('assignedWaiterId')}>
            <option value="">Sin cambio</option>
            {waiters.map((waiter) => <option key={waiter.id} value={waiter.id}>{waiter.firstName} {waiter.lastName}</option>)}
          </select>
        </Field>
      </div>
      <Field id="occupy-guest-name" label="Nombre del cliente" error={errors.guestName?.message}>
        <input id="occupy-guest-name" className={inputClass} aria-invalid={Boolean(errors.guestName)} {...register('guestName')} />
      </Field>
      <Field id="occupy-notes" label="Notas" error={errors.notes?.message}>
        <textarea id="occupy-notes" className={textareaClass} aria-invalid={Boolean(errors.notes)} {...register('notes')} />
      </Field>
    </OperationDialog>
  )
}

export function ReserveTableDialog({ table, waiters, isSubmitting, onClose, onSubmit }: ReserveTableDialogProps) {
  const schema = useMemo(() => buildReserveTableSchema(table?.capacity ?? 20), [table?.capacity])
  const defaultValues = useMemo<ReserveTableFormValues>(() => ({
    guestName: '',
    guestPhone: '',
    partySize: table?.capacity && table.capacity < 4 ? table.capacity : 4,
    scheduledAt: getDefaultDateTimeLocal(),
    notes: '',
  }), [table])

  const {
    register,
    handleSubmit,
    reset,
    setFocus,
    formState: { errors },
  } = useForm<ReserveTableFormValues>({
    resolver: zodResolver(schema) as Resolver<ReserveTableFormValues>,
    defaultValues,
  })

  useEffect(() => {
    if (!table) return undefined
    reset(defaultValues)
    const timer = window.setTimeout(() => setFocus('guestName'), 0)
    return () => window.clearTimeout(timer)
  }, [defaultValues, reset, setFocus, table])

  if (!table) return null

  const submit = handleSubmit((values) => {
    void onSubmit({
      ...values,
      guestName: values.guestName.trim(),
      guestPhone: values.guestPhone.trim(),
      partySize: Number(values.partySize),
      notes: values.notes?.trim() || undefined,
    })
  })

  return (
    <OperationDialog
      title={`Reservar ${table.code}`}
      description={`Capacidad máxima: ${table.capacity} personas. Mesero actual: ${getWaiterName(waiters, table.assignedWaiterId)}.`}
      submitLabel="Registrar reserva"
      isSubmitting={isSubmitting}
      onClose={onClose}
      onSubmit={submit}
    >
      <Field id="reserve-guest-name" label="Nombre del cliente" error={errors.guestName?.message}>
        <input id="reserve-guest-name" className={inputClass} aria-invalid={Boolean(errors.guestName)} {...register('guestName')} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="reserve-phone" label="Teléfono" error={errors.guestPhone?.message}>
          <input id="reserve-phone" className={inputClass} aria-invalid={Boolean(errors.guestPhone)} {...register('guestPhone')} />
        </Field>
        <Field id="reserve-party-size" label="Cantidad de personas" error={errors.partySize?.message}>
          <input id="reserve-party-size" type="number" min="1" max={table.capacity} className={inputClass} aria-invalid={Boolean(errors.partySize)} {...register('partySize')} />
        </Field>
      </div>
      <Field id="reserve-scheduled-at" label="Fecha y hora" error={errors.scheduledAt?.message}>
        <input id="reserve-scheduled-at" type="datetime-local" className={inputClass} aria-invalid={Boolean(errors.scheduledAt)} {...register('scheduledAt')} />
      </Field>
      <Field id="reserve-notes" label="Notas" error={errors.notes?.message}>
        <textarea id="reserve-notes" className={textareaClass} aria-invalid={Boolean(errors.notes)} {...register('notes')} />
      </Field>
    </OperationDialog>
  )
}

export function AssignWaiterDialog({ table, waiters, isSubmitting, onClose, onSubmit }: AssignWaiterDialogProps) {
  const defaultValues = useMemo<AssignWaiterFormValues>(() => ({
    waiterId: table?.assignedWaiterId ?? '',
  }), [table?.assignedWaiterId])

  const {
    register,
    handleSubmit,
    reset,
    setFocus,
    formState: { errors },
  } = useForm<AssignWaiterFormValues>({
    resolver: zodResolver(assignWaiterSchema) as Resolver<AssignWaiterFormValues>,
    defaultValues,
  })

  useEffect(() => {
    if (!table) return undefined
    reset(defaultValues)
    const timer = window.setTimeout(() => setFocus('waiterId'), 0)
    return () => window.clearTimeout(timer)
  }, [defaultValues, reset, setFocus, table])

  if (!table) return null

  const submit = handleSubmit((values) => {
    void onSubmit({ waiterId: values.waiterId || undefined })
  })

  return (
    <OperationDialog
      title={`Asignar mesero a ${table.code}`}
      description="Solo se muestran usuarios activos con rol mesero."
      submitLabel="Guardar asignación"
      isSubmitting={isSubmitting}
      onClose={onClose}
      onSubmit={submit}
    >
      <Field id="assign-waiter" label="Mesero" error={errors.waiterId?.message}>
        <select id="assign-waiter" className={inputClass} aria-invalid={Boolean(errors.waiterId)} {...register('waiterId')}>
          <option value="">Sin mesero asignado</option>
          {waiters.map((waiter) => <option key={waiter.id} value={waiter.id}>{waiter.firstName} {waiter.lastName}</option>)}
        </select>
      </Field>
    </OperationDialog>
  )
}

function OperationDialog({
  title,
  description,
  submitLabel,
  isSubmitting,
  onClose,
  onSubmit,
  children,
}: {
  title: string
  description: string
  submitLabel: string
  isSubmitting: boolean
  onClose: () => void
  onSubmit: () => void
  children: ReactNode
}) {
  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Escape') onClose()
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[rgba(31,31,31,0.5)] p-4" role="presentation">
      <section role="dialog" aria-modal="true" aria-labelledby="table-operation-title" aria-describedby="table-operation-description" onKeyDown={handleKeyDown} className="flex max-h-[92vh] w-full max-w-lg flex-col rounded-lg bg-[var(--color-white)] shadow-2xl">
        <div className="flex flex-shrink-0 items-start justify-between gap-4 border-b border-[var(--color-gray-light)] px-5 py-4">
          <div>
            <h2 id="table-operation-title" className="text-lg font-semibold text-[var(--color-charcoal)]">{title}</h2>
            <p id="table-operation-description" className="mt-1 text-sm text-[var(--color-gray-medium)]">{description}</p>
          </div>
          <button type="button" aria-label="Cerrar operación de mesa" onClick={onClose} className="rounded-lg p-2 text-[var(--color-gray-medium)] transition hover:bg-[var(--color-gray-light)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)]">
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <form noValidate onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5">
            {children}
          </div>
          <div className="flex flex-shrink-0 flex-col-reverse gap-3 border-t border-[var(--color-gray-light)] px-5 py-4 sm:flex-row sm:justify-end">
            <button type="button" onClick={onClose} className="rounded-lg border border-[var(--color-gray-light)] px-4 py-2 text-sm font-semibold text-[var(--color-charcoal)] transition hover:bg-[var(--color-gray-light)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)]">Cancelar</button>
            <button type="submit" disabled={isSubmitting} className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--color-burgundy)] px-4 py-2 text-sm font-semibold text-[var(--color-white)] transition hover:bg-[var(--color-burgundy-dark)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70">
              {isSubmitting && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
              {submitLabel}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <label className={labelClass} htmlFor={id}>{label}</label>
      {children}
      {error && <p className="text-xs font-medium text-[var(--color-red)]">{error}</p>}
    </div>
  )
}
