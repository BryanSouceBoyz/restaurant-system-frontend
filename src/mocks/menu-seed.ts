import type { MenuCategory, MenuItem } from '../features/menu/types/menu-types'
import type { MenuAllergen, MenuDietaryTag, MenuItemAvailability, MenuItemStatus } from '../features/menu/types/menu-types'

const baseCreatedAt = '2026-06-01T12:00:00.000Z'
const baseUpdatedAt = '2026-06-18T15:30:00.000Z'

export const menuCategorySeed: MenuCategory[] = [
  { id: 'cat-entradas', name: 'Entradas', description: 'Bocados iniciales para compartir antes del plato fuerte.', status: 'active', displayOrder: 1, itemCount: 0, createdAt: baseCreatedAt, updatedAt: baseUpdatedAt },
  { id: 'cat-principales', name: 'Platos principales', description: 'Recetas dominicanas y cortes clásicos de la casa.', status: 'active', displayOrder: 2, itemCount: 0, createdAt: baseCreatedAt, updatedAt: baseUpdatedAt },
  { id: 'cat-pastas-arroces', name: 'Pastas y arroces', description: 'Pastas cremosas, risottos y arroces preparados al momento.', status: 'active', displayOrder: 3, itemCount: 0, createdAt: baseCreatedAt, updatedAt: baseUpdatedAt },
  { id: 'cat-bebidas', name: 'Bebidas', description: 'Jugos naturales, café y bebidas frías.', status: 'active', displayOrder: 4, itemCount: 0, createdAt: baseCreatedAt, updatedAt: baseUpdatedAt },
  { id: 'cat-postres', name: 'Postres', description: 'Dulces de cierre con ingredientes locales.', status: 'active', displayOrder: 5, itemCount: 0, createdAt: baseCreatedAt, updatedAt: baseUpdatedAt },
  { id: 'cat-especialidades', name: 'Especialidades', description: 'Platos de temporada y sugerencias premium del chef.', status: 'inactive', displayOrder: 6, itemCount: 0, createdAt: baseCreatedAt, updatedAt: baseUpdatedAt },
]

const createActivity = (name: string, createdAt: string) => [
  {
    id: `${name.toLowerCase().replace(/\s+/gu, '-')}-activity-1`,
    description: 'Plato incorporado al menú administrativo.',
    createdAt,
  },
]

interface MenuSeedItem {
  id: string
  name: string
  description: string
  categoryId: string
  price: number
  preparationTimeMinutes: number
  imageUrl?: string
  status?: MenuItemStatus
  availability?: MenuItemAvailability
  featured?: boolean
  allergens?: MenuAllergen[]
  dietaryTags?: MenuDietaryTag[]
  activeOrderReferences?: number
  createdAt?: string
  updatedAt?: string
}

const item = ({
  id,
  name,
  description,
  categoryId,
  price,
  imageUrl,
  preparationTimeMinutes,
  status = 'active',
  availability = 'available',
  featured = false,
  allergens = [],
  dietaryTags = [],
  activeOrderReferences = 0,
  createdAt = baseCreatedAt,
  updatedAt = baseUpdatedAt,
}: MenuSeedItem): MenuItem => ({
  id,
  name,
  description,
  categoryId,
  price,
  imageUrl,
  preparationTimeMinutes,
  status,
  availability,
  featured,
  allergens,
  dietaryTags,
  activeOrderReferences,
  createdAt,
  updatedAt,
  activity: createActivity(name, createdAt),
})

export const menuItemSeed: MenuItem[] = [
  item({ id: 'item-empanaditas-yuca', name: 'Empanaditas de yuca', description: 'Empanaditas crujientes rellenas de queso local con salsa de cilantro.', categoryId: 'cat-entradas', price: 420, preparationTimeMinutes: 14, allergens: ['dairy'], dietaryTags: ['vegetarian'] }),
  item({ id: 'item-ensalada-cesar', name: 'Ensalada César', description: 'Lechuga romana, pollo a la parrilla, crutones y aderezo César de la casa.', categoryId: 'cat-entradas', price: 680, preparationTimeMinutes: 12, allergens: ['gluten', 'dairy', 'eggs', 'fish'] }),
  item({ id: 'item-croquetas-bacalao', name: 'Croquetas de bacalao', description: 'Croquetas doradas de bacalao con alioli suave y limón criollo.', categoryId: 'cat-entradas', price: 520, preparationTimeMinutes: 16, allergens: ['gluten', 'fish', 'eggs'] }),
  item({ id: 'item-tostones-mixtos', name: 'Tostones mixtos', description: 'Tostones de plátano verde con pico de gallo y crema de ajo.', categoryId: 'cat-entradas', price: 390, preparationTimeMinutes: 10, dietaryTags: ['vegan', 'glutenFree'] }),
  item({ id: 'item-chivo-guisado', name: 'Chivo guisado', description: 'Chivo cocido lentamente con orégano, vino tinto y víveres salteados.', categoryId: 'cat-principales', price: 1450, preparationTimeMinutes: 38, featured: true, activeOrderReferences: 2 }),
  item({ id: 'item-pollo-plancha', name: 'Pollo a la plancha', description: 'Pechuga marinada con hierbas, vegetales asados y puré de yuca.', categoryId: 'cat-principales', price: 980, preparationTimeMinutes: 24, dietaryTags: ['glutenFree'] }),
  item({ id: 'item-mofongo-camarones', name: 'Mofongo de camarones', description: 'Mofongo de plátano con camarones salteados en salsa criolla.', categoryId: 'cat-principales', price: 1350, preparationTimeMinutes: 28, featured: true, allergens: ['shellfish'] }),
  item({ id: 'item-filete-res', name: 'Filete de res al grill', description: 'Filete término seleccionado con reducción de vino y papas rústicas.', categoryId: 'cat-principales', price: 2450, preparationTimeMinutes: 32, featured: true }),
  item({ id: 'item-cerdo-horneado', name: 'Cerdo horneado', description: 'Cerdo marinado en naranja agria con moro de guandules y ensalada.', categoryId: 'cat-principales', price: 1250, preparationTimeMinutes: 30, availability: 'unavailable' }),
  item({ id: 'item-pescado-coco', name: 'Pescado en salsa de coco', description: 'Filete fresco con salsa de coco, arroz blanco y vegetales.', categoryId: 'cat-principales', price: 1580, preparationTimeMinutes: 26, allergens: ['fish'] }),
  item({ id: 'item-pasta-alfredo', name: 'Pasta Alfredo', description: 'Fettuccine en crema parmesana con opción de pollo a la parrilla.', categoryId: 'cat-pastas-arroces', price: 920, preparationTimeMinutes: 20, allergens: ['gluten', 'dairy'] }),
  item({ id: 'item-risotto-hongos', name: 'Risotto de hongos', description: 'Arroz arborio cremoso con hongos frescos y queso curado.', categoryId: 'cat-pastas-arroces', price: 1180, preparationTimeMinutes: 25, allergens: ['dairy'], dietaryTags: ['vegetarian'] }),
  item({ id: 'item-arroz-mariscos', name: 'Arroz meloso de mariscos', description: 'Arroz caldoso con camarones, calamares, mejillones y azafrán.', categoryId: 'cat-pastas-arroces', price: 1680, preparationTimeMinutes: 34, allergens: ['shellfish', 'fish'] }),
  item({ id: 'item-linguini-pesto', name: 'Linguini al pesto', description: 'Pasta larga con pesto de albahaca, nueces y queso parmesano.', categoryId: 'cat-pastas-arroces', price: 890, preparationTimeMinutes: 18, status: 'inactive', allergens: ['gluten', 'dairy', 'treeNuts'], dietaryTags: ['vegetarian'] }),
  item({ id: 'item-jugo-chinola', name: 'Jugo natural de chinola', description: 'Jugo fresco de chinola servido frío sin saborizantes artificiales.', categoryId: 'cat-bebidas', price: 220, preparationTimeMinutes: 5, dietaryTags: ['vegan', 'glutenFree'] }),
  item({ id: 'item-limonada-hierbabuena', name: 'Limonada con hierbabuena', description: 'Limonada natural con hierbabuena macerada y hielo.', categoryId: 'cat-bebidas', price: 240, preparationTimeMinutes: 5, dietaryTags: ['vegan', 'glutenFree'] }),
  item({ id: 'item-cafe-dominicano', name: 'Café dominicano', description: 'Café tostado local servido espresso, americano o cortado.', categoryId: 'cat-bebidas', price: 180, preparationTimeMinutes: 6, dietaryTags: ['vegan', 'glutenFree'] }),
  item({ id: 'item-batida-lechosa', name: 'Batida de lechosa', description: 'Batida cremosa de lechosa con leche fría y vainilla.', categoryId: 'cat-bebidas', price: 320, preparationTimeMinutes: 7, allergens: ['dairy'], availability: 'unavailable' }),
  item({ id: 'item-flan-coco', name: 'Flan de coco', description: 'Flan cremoso con caramelo oscuro y coco tostado.', categoryId: 'cat-postres', price: 430, preparationTimeMinutes: 8, featured: true, allergens: ['dairy', 'eggs'] }),
  item({ id: 'item-tres-leches', name: 'Bizcocho tres leches', description: 'Bizcocho húmedo con mezcla de tres leches y crema montada.', categoryId: 'cat-postres', price: 480, preparationTimeMinutes: 9, allergens: ['gluten', 'dairy', 'eggs'] }),
  item({ id: 'item-brownie-cacao', name: 'Brownie de cacao', description: 'Brownie tibio de cacao dominicano con helado de vainilla.', categoryId: 'cat-postres', price: 520, preparationTimeMinutes: 10, allergens: ['gluten', 'dairy', 'eggs', 'treeNuts'] }),
  item({ id: 'item-sorbete-mango', name: 'Sorbete de mango', description: 'Sorbete artesanal de mango banilejo con ralladura de limón.', categoryId: 'cat-postres', price: 390, preparationTimeMinutes: 6, dietaryTags: ['vegan', 'glutenFree'] }),
  item({ id: 'item-langosta-casa', name: 'Langosta de la casa', description: 'Langosta salteada con mantequilla de ajo, arroz con coco y vegetales.', categoryId: 'cat-especialidades', price: 2850, preparationTimeMinutes: 42, status: 'inactive', availability: 'unavailable', featured: true, allergens: ['shellfish', 'dairy'] }),
  item({ id: 'item-degustacion-chef', name: 'Degustación del chef', description: 'Menú de cuatro tiempos con productos locales y maridaje sugerido.', categoryId: 'cat-especialidades', price: 3200, preparationTimeMinutes: 55, status: 'inactive', availability: 'unavailable', allergens: ['gluten', 'dairy', 'eggs', 'fish', 'shellfish'] }),
]

export const menuRepositorySeed = {
  categories: menuCategorySeed,
  items: menuItemSeed,
  nextCategoryCounter: menuCategorySeed.length + 1,
  nextItemCounter: menuItemSeed.length + 1,
}
