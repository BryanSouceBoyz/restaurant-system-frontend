import { DollarSign, ShoppingCart, Sofa, Clock } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import { StatCard, StatusBadge, TableStatusCard, KitchenOrderCard } from '../../components/dashboard/DashboardComponents'

// Datos simulados realistas
const salesData = [
  { hour: '08:00', ventas: 0 },
  { hour: '09:00', ventas: 2500 },
  { hour: '10:00', ventas: 5200 },
  { hour: '11:00', ventas: 8900 },
  { hour: '12:00', ventas: 15400 },
  { hour: '13:00', ventas: 22300 },
  { hour: '14:00', ventas: 28600 },
  { hour: '15:00', ventas: 32100 },
  { hour: '16:00', ventas: 35800 },
  { hour: '17:00', ventas: 38500 },
  { hour: '18:00', ventas: 42650 },
]

const paymentMethods = [
  { name: 'Efectivo', value: 16600, fill: '#15803D' },
  { name: 'Tarjeta débito', value: 14200, fill: '#D4AF37' },
  { name: 'Tarjeta crédito', value: 9850, fill: '#2563EB' },
  { name: 'Transferencia', value: 2000, fill: '#6B7280' },
]

const totalPaymentValue = paymentMethods.reduce((total, method) => total + method.value, 0)

const tables = [
  { number: 1, status: 'libre' as const },
  { number: 2, status: 'ocupada' as const, customerName: 'García', orderTime: 'Hace 45 min' },
  { number: 3, status: 'libre' as const },
  { number: 4, status: 'ocupada' as const, customerName: 'López', orderTime: 'Hace 20 min' },
  { number: 5, status: 'limpieza' as const },
  { number: 6, status: 'reservada' as const, customerName: 'Rodríguez' },
  { number: 7, status: 'libre' as const },
  { number: 8, status: 'ocupada' as const, customerName: 'Sánchez', orderTime: 'Hace 15 min' },
  { number: 9, status: 'libre' as const },
  { number: 10, status: 'ocupada' as const, customerName: 'Martínez', orderTime: 'Hace 1 hora' },
  { number: 11, status: 'libre' as const },
  { number: 12, status: 'ocupada' as const, customerName: 'González', orderTime: 'Hace 30 min' },
]

const kitchenOrders = [
  {
    orderId: '2024-001',
    status: 'nuevo' as const,
    items: ['2x Filete al Horno', '1x Ensalada César'],
    receivedTime: '18:35',
    estimatedTime: '18:50',
  },
  {
    orderId: '2024-002',
    status: 'preparacion' as const,
    items: ['3x Pasta Primavera', '1x Tabla de Quesos'],
    receivedTime: '18:25',
    estimatedTime: '18:40',
  },
  {
    orderId: '2024-003',
    status: 'listo' as const,
    items: ['2x Arroz con Pollo'],
    receivedTime: '18:10',
    estimatedTime: '',
  },
  {
    orderId: '2024-004',
    status: 'retrasado' as const,
    items: ['1x Costillas BBQ', '2x Papas al Horno'],
    receivedTime: '18:00',
    estimatedTime: '18:35',
  },
]

const topDishes = [
  { nombre: 'Filete al Horno', cantidad: 8, ingresos: 'RD$ 8,000' },
  { nombre: 'Pasta Primavera', cantidad: 6, ingresos: 'RD$ 4,200' },
  { nombre: 'Arroz con Pollo', cantidad: 5, ingresos: 'RD$ 3,750' },
  { nombre: 'Costillas BBQ', cantidad: 4, ingresos: 'RD$ 3,600' },
  { nombre: 'Ensalada César', cantidad: 3, ingresos: 'RD$ 1,500' },
]

export function DashboardPage() {
  const occupiedTables = tables.filter((t) => t.status === 'ocupada').length
  const totalTables = tables.length

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-[var(--color-burgundy-dark)]">Panel de control</h1>
        <p className="mt-1 text-sm text-[var(--color-gray-medium)]">Vistazo rápido de las operaciones del restaurante</p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={<DollarSign size={24} />}
          label="Ventas del día"
          value="RD$ 42,650"
          change="+12.5% vs ayer"
          changeType="positive"
        />
        <StatCard
          icon={<ShoppingCart size={24} />}
          label="Pedidos hoy"
          value="34"
          change="+8 en progreso"
          changeType="positive"
        />
        <StatCard
          icon={<Sofa size={24} />}
          label="Mesas ocupadas"
          value={`${occupiedTables} / ${totalTables}`}
          change={`${((occupiedTables / totalTables) * 100).toFixed(0)}% ocupación`}
          changeType="neutral"
        />
        <StatCard
          icon={<Clock size={24} />}
          label="Tiempo promedio cocina"
          value="18 min"
          change="Normal"
          changeType="positive"
        />
      </div>

      {/* Charts */}
      <div className="grid gap-6 xl:grid-cols-3">
        {/* Sales Chart */}
        <div className="dashboard-card p-4 sm:p-6 xl:col-span-2">
          <h2 className="text-lg font-semibold text-[var(--color-charcoal)] mb-4">Ventas por hora</h2>
          <div className="chart-frame">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={salesData} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-gray-light)" />
                <XAxis dataKey="hour" stroke="var(--color-gray-medium)" />
                <YAxis stroke="var(--color-gray-medium)" width={54} />
                <Tooltip
                  contentStyle={{ backgroundColor: 'var(--color-white)', border: '1px solid var(--color-gray-light)' }}
                  formatter={(value) => `RD$ ${value}`}
                />
                <Line type="monotone" dataKey="ventas" stroke="var(--color-burgundy)" strokeWidth={2} dot={{ fill: 'var(--color-burgundy)' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Payment Methods */}
        <div className="dashboard-card p-4 sm:p-6">
          <h2 className="text-lg font-semibold text-[var(--color-charcoal)] mb-4">Métodos de pago</h2>
          <div className="grid items-center gap-4 sm:grid-cols-[minmax(12rem,1fr)_minmax(10rem,0.85fr)] xl:grid-cols-1 2xl:grid-cols-[minmax(12rem,1fr)_minmax(10rem,0.85fr)]">
            <div className="payment-chart-frame">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart margin={{ top: 8, right: 8, bottom: 8, left: 8 }}>
                  <Pie data={paymentMethods} cx="50%" cy="50%" innerRadius="48%" outerRadius="76%" paddingAngle={2} fill="#8884d8" dataKey="value">
                    {paymentMethods.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: 'var(--color-white)', border: '1px solid var(--color-gray-light)' }}
                    formatter={(value) => `RD$ ${value}`}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="space-y-3">
              {paymentMethods.map((method) => {
                const percent = Math.round((method.value / totalPaymentValue) * 100)

                return (
                  <li key={method.name} className="flex items-center justify-between gap-3 text-sm">
                    <span className="flex min-w-0 items-center gap-2 text-[var(--color-charcoal)]">
                      <span className="h-3 w-3 flex-shrink-0 rounded-full" style={{ backgroundColor: method.fill }} />
                      <span className="truncate">{method.name}</span>
                    </span>
                    <span className="flex-shrink-0 font-semibold text-[var(--color-burgundy)]">{percent}%</span>
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
      </div>

      {/* Tables and Kitchen */}
      <div className="grid gap-6 xl:grid-cols-3">
        {/* Tables Status */}
        <div className="xl:col-span-2">
          <h2 className="text-lg font-semibold text-[var(--color-charcoal)] mb-4">Estado de mesas</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {tables.map((table) => (
              <TableStatusCard key={table.number} tableNumber={table.number} status={table.status} customerName={table.customerName} orderTime={table.orderTime} />
            ))}
          </div>
        </div>

        {/* Kitchen Queue */}
        <div>
          <h2 className="text-lg font-semibold text-[var(--color-charcoal)] mb-4">Cola de cocina</h2>
          <div className="space-y-3">
            {kitchenOrders.map((order) => (
              <KitchenOrderCard key={order.orderId} orderId={order.orderId} status={order.status} items={order.items} receivedTime={order.receivedTime} estimatedTime={order.estimatedTime} />
            ))}
          </div>
        </div>
      </div>

      {/* Top Dishes */}
      <div className="dashboard-card p-4 sm:p-6">
        <h2 className="text-lg font-semibold text-[var(--color-charcoal)] mb-4">Platos más vendidos hoy</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--color-gray-light)]">
                <th className="text-left py-2 px-3 font-semibold text-[var(--color-charcoal)]">Plato</th>
                <th className="text-center py-2 px-3 font-semibold text-[var(--color-charcoal)]">Cantidad</th>
                <th className="text-right py-2 px-3 font-semibold text-[var(--color-charcoal)]">Ingresos</th>
              </tr>
            </thead>
            <tbody>
              {topDishes.map((dish) => (
                <tr key={dish.nombre} className="border-b border-[var(--color-gray-light)] hover:bg-[var(--color-cream)]">
                  <td className="py-3 px-3 text-[var(--color-charcoal)]">{dish.nombre}</td>
                  <td className="py-3 px-3 text-center text-[var(--color-charcoal)]">
                    <StatusBadge status="success" label={`${dish.cantidad}x`} />
                  </td>
                  <td className="py-3 px-3 text-right font-semibold text-[var(--color-burgundy)]">{dish.ingresos}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
