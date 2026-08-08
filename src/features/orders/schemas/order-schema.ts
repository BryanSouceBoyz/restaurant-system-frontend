import { z } from 'zod'

const orderLineSchema = z.object({
  menuItemId: z.string().min(1, 'Selecciona un plato.'),
  quantity: z.coerce.number().int().min(1, 'La cantidad mínima es 1.').max(30, 'La cantidad máxima por plato es 30.'),
  notes: z.string().trim().max(160, 'Las notas del plato no pueden superar 160 caracteres.').optional(),
})

export const orderFormSchema = z.object({
  tableId: z.string().min(1, 'Selecciona una mesa ocupada.'),
  waiterId: z.string().min(1, 'Selecciona un mesero.'),
  guestName: z.string().trim().max(80, 'El nombre del cliente no puede superar 80 caracteres.').optional(),
  notes: z.string().trim().max(300, 'Las notas generales no pueden superar 300 caracteres.').optional(),
  items: z.array(orderLineSchema).min(1, 'Agrega al menos un plato al pedido.'),
})

export type OrderFormValues = z.infer<typeof orderFormSchema>
