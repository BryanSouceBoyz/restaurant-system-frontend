import type { RestaurantOrder } from '../features/orders/types/order-types'

const line = (
  id: string,
  menuItemId: string,
  itemName: string,
  unitPrice: number,
  quantity: number,
  notes?: string,
) => ({
  id,
  menuItemId,
  itemName,
  unitPrice,
  quantity,
  notes,
  lineTotal: unitPrice * quantity,
})

const createOrder = (order: Omit<RestaurantOrder, 'subtotal' | 'total'>): RestaurantOrder => {
  const subtotal = order.items.reduce((sum, item) => sum + item.lineTotal, 0)
  return { ...order, subtotal, total: subtotal }
}

export const orderSeed: RestaurantOrder[] = [
  createOrder({
    id: 'order-1001',
    code: 'ORD-1001',
    tableId: 'table-m-02',
    waiterId: 'waiter-1',
    guestName: 'Mesa 3 personas',
    status: 'sent',
    notes: 'Entrada primero, luego plato fuerte.',
    items: [
      line('order-1001-line-1', 'item-chivo-guisado', 'Chivo guisado', 1450, 1),
      line('order-1001-line-2', 'item-limonada-hierbabuena', 'Limonada con hierbabuena', 240, 2, 'Poco hielo.'),
    ],
    createdAt: '2026-08-07T16:05:00.000Z',
    updatedAt: '2026-08-07T16:18:00.000Z',
    sentAt: '2026-08-07T16:18:00.000Z',
    activity: [
      { id: 'order-1001-activity-2', action: 'statusChanged', description: 'Pedido enviado a cocina.', actorUserId: 'waiter-1', createdAt: '2026-08-07T16:18:00.000Z' },
      { id: 'order-1001-activity-1', action: 'created', description: 'Pedido creado en borrador.', actorUserId: 'waiter-1', createdAt: '2026-08-07T16:05:00.000Z' },
    ],
  }),
  createOrder({
    id: 'order-1002',
    code: 'ORD-1002',
    tableId: 'table-m-02',
    waiterId: 'waiter-1',
    status: 'ready',
    items: [
      line('order-1002-line-1', 'item-chivo-guisado', 'Chivo guisado', 1450, 1, 'Sin víveres.'),
      line('order-1002-line-2', 'item-flan-coco', 'Flan de coco', 430, 1),
    ],
    createdAt: '2026-08-07T15:30:00.000Z',
    updatedAt: '2026-08-07T16:25:00.000Z',
    sentAt: '2026-08-07T15:36:00.000Z',
    activity: [
      { id: 'order-1002-activity-4', action: 'statusChanged', description: 'Pedido listo para servir.', actorUserId: 'admin-1', createdAt: '2026-08-07T16:25:00.000Z' },
      { id: 'order-1002-activity-3', action: 'statusChanged', description: 'Pedido en preparación.', actorUserId: 'admin-1', createdAt: '2026-08-07T15:45:00.000Z' },
      { id: 'order-1002-activity-2', action: 'statusChanged', description: 'Pedido enviado a cocina.', actorUserId: 'waiter-1', createdAt: '2026-08-07T15:36:00.000Z' },
      { id: 'order-1002-activity-1', action: 'created', description: 'Pedido creado en borrador.', actorUserId: 'waiter-1', createdAt: '2026-08-07T15:30:00.000Z' },
    ],
  }),
  createOrder({
    id: 'order-0998',
    code: 'ORD-0998',
    tableId: 'table-f-01',
    waiterId: 'waiter-9',
    guestName: 'Familia Gómez',
    status: 'served',
    items: [
      line('order-0998-line-1', 'item-pollo-plancha', 'Pollo a la plancha', 980, 2),
      line('order-0998-line-2', 'item-jugo-chinola', 'Jugo natural de chinola', 220, 3),
    ],
    createdAt: '2026-08-07T14:10:00.000Z',
    updatedAt: '2026-08-07T15:20:00.000Z',
    sentAt: '2026-08-07T14:17:00.000Z',
    servedAt: '2026-08-07T15:20:00.000Z',
    activity: [
      { id: 'order-0998-activity-5', action: 'statusChanged', description: 'Pedido marcado como servido.', actorUserId: 'waiter-9', createdAt: '2026-08-07T15:20:00.000Z' },
      { id: 'order-0998-activity-1', action: 'created', description: 'Pedido creado en borrador.', actorUserId: 'waiter-9', createdAt: '2026-08-07T14:10:00.000Z' },
    ],
  }),
  createOrder({
    id: 'order-0997',
    code: 'ORD-0997',
    tableId: 'table-m-07',
    waiterId: 'waiter-5',
    status: 'cancelled',
    notes: 'Cliente cambió la orden antes de enviarla.',
    items: [line('order-0997-line-1', 'item-pasta-alfredo', 'Pasta Alfredo', 920, 1)],
    createdAt: '2026-08-07T13:40:00.000Z',
    updatedAt: '2026-08-07T13:47:00.000Z',
    cancelledAt: '2026-08-07T13:47:00.000Z',
    activity: [
      { id: 'order-0997-activity-2', action: 'statusChanged', description: 'Pedido cancelado.', actorUserId: 'waiter-5', createdAt: '2026-08-07T13:47:00.000Z' },
      { id: 'order-0997-activity-1', action: 'created', description: 'Pedido creado en borrador.', actorUserId: 'waiter-5', createdAt: '2026-08-07T13:40:00.000Z' },
    ],
  }),
]

export const ordersRepositorySeed = {
  orders: orderSeed,
  nextOrderCounter: 1003,
  nextLineCounter: 20,
  nextActivityCounter: 30,
}
