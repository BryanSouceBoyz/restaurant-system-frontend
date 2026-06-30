import { LayoutDashboard, Menu, Package2, ReceiptText, Sofa, UtensilsCrossed, Users, Warehouse, LogOut, Home, ChevronRight, Search, Bell, Settings, UserCircle } from 'lucide-react'
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom'
import { useState } from 'react'
import { useAuthStore } from '../store/auth-store'

const navItems = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard, roles: ['admin', 'manager'] },
  { label: 'Usuarios', to: '/usuarios', icon: Users, roles: ['admin'] },
  { label: 'Menú', to: '/menu', icon: Package2, roles: ['admin', 'manager'] },
  { label: 'Mesas', to: '/mesas', icon: Sofa, roles: ['admin', 'receptionist', 'waiter'] },
  { label: 'Pedidos', to: '/pedidos', icon: ReceiptText, roles: ['admin', 'waiter'] },
  { label: 'Cocina', to: '/cocina', icon: UtensilsCrossed, roles: ['admin', 'cook'] },
  { label: 'Facturación', to: '/facturacion', icon: Warehouse, roles: ['admin', 'cashier'] },
]

const getBreadcrumbLabel = (path: string): string => {
  const navItem = navItems.find((item) => item.to === path)
  return navItem?.label || 'Dashboard'
}

export function AppLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const session = useAuthStore((state) => state.session)
  const logout = useAuthStore((state) => state.logout)
  const [showProfileMenu, setShowProfileMenu] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/login')
    setShowProfileMenu(false)
  }

  return (
    <div className="flex min-h-screen bg-[var(--color-cream)]">
      {/* Sidebar */}
      <aside className="app-sidebar hidden w-72 flex-shrink-0 flex-col justify-between border-r border-[rgba(122,15,46,0.1)] p-6 text-[var(--color-white)] lg:flex">
        <div>
          {/* Logo */}
          <div className="mb-8 flex items-center gap-3">
            <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-lg bg-[rgba(255,255,255,0.15)]">
              <img
                src="/brand/restaurant-system-logo.png"
                alt="Restaurant System Logo"
                className="h-8 w-8 object-contain"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = 'none'
                  ;(e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden')
                }}
              />
              <UtensilsCrossed size={24} className="hidden" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-[rgba(255,255,255,0.65)]">Restaurant System</p>
              <h2 className="text-sm font-semibold leading-tight">Gestión integral</h2>
            </div>
          </div>

          {/* Navigation */}
          <nav aria-label="Navegación principal" className="space-y-1">
            {navItems
              .filter((item) => session && item.roles.includes(session.user.role))
              .map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                      isActive
                        ? 'bg-[rgba(255,255,255,0.2)] text-[var(--color-white)] shadow-sm'
                        : 'text-[rgba(255,255,255,0.8)] hover:bg-[rgba(255,255,255,0.1)]'
                    }`
                  }
                >
                  <item.icon size={18} />
                  {item.label}
                </NavLink>
              ))}
          </nav>
        </div>

        {/* Logout Button */}
        <button
          type="button"
          onClick={handleLogout}
          className="flex items-center gap-3 rounded-lg border border-[rgba(255,255,255,0.16)] px-3 py-2.5 text-sm font-medium text-[rgba(255,255,255,0.8)] transition hover:bg-[rgba(255,255,255,0.1)]"
        >
          <LogOut size={18} />
          Cerrar sesión
        </button>
      </aside>

      {/* Main Content */}
      <div className="app-content flex flex-1 flex-col">
        {/* Header */}
        <header className="sticky top-0 z-30 border-b border-[var(--color-gray-light)] bg-[var(--color-white)] shadow-sm">
          <div className="flex min-h-16 items-center justify-between gap-3 px-4 py-3 sm:px-6">
            {/* Left side */}
            <div className="flex min-w-0 flex-1 items-center gap-4">
              <button type="button" aria-label="Abrir menú" className="rounded-lg p-2 text-[var(--color-burgundy)] hover:bg-[var(--color-gray-light)] lg:hidden">
                <Menu size={20} />
              </button>

              {/* Breadcrumb */}
              <div className="hidden min-w-0 items-center gap-2 text-sm md:flex">
                <Home size={16} className="text-[var(--color-gray-medium)]" />
                <ChevronRight size={16} className="text-[var(--color-gray-light)]" />
                <span className="truncate font-medium text-[var(--color-charcoal)]">{getBreadcrumbLabel(location.pathname)}</span>
              </div>
            </div>

            {/* Right side - Search, notifications, profile */}
            <div className="flex flex-shrink-0 items-center gap-2 sm:gap-3">
              {/* Search */}
              <div className="hidden w-44 items-center gap-2 rounded-lg bg-[var(--color-gray-light)] px-3 py-2 sm:flex xl:w-56">
                <Search size={16} className="text-[var(--color-gray-medium)]" />
                <input
                  type="text"
                  placeholder="Buscar..."
                  className="min-w-0 flex-1 border-0 bg-transparent text-sm outline-none placeholder:text-[var(--color-gray-medium)]"
                />
              </div>

              {/* Search mobile */}
              <button
                type="button"
                className="rounded-lg p-2 text-[var(--color-gray-medium)] hover:bg-[var(--color-gray-light)] sm:hidden"
                onClick={() => setSearchOpen(!searchOpen)}
              >
                <Search size={20} />
              </button>

              {/* Notifications */}
              <button
                type="button"
                className="relative rounded-lg p-2 text-[var(--color-gray-medium)] hover:bg-[var(--color-gray-light)]"
              >
                <Bell size={20} />
                <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-[var(--color-red)]" />
              </button>

              {/* Profile Menu */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowProfileMenu(!showProfileMenu)}
                  className="flex max-w-[12rem] items-center gap-2 rounded-lg p-2 hover:bg-[var(--color-gray-light)]"
                >
                  <UserCircle size={20} className="text-[var(--color-burgundy)]" />
                  <div className="hidden min-w-0 text-right md:block">
                    <p className="truncate text-sm font-medium text-[var(--color-charcoal)]">{session?.user.fullName}</p>
                    <p className="truncate text-xs text-[var(--color-gray-medium)]">{session?.user.role}</p>
                  </div>
                </button>

                {/* Profile Dropdown */}
                {showProfileMenu && (
                  <div className="absolute right-0 mt-2 w-48 rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] shadow-lg z-50">
                    <div className="border-b border-[var(--color-gray-light)] px-4 py-3">
                      <p className="text-sm font-medium text-[var(--color-charcoal)]">{session?.user.fullName}</p>
                      <p className="text-xs text-[var(--color-gray-medium)]">{session?.user.email}</p>
                    </div>
                    <button
                      type="button"
                      className="flex w-full items-center gap-2 px-4 py-2 text-sm text-[var(--color-charcoal)] hover:bg-[var(--color-gray-light)]"
                    >
                      <Settings size={16} />
                      Configuración
                    </button>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 border-t border-[var(--color-gray-light)] px-4 py-2 text-sm text-[var(--color-red)] hover:bg-[var(--color-gray-light)]"
                    >
                      <LogOut size={16} />
                      Cerrar sesión
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Search mobile expanded */}
          {searchOpen && (
            <div className="border-t border-[var(--color-gray-light)] px-4 py-3 sm:hidden">
              <div className="flex items-center gap-2 rounded-lg bg-[var(--color-gray-light)] px-3 py-2">
                <Search size={16} className="text-[var(--color-gray-medium)]" />
                <input
                  type="text"
                  placeholder="Buscar..."
                  className="border-0 bg-transparent text-sm outline-none placeholder:text-[var(--color-gray-medium)] flex-1"
                  autoFocus
                />
              </div>
            </div>
          )}
        </header>

        {/* Page Content */}
        <main className="min-w-0 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>

    </div>
  )
}
