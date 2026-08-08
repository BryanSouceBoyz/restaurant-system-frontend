import { Loader2, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { MenuItem } from '../../menu/types/menu-types'
import type { RestaurantTable } from '../../tables/types/table-types'
import type { User } from '../../users/types/user-types'
import { orderFormSchema, type OrderFormValues } from '../schemas/order-schema'
import type { RestaurantOrder } from '../types/order-types'
import { formatOrderPrice } from '../utils/order-utils'

interface OrderFormDrawerProps {
  open: boolean
  mode: 'create' | 'edit'
  order?: RestaurantOrder | null
  tables: RestaurantTable[]
  waiters: User[]
  menuItems: MenuItem[]
  lockedWaiterId?: string
  isSubmitting: boolean
  onClose: () => void
  onSubmit: (values: OrderFormValues) => Promise<void> | void
}

const inputClass = 'h-11 w-full rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] px-3 text-sm text-[var(--color-charcoal)] outline-none transition focus:border-[var(--color-burgundy)] focus:ring-2 focus:ring-[rgba(122,15,46,0.16)]'
const textareaClass = 'min-h-20 w-full rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] px-3 py-2 text-sm text-[var(--color-charcoal)] outline-none transition focus:border-[var(--color-burgundy)] focus:ring-2 focus:ring-[rgba(122,15,46,0.16)]'

export function OrderFormDrawer({
  open,
  mode,
  order,
  tables,
  waiters,
  menuItems,
  lockedWaiterId,
  isSubmitting,
  onClose,
  onSubmit,
}: OrderFormDrawerProps) {
  const occupiedTables = useMemo(
    () => tables.filter((table) => table.status === 'occupied' || table.id === order?.tableId),
    [order?.tableId, tables],
  )
  const availableItems = useMemo(
    () => menuItems.filter((item) => item.status === 'active' && item.availability === 'available'),
    [menuItems],
  )
  const defaultTable = occupiedTables[0]
  const initialWaiterId = lockedWaiterId || order?.waiterId || defaultTable?.assignedWaiterId || waiters[0]?.id || ''
  const [values, setValues] = useState<OrderFormValues>(() => ({
    tableId: order?.tableId || defaultTable?.id || '',
    waiterId: initialWaiterId,
    guestName: order?.guestName || '',
    notes: order?.notes || '',
    items: order?.items.map((item) => ({ menuItemId: item.menuItemId, quantity: item.quantity, notes: item.notes || '' })) || [],
  }))
  const [selectedMenuItemId, setSelectedMenuItemId] = useState('')
  const [error, setError] = useState('')

  if (!open) return null

  const itemById = (id: string) => menuItems.find((item) => item.id === id)
  const total = values.items.reduce((sum, line) => sum + (itemById(line.menuItemId)?.price ?? 0) * line.quantity, 0)

  const addItem = () => {
    if (!selectedMenuItemId) return
    const existing = values.items.find((line) => line.menuItemId === selectedMenuItemId)
    if (existing) {
      setValues((current) => ({
        ...current,
        items: current.items.map((line) => line.menuItemId === selectedMenuItemId ? { ...line, quantity: Math.min(30, line.quantity + 1) } : line),
      }))
    } else {
      setValues((current) => ({ ...current, items: [...current.items, { menuItemId: selectedMenuItemId, quantity: 1, notes: '' }] }))
    }
    setSelectedMenuItemId('')
    setError('')
  }

  const changeQuantity = (menuItemId: string, delta: number) => {
    setValues((current) => ({
      ...current,
      items: current.items.map((line) => line.menuItemId === menuItemId
        ? { ...line, quantity: Math.max(1, Math.min(30, line.quantity + delta)) }
        : line),
    }))
  }

  const submit = () => {
    const parsed = orderFormSchema.safeParse({
      ...values,
      guestName: values.guestName?.trim() || undefined,
      notes: values.notes?.trim() || undefined,
      items: values.items.map((line) => ({ ...line, notes: line.notes?.trim() || undefined })),
    })
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Revisa los datos del pedido.')
      return
    }
    setError('')
    void onSubmit(parsed.data)
  }

  return (
    <div className="fixed inset-0 z-50 bg-[rgba(31,31,31,0.45)]" role="presentation">
      <div role="dialog" aria-modal="true" aria-labelledby="order-form-title" className="ml-auto flex h-full w-full max-w-3xl flex-col bg-[var(--color-white)] shadow-2xl sm:w-[94vw] md:w-[760px]">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--color-gray-light)] px-5 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-burgundy)]">{mode === 'create' ? 'Nuevo pedido' : 'Editar borrador'}</p>
            <h2 id="order-form-title" className="text-xl font-semibold text-[var(--color-charcoal)]">{mode === 'create' ? 'Crear pedido' : `Editar ${order?.code ?? 'pedido'}`}</h2>
            <p className="mt-1 text-sm text-[var(--color-gray-medium)]">Los pedidos nacen como borrador y pueden revisarse antes de enviarlos a cocina.</p>
          </div>
          <button type="button" aria-label="Cerrar formulario de pedido" onClick={onClose} className="rounded-lg p-2 text-[var(--color-gray-medium)] transition hover:bg-[var(--color-gray-light)]"><X size={20} /></button>
        </div>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {occupiedTables.length === 0 && (
            <div className="rounded-xl border border-[rgba(217,119,6,0.28)] bg-[rgba(217,119,6,0.08)] p-4 text-sm text-[var(--color-orange)]">
              No hay mesas ocupadas. Debes sentar clientes desde Gestión de mesas antes de crear un pedido.
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-2 text-sm font-medium text-[var(--color-charcoal)]">
              Mesa ocupada
              <select className={inputClass} value={values.tableId} onChange={(event) => {
                const tableId = event.target.value
                const table = occupiedTables.find((entry) => entry.id === tableId)
                setValues((current) => ({
                  ...current,
                  tableId,
                  waiterId: lockedWaiterId || table?.assignedWaiterId || current.waiterId,
                }))
              }}>
                <option value="">Selecciona una mesa</option>
                {occupiedTables.map((table) => <option key={table.id} value={table.id}>{table.code}{table.name ? ` · ${table.name}` : ''} · {table.currentPartySize ?? '—'} personas</option>)}
              </select>
            </label>

            <label className="space-y-2 text-sm font-medium text-[var(--color-charcoal)]">
              Mesero responsable
              <select disabled={Boolean(lockedWaiterId)} className={`${inputClass} disabled:bg-[var(--color-gray-light)] disabled:text-[var(--color-gray-medium)]`} value={values.waiterId} onChange={(event) => setValues((current) => ({ ...current, waiterId: event.target.value }))}>
                <option value="">Selecciona un mesero</option>
                {waiters.map((waiter) => <option key={waiter.id} value={waiter.id}>{waiter.firstName} {waiter.lastName}</option>)}
              </select>
            </label>

            <label className="space-y-2 text-sm font-medium text-[var(--color-charcoal)] sm:col-span-2">
              Cliente o referencia opcional
              <input className={inputClass} value={values.guestName || ''} onChange={(event) => setValues((current) => ({ ...current, guestName: event.target.value }))} placeholder="Ej. Familia Rodríguez" maxLength={80} />
            </label>
          </div>

          <section className="rounded-2xl border border-[var(--color-gray-light)] bg-[rgba(251,247,242,0.48)] p-4">
            <div className="flex items-center gap-2">
              <ShoppingBag size={18} className="text-[var(--color-burgundy)]" />
              <h3 className="font-semibold text-[var(--color-charcoal)]">Platos del pedido</h3>
            </div>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <select aria-label="Seleccionar plato" className={`${inputClass} flex-1`} value={selectedMenuItemId} onChange={(event) => setSelectedMenuItemId(event.target.value)}>
                <option value="">Selecciona un plato disponible</option>
                {availableItems.map((item) => <option key={item.id} value={item.id}>{item.name} · {formatOrderPrice(item.price)}</option>)}
              </select>
              <button type="button" onClick={addItem} disabled={!selectedMenuItemId} className="flex h-11 items-center justify-center gap-2 rounded-lg bg-[var(--color-burgundy)] px-4 text-sm font-semibold text-[var(--color-white)] transition hover:bg-[var(--color-burgundy-dark)] disabled:cursor-not-allowed disabled:opacity-45">
                <Plus size={17} /> Agregar
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {values.items.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[var(--color-gray-light)] bg-[var(--color-white)] px-4 py-8 text-center text-sm text-[var(--color-gray-medium)]">Agrega al menos un plato para continuar.</div>
              ) : values.items.map((line) => {
                const item = itemById(line.menuItemId)
                return (
                  <article key={line.menuItemId} className="rounded-xl border border-[var(--color-gray-light)] bg-[var(--color-white)] p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-[var(--color-charcoal)]">{item?.name ?? 'Plato no disponible'}</p>
                        <p className="mt-1 text-xs text-[var(--color-gray-medium)]">{formatOrderPrice(item?.price ?? 0)} por unidad</p>
                      </div>
                      <button type="button" aria-label={`Quitar ${item?.name ?? 'plato'}`} onClick={() => setValues((current) => ({ ...current, items: current.items.filter((entry) => entry.menuItemId !== line.menuItemId) }))} className="rounded-lg p-2 text-[var(--color-red)] hover:bg-[rgba(220,38,38,0.08)]"><Trash2 size={16} /></button>
                    </div>
                    <div className="mt-3 grid gap-3 sm:grid-cols-[auto_1fr_auto] sm:items-center">
                      <div className="flex items-center rounded-lg border border-[var(--color-gray-light)]">
                        <button type="button" aria-label={`Restar ${item?.name ?? 'plato'}`} onClick={() => changeQuantity(line.menuItemId, -1)} className="p-2.5 text-[var(--color-burgundy)]"><Minus size={15} /></button>
                        <span className="min-w-8 text-center text-sm font-semibold">{line.quantity}</span>
                        <button type="button" aria-label={`Sumar ${item?.name ?? 'plato'}`} onClick={() => changeQuantity(line.menuItemId, 1)} className="p-2.5 text-[var(--color-burgundy)]"><Plus size={15} /></button>
                      </div>
                      <input value={line.notes || ''} onChange={(event) => setValues((current) => ({ ...current, items: current.items.map((entry) => entry.menuItemId === line.menuItemId ? { ...entry, notes: event.target.value } : entry) }))} placeholder="Nota del plato (opcional)" maxLength={160} className={inputClass} />
                      <p className="text-right text-sm font-semibold text-[var(--color-charcoal)]">{formatOrderPrice((item?.price ?? 0) * line.quantity)}</p>
                    </div>
                  </article>
                )
              })}
            </div>
          </section>

          <label className="space-y-2 text-sm font-medium text-[var(--color-charcoal)]">
            Notas generales
            <textarea className={textareaClass} value={values.notes || ''} onChange={(event) => setValues((current) => ({ ...current, notes: event.target.value }))} placeholder="Indicaciones generales para el pedido" maxLength={300} />
          </label>

          {error && <p role="alert" className="rounded-lg bg-[rgba(220,38,38,0.08)] px-3 py-2 text-sm font-medium text-[var(--color-red)]">{error}</p>}
        </div>

        <div className="flex flex-col gap-3 border-t border-[var(--color-gray-light)] bg-[var(--color-white)] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs uppercase tracking-wide text-[var(--color-gray-medium)]">Total del pedido</p>
            <p className="text-xl font-semibold text-[var(--color-charcoal)]">{formatOrderPrice(total)}</p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} disabled={isSubmitting} className="rounded-lg border border-[var(--color-gray-light)] px-4 py-2.5 text-sm font-semibold text-[var(--color-charcoal)] hover:bg-[var(--color-gray-light)] disabled:opacity-50">Cancelar</button>
            <button type="button" onClick={submit} disabled={isSubmitting || occupiedTables.length === 0} className="flex min-w-36 items-center justify-center gap-2 rounded-lg bg-[var(--color-burgundy)] px-4 py-2.5 text-sm font-semibold text-[var(--color-white)] hover:bg-[var(--color-burgundy-dark)] disabled:cursor-not-allowed disabled:opacity-50">
              {isSubmitting && <Loader2 size={16} className="animate-spin" />}
              {mode === 'create' ? 'Crear borrador' : 'Guardar cambios'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
