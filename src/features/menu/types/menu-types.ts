export const MENU_CATEGORY_STATUSES = ['active', 'inactive'] as const
export const MENU_ITEM_STATUSES = ['active', 'inactive'] as const
export const MENU_ITEM_AVAILABILITIES = ['available', 'unavailable'] as const
export const MENU_ALLERGENS = ['gluten', 'dairy', 'eggs', 'peanuts', 'treeNuts', 'soy', 'fish', 'shellfish'] as const
export const MENU_DIETARY_TAGS = ['vegetarian', 'vegan', 'spicy', 'glutenFree'] as const

export type MenuCategoryStatus = (typeof MENU_CATEGORY_STATUSES)[number]
export type MenuItemStatus = (typeof MENU_ITEM_STATUSES)[number]
export type MenuItemAvailability = (typeof MENU_ITEM_AVAILABILITIES)[number]
export type MenuAllergen = (typeof MENU_ALLERGENS)[number]
export type MenuDietaryTag = (typeof MENU_DIETARY_TAGS)[number]
export type MenuSortBy = 'name' | 'category' | 'price' | 'preparationTimeMinutes' | 'status' | 'availability' | 'createdAt'
export type MenuSortDirection = 'asc' | 'desc'

export interface MenuCategory {
  id: string
  name: string
  description?: string
  status: MenuCategoryStatus
  displayOrder: number
  itemCount: number
  createdAt: string
  updatedAt: string
}

export interface MenuItemActivity {
  id: string
  description: string
  createdAt: string
}

export interface MenuItem {
  id: string
  name: string
  description: string
  categoryId: string
  price: number
  imageUrl?: string
  preparationTimeMinutes: number
  status: MenuItemStatus
  availability: MenuItemAvailability
  featured: boolean
  allergens: MenuAllergen[]
  dietaryTags: MenuDietaryTag[]
  activeOrderReferences: number
  createdAt: string
  updatedAt: string
  activity: MenuItemActivity[]
}

export interface MenuListParams {
  page: number
  pageSize: number
  search?: string
  categoryId?: string
  status?: MenuItemStatus
  availability?: MenuItemAvailability
  featured?: boolean
  sortBy: MenuSortBy
  sortDirection: MenuSortDirection
}

export interface PaginatedMenuItemsResponse {
  items: MenuItem[]
  page: number
  pageSize: number
  totalItems: number
  totalPages: number
}

export interface CreateMenuItemPayload {
  name: string
  description: string
  categoryId: string
  price: number
  imageUrl?: string
  preparationTimeMinutes: number
  status: MenuItemStatus
  availability: MenuItemAvailability
  featured: boolean
  allergens: MenuAllergen[]
  dietaryTags: MenuDietaryTag[]
}

export type UpdateMenuItemPayload = CreateMenuItemPayload

export interface UpdateMenuItemStatusPayload {
  status: MenuItemStatus
}

export interface UpdateMenuItemAvailabilityPayload {
  availability: MenuItemAvailability
}

export interface UpdateMenuItemFeaturedPayload {
  featured: boolean
}

export interface CreateMenuCategoryPayload {
  name: string
  description?: string
  status: MenuCategoryStatus
}

export type UpdateMenuCategoryPayload = CreateMenuCategoryPayload

export interface UpdateMenuCategoryStatusPayload {
  status: MenuCategoryStatus
}

export interface ReorderMenuCategoriesPayload {
  orderedIds: string[]
}

export interface MenuStats {
  totalItems: number
  availableItems: number
  unavailableItems: number
  activeCategories: number
  featuredItems: number
}
