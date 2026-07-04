import { z } from 'zod'
import {
  TABLE_AREA_STATUSES,
  TABLE_SHAPES,
  TABLE_STATUSES,
  type RestaurantTable,
  type TableArea,
} from '../types/table-types'
import { normalizeTableText } from '../utils/table-utils'

const phoneRegex = /^[0-9+\-\s()]{7,20}$/u

const hasDuplicateAreaName = (name: string, areas: TableArea[], currentId?: string) => {
  const normalizedName = normalizeTableText(name)
  return areas.some((area) => normalizeTableText(area.name) === normalizedName && area.id !== currentId)
}

const hasDuplicateTableCode = (code: string, tables: RestaurantTable[], currentId?: string) => {
  const normalizedCode = normalizeTableText(code)
  return tables.some((table) => normalizeTableText(table.code) === normalizedCode && table.id !== currentId)
}

export const buildTableAreaSchema = (areas: TableArea[], currentId?: string) =>
  z
    .object({
      name: z.string().trim().min(2, 'Ingresa el nombre del área.').max(48, 'Usa 48 caracteres o menos.'),
      description: z.string().trim().max(160, 'Usa 160 caracteres o menos.').optional(),
      status: z.enum(TABLE_AREA_STATUSES, { message: 'Selecciona un estado.' }),
    })
    .superRefine((data, context) => {
      if (hasDuplicateAreaName(data.name, areas, currentId)) {
        context.addIssue({ code: 'custom', message: 'Ya existe un área con ese nombre.', path: ['name'] })
      }
    })

export const buildTableSchema = ({
  tables,
  areas,
  currentId,
  currentPartySize,
}: {
  tables: RestaurantTable[]
  areas: TableArea[]
  currentId?: string
  currentPartySize?: number
}) =>
  z
    .object({
      code: z.string().trim().min(2, 'Ingresa el código de la mesa.').max(16, 'Usa 16 caracteres o menos.'),
      name: z.string().trim().max(48, 'Usa 48 caracteres o menos.').optional(),
      areaId: z.string().trim().min(1, 'Selecciona un área activa.'),
      capacity: z.coerce.number({ message: 'Ingresa una capacidad válida.' }).int('Usa números completos.').min(1, 'La capacidad mínima es 1.').max(20, 'La capacidad máxima es 20.'),
      shape: z.enum(TABLE_SHAPES, { message: 'Selecciona una forma.' }),
      status: z.enum(TABLE_STATUSES, { message: 'Selecciona un estado.' }),
      notes: z.string().trim().max(220, 'Usa 220 caracteres o menos.').optional(),
      displayOrder: z.coerce.number().int().min(1).optional(),
    })
    .superRefine((data, context) => {
      const selectedArea = areas.find((area) => area.id === data.areaId)

      if (!selectedArea || selectedArea.status !== 'active') {
        context.addIssue({ code: 'custom', message: 'Selecciona un área activa.', path: ['areaId'] })
      }

      if (hasDuplicateTableCode(data.code, tables, currentId)) {
        context.addIssue({ code: 'custom', message: 'Ya existe una mesa con ese código.', path: ['code'] })
      }

      if (currentPartySize && data.capacity < currentPartySize) {
        context.addIssue({ code: 'custom', message: 'La capacidad no puede ser menor que el grupo sentado.', path: ['capacity'] })
      }
    })

export const buildOccupyTableSchema = (capacity: number) =>
  z.object({
    partySize: z.coerce.number({ message: 'Ingresa la cantidad de personas.' }).int('Usa números completos.').min(1, 'La cantidad mínima es 1.').max(capacity, `La mesa admite hasta ${capacity} personas.`),
    assignedWaiterId: z.string().optional(),
    guestName: z.string().trim().max(72, 'Usa 72 caracteres o menos.').optional(),
    notes: z.string().trim().max(220, 'Usa 220 caracteres o menos.').optional(),
  })

export const buildReserveTableSchema = (capacity: number) =>
  z
    .object({
      guestName: z.string().trim().min(2, 'Ingresa el nombre del cliente.').max(72, 'Usa 72 caracteres o menos.'),
      guestPhone: z.string().trim().regex(phoneRegex, 'Ingresa un teléfono válido.'),
      partySize: z.coerce.number({ message: 'Ingresa la cantidad de personas.' }).int('Usa números completos.').min(1, 'La cantidad mínima es 1.').max(capacity, `La mesa admite hasta ${capacity} personas.`),
      scheduledAt: z.string().trim().min(1, 'Selecciona fecha y hora.'),
      notes: z.string().trim().max(220, 'Usa 220 caracteres o menos.').optional(),
    })
    .superRefine((data, context) => {
      const selectedDate = new Date(data.scheduledAt)
      const now = new Date()
      const maxDate = new Date(now)
      maxDate.setMonth(maxDate.getMonth() + 6)

      if (Number.isNaN(selectedDate.getTime()) || selectedDate <= now) {
        context.addIssue({ code: 'custom', message: 'La reserva debe ser para una fecha futura.', path: ['scheduledAt'] })
      }

      if (selectedDate > maxDate) {
        context.addIssue({ code: 'custom', message: 'La reserva no puede superar seis meses.', path: ['scheduledAt'] })
      }
    })

export const assignWaiterSchema = z.object({
  waiterId: z.string().optional(),
})

export interface TableAreaFormValues {
  name: string
  description?: string
  status: (typeof TABLE_AREA_STATUSES)[number]
}

export interface TableFormValues {
  code: string
  name?: string
  areaId: string
  capacity: number
  shape: (typeof TABLE_SHAPES)[number]
  status: (typeof TABLE_STATUSES)[number]
  notes?: string
  displayOrder?: number
}

export interface OccupyTableFormValues {
  partySize: number
  assignedWaiterId?: string
  guestName?: string
  notes?: string
}

export interface ReserveTableFormValues {
  guestName: string
  guestPhone: string
  partySize: number
  scheduledAt: string
  notes?: string
}

export interface AssignWaiterFormValues {
  waiterId?: string
}
