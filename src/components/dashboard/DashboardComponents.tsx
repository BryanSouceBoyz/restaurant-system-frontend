import React from 'react'

interface StatCardProps {
  icon: React.ReactNode
  label: string
  value: string
  change?: string
  changeType?: 'positive' | 'negative' | 'neutral'
}

export function StatCard({ icon, label, value, change, changeType = 'neutral' }: StatCardProps) {
  const changeColor = {
    positive: 'text-[var(--color-green)]',
    negative: 'text-[var(--color-red)]',
    neutral: 'text-[var(--color-gray-medium)]',
  }[changeType]

  return (
    <div className="rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] p-6">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm text-[var(--color-gray-medium)]">{label}</p>
          <p className="text-2xl font-bold text-[var(--color-charcoal)] mt-2">{value}</p>
          {change && <p className={`text-xs mt-2 ${changeColor}`}>{change}</p>}
        </div>
        <div className="rounded-lg bg-[var(--color-cream)] p-3 text-[var(--color-burgundy)]">
          {icon}
        </div>
      </div>
    </div>
  )
}

interface StatusBadgeProps {
  status: 'success' | 'warning' | 'error' | 'info'
  label: string
}

export function StatusBadge({ status, label }: StatusBadgeProps) {
  const styles = {
    success: 'bg-[var(--color-green)]/10 text-[var(--color-green)]',
    warning: 'bg-[var(--color-naranja)]/10 text-[var(--color-naranja)]',
    error: 'bg-[var(--color-red)]/10 text-[var(--color-red)]',
    info: 'bg-[var(--color-azul)]/10 text-[var(--color-azul)]',
  }

  return (
    <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${styles[status]}`}>
      {label}
    </span>
  )
}

interface TableStatusCardProps {
  tableNumber: number
  status: 'libre' | 'ocupada' | 'reservada' | 'limpieza'
  customerName?: string
  orderTime?: string
}

export function TableStatusCard({ tableNumber, status, customerName, orderTime }: TableStatusCardProps) {
  const statusConfig = {
    libre: { color: 'bg-[var(--color-green)]', label: 'Libre' },
    ocupada: { color: 'bg-[var(--color-naranja)]', label: 'Ocupada' },
    reservada: { color: 'bg-[var(--color-azul)]', label: 'Reservada' },
    limpieza: { color: 'bg-[var(--color-gray-medium)]', label: 'Limpieza' },
  }

  const config = statusConfig[status]

  return (
    <div className="rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-lg font-semibold text-[var(--color-charcoal)]">Mesa {tableNumber}</h3>
        <div className={`h-3 w-3 rounded-full ${config.color}`} />
      </div>
      <p className="text-sm text-[var(--color-gray-medium)] mb-2">{config.label}</p>
      {customerName && <p className="text-sm font-medium text-[var(--color-charcoal)]">{customerName}</p>}
      {orderTime && <p className="text-xs text-[var(--color-gray-medium)] mt-1">{orderTime}</p>}
    </div>
  )
}

interface KitchenOrderProps {
  orderId: string
  status: 'nuevo' | 'preparacion' | 'listo' | 'retrasado'
  items: string[]
  receivedTime: string
  estimatedTime?: string
}

export function KitchenOrderCard({ orderId, status, items, receivedTime, estimatedTime }: KitchenOrderProps) {
  const statusConfig = {
    nuevo: { color: 'border-[var(--color-azul)] bg-[var(--color-azul)]/5', badge: 'Nuevo', badgeColor: 'bg-[var(--color-azul)]' },
    preparacion: { color: 'border-[var(--color-naranja)] bg-[var(--color-naranja)]/5', badge: 'En prep.', badgeColor: 'bg-[var(--color-naranja)]' },
    listo: { color: 'border-[var(--color-green)] bg-[var(--color-green)]/5', badge: 'Listo', badgeColor: 'bg-[var(--color-green)]' },
    retrasado: { color: 'border-[var(--color-red)] bg-[var(--color-red)]/5', badge: 'Retrasado', badgeColor: 'bg-[var(--color-red)]' },
  }

  const config = statusConfig[status]

  return (
    <div className={`rounded-lg border-l-4 ${config.color} p-4`}>
      <div className="flex items-center justify-between mb-2">
        <span className="font-mono text-sm font-semibold text-[var(--color-charcoal)]">Orden #{orderId}</span>
        <span className={`${config.badgeColor} text-white text-xs font-bold px-2 py-1 rounded`}>{config.badge}</span>
      </div>
      <ul className="text-sm text-[var(--color-charcoal)] mb-2 space-y-1">
        {items.map((item, i) => (
          <li key={i}>• {item}</li>
        ))}
      </ul>
      <p className="text-xs text-[var(--color-gray-medium)]">Recibido: {receivedTime}</p>
      {estimatedTime && <p className="text-xs text-[var(--color-gray-medium)]">Est. listo: {estimatedTime}</p>}
    </div>
  )
}
