import type {
  MenuAllergen,
  MenuCategory,
  MenuCategoryStatus,
  MenuDietaryTag,
  MenuItem,
  MenuItemAvailability,
  MenuItemStatus,
  MenuStats,
} from '../types/menu-types'

export const categoryStatusLabels: Record<MenuCategoryStatus, string> = {
  active: 'Activa',
  inactive: 'Inactiva',
}

export const itemStatusLabels: Record<MenuItemStatus, string> = {
  active: 'Activo',
  inactive: 'Inactivo',
}

export const availabilityLabels: Record<MenuItemAvailability, string> = {
  available: 'Disponible',
  unavailable: 'No disponible',
}

export const allergenLabels: Record<MenuAllergen, string> = {
  gluten: 'Gluten',
  dairy: 'Lácteos',
  eggs: 'Huevos',
  peanuts: 'Maní',
  treeNuts: 'Frutos secos',
  soy: 'Soya',
  fish: 'Pescado',
  shellfish: 'Mariscos',
}

export const dietaryTagLabels: Record<MenuDietaryTag, string> = {
  vegetarian: 'Vegetariano',
  vegan: 'Vegano',
  spicy: 'Picante',
  glutenFree: 'Sin gluten',
}

export const categoryStatusOptions = Object.entries(categoryStatusLabels).map(([value, label]) => ({
  value: value as MenuCategoryStatus,
  label,
}))

export const itemStatusOptions = Object.entries(itemStatusLabels).map(([value, label]) => ({
  value: value as MenuItemStatus,
  label,
}))

export const availabilityOptions = Object.entries(availabilityLabels).map(([value, label]) => ({
  value: value as MenuItemAvailability,
  label,
}))

export const allergenOptions = Object.entries(allergenLabels).map(([value, label]) => ({
  value: value as MenuAllergen,
  label,
}))

export const dietaryTagOptions = Object.entries(dietaryTagLabels).map(([value, label]) => ({
  value: value as MenuDietaryTag,
  label,
}))

export const normalizeText = (value: string) =>
  value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/gu, ' ')

export const formatMenuPrice = (price: number) =>
  `RD$ ${new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(price)}`

export const formatMenuDateTime = (date: string) =>
  new Intl.DateTimeFormat('es-DO', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date))

export const getCategoryName = (categories: MenuCategory[], categoryId: string) =>
  categories.find((category) => category.id === categoryId)?.name ?? 'Categoría no disponible'

export const getStatusBadgeClass = (status: MenuItemStatus | MenuCategoryStatus) => (
  status === 'active'
    ? 'bg-[rgba(21,128,61,0.12)] text-[var(--color-green)] ring-[rgba(21,128,61,0.22)]'
    : 'bg-[rgba(217,119,6,0.12)] text-[var(--color-orange)] ring-[rgba(217,119,6,0.24)]'
)

export const getAvailabilityBadgeClass = (availability: MenuItemAvailability) => (
  availability === 'available'
    ? 'bg-[rgba(21,128,61,0.12)] text-[var(--color-green)] ring-[rgba(21,128,61,0.22)]'
    : 'bg-[rgba(220,38,38,0.12)] text-[var(--color-red)] ring-[rgba(220,38,38,0.22)]'
)

export const calculateMenuStats = (items: MenuItem[], categories: MenuCategory[]): MenuStats => ({
  totalItems: items.length,
  availableItems: items.filter((item) => item.availability === 'available').length,
  unavailableItems: items.filter((item) => item.availability === 'unavailable').length,
  activeCategories: categories.filter((category) => category.status === 'active').length,
  featuredItems: items.filter((item) => item.featured).length,
})

export type MenuMutationAction =
  | 'create'
  | 'edit'
  | 'delete'
  | 'activate'
  | 'deactivate'
  | 'availability'
  | 'featured'
  | 'categories'

export const canManageMenu = (role: string | undefined) => role === 'admin'

export const canReadMenu = (role: string | undefined) => role === 'admin' || role === 'manager'

export const getMenuActionDeniedMessage = () => 'Tu rol solo permite consultar el menú.'
