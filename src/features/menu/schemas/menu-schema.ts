import { z } from 'zod'
import {
  MENU_ALLERGENS,
  MENU_CATEGORY_STATUSES,
  MENU_DIETARY_TAGS,
  MENU_ITEM_AVAILABILITIES,
  MENU_ITEM_STATUSES,
} from '../types/menu-types'
import type { MenuCategory, MenuItem } from '../types/menu-types'
import { normalizeText } from '../utils/menu-utils'

const dataUrlImageRegex = /^data:image\/(png|jpeg|jpg|webp);base64,/u

const hasDuplicateCategoryName = (name: string, categories: MenuCategory[], currentId?: string) => {
  const normalizedName = normalizeText(name)
  return categories.some((category) => normalizeText(category.name) === normalizedName && category.id !== currentId)
}

const hasDuplicateItemName = (name: string, categoryId: string, items: MenuItem[], currentId?: string) => {
  const normalizedName = normalizeText(name)
  return items.some((item) => (
    item.categoryId === categoryId &&
    normalizeText(item.name) === normalizedName &&
    item.id !== currentId
  ))
}

export const buildMenuCategorySchema = (categories: MenuCategory[], currentId?: string) =>
  z
    .object({
      name: z.string().trim().min(2, 'Ingresa el nombre de la categoría.').max(50, 'Usa 50 caracteres o menos.'),
      description: z.string().trim().max(160, 'Usa 160 caracteres o menos.').optional(),
      status: z.enum(MENU_CATEGORY_STATUSES, { message: 'Selecciona un estado.' }),
    })
    .superRefine((data, context) => {
      if (hasDuplicateCategoryName(data.name, categories, currentId)) {
        context.addIssue({ code: 'custom', message: 'Ya existe una categoría con ese nombre.', path: ['name'] })
      }
    })

export const buildMenuItemSchema = ({
  items,
  categories,
  currentId,
}: {
  items: MenuItem[]
  categories: MenuCategory[]
  currentId?: string
}) =>
  z
    .object({
      imageUrl: z.string().optional(),
      name: z.string().trim().min(2, 'Ingresa el nombre del plato.').max(80, 'Usa 80 caracteres o menos.'),
      description: z.string().trim().min(12, 'Describe el plato con más detalle.').max(260, 'Usa 260 caracteres o menos.'),
      categoryId: z.string().trim().min(1, 'Selecciona una categoría activa.'),
      price: z.coerce.number({ message: 'Ingresa un precio válido.' }).positive('El precio debe ser mayor que cero.'),
      preparationTimeMinutes: z.coerce
        .number({ message: 'Ingresa un tiempo válido.' })
        .int('Usa minutos completos.')
        .min(1, 'El tiempo mínimo es 1 minuto.')
        .max(180, 'El tiempo máximo es 180 minutos.'),
      status: z.enum(MENU_ITEM_STATUSES, { message: 'Selecciona un estado.' }),
      availability: z.enum(MENU_ITEM_AVAILABILITIES, { message: 'Selecciona una disponibilidad.' }),
      featured: z.boolean(),
      allergens: z.array(z.enum(MENU_ALLERGENS)),
      dietaryTags: z.array(z.enum(MENU_DIETARY_TAGS)),
    })
    .superRefine((data, context) => {
      const selectedCategory = categories.find((category) => category.id === data.categoryId)
      if (!selectedCategory || selectedCategory.status !== 'active') {
        context.addIssue({ code: 'custom', message: 'Selecciona una categoría activa.', path: ['categoryId'] })
      }

      if (hasDuplicateItemName(data.name, data.categoryId, items, currentId)) {
        context.addIssue({ code: 'custom', message: 'Ya existe un plato con ese nombre en esta categoría.', path: ['name'] })
      }

      if (data.imageUrl && (data.imageUrl.startsWith('blob:') || !dataUrlImageRegex.test(data.imageUrl))) {
        context.addIssue({ code: 'custom', message: 'La imagen debe ser PNG, JPG o WEBP.', path: ['imageUrl'] })
      }
    })

export interface MenuCategoryFormValues {
  name: string
  description?: string
  status: (typeof MENU_CATEGORY_STATUSES)[number]
}

export interface MenuItemFormValues {
  imageUrl?: string
  name: string
  description: string
  categoryId: string
  price: number
  preparationTimeMinutes: number
  status: (typeof MENU_ITEM_STATUSES)[number]
  availability: (typeof MENU_ITEM_AVAILABILITIES)[number]
  featured: boolean
  allergens: Array<(typeof MENU_ALLERGENS)[number]>
  dietaryTags: Array<(typeof MENU_DIETARY_TAGS)[number]>
}
