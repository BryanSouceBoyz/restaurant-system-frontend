import {
  ChevronRight,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Package2,
  ReceiptText,
  Search,
  Settings,
  Sofa,
  UserCircle,
  Users,
  UtensilsCrossed,
  Warehouse,
} from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { appRouteCatalog } from '../routes/route-catalog'
import { useAuthStore } from '../store/auth-store'
import { GlobalSearch } from './GlobalSearch'
import { NotificationsCenter } from './NotificationsCenter'

const iconByPath = {
  '/dashboard': LayoutDashboard,
  '/usuarios': Users,
  '/menu': Package2,
  '/mesas': Sofa,
  '/pedidos': ReceiptText,
  '/cocina': UtensilsCrossed,
  '/facturacion': Warehouse,
  '/reportes': LayoutDashboard,
} as const

const getBreadcrumbLabel = (path: string): string => {
  const navItem = appRouteCatalog.find((item) => item.to === path)
  return navItem?.label || 'Dashboard'
}

export function AppLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const session = useAuthStore((state) => state.session)
  const logout = useAuthStore((state) => state.logout)
  const [showProfileMenu, setShowProfileMenu] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const visibleRoutes = appRouteCatalog.filter((item) => session && item.roles.includes(session.user.role))

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
    setShowProfileMenu(false)
    setMobileNavOpen(false)
  }

  return (
    <div className="flex min-h-screen bg-[var(--color-cream)]">
      <aside className="app-sidebar hidden w-72 flex-shrink-0 flex-col justify-between border-r border-[rgba(122,15,46,0.1)] p-6 text-[var(--color-white)] lg:flex">
        <div>
          <div className="mb-8 flex items-center gap-3">
            <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-lg bg-[rgba(255,255,255,0.15)]">
              <img
                src="/brand/restaurant-system-logo.png"
                alt="Restaurant System Logo"
                className="h-8 w-8 object-contain"
                onError={(event) => {
                  ;(event.target as HTMLImageElement).style.display = 'none'
                  ;(event.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden')
                }}
              />
              <UtensilsCrossed size={24} className="hidden" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-[rgba(255,255,255,0.65)]">Restaurant System</p>
              <h2 className="text-sm font-semibold leading-tight">Gestion integral</h2>
            </div>
          </div>

          <nav aria-label="Navegacion principal" className="space-y-1">
            {visibleRoutes.map((item) => {
              const ItemIcon = iconByPath[item.to as keyof typeof iconByPath] ?? LayoutDashboard

              return (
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
                  <ItemIcon size={18} />
                  {item.label}
                </NavLink>
              )
            })}
          </nav>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="flex items-center gap-3 rounded-lg border border-[rgba(255,255,255,0.16)] px-3 py-2.5 text-sm font-medium text-[rgba(255,255,255,0.8)] transition hover:bg-[rgba(255,255,255,0.1)]"
        >
          <LogOut size={18} />
          Cerrar sesion
        </button>
      </aside>

      <div className="app-content flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-[var(--color-gray-light)] bg-[var(--color-white)] shadow-sm">
          <div className="flex min-h-16 items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex min-w-0 flex-1 items-center gap-4">
              <button
                type="button"
                aria-label="Abrir menu"
                aria-expanded={mobileNavOpen}
                aria-controls="mobile-navigation"
                className="rounded-lg p-2 text-[var(--color-burgundy)] hover:bg-[var(--color-gray-light)] lg:hidden"
                onClick={() => setMobileNavOpen((current) => !current)}
              >
                <Menu size={20} />
              </button>

              <div className="hidden min-w-0 items-center gap-2 text-sm md:flex">
                <Home size={16} className="text-[var(--color-gray-medium)]" />
                <ChevronRight size={16} className="text-[var(--color-gray-light)]" />
                <span className="truncate font-medium text-[var(--color-charcoal)]">{getBreadcrumbLabel(location.pathname)}</span>
              </div>
            </div>

            <div className="flex flex-shrink-0 items-center gap-2 sm:gap-3">
              <GlobalSearch session={session} />

              <button
                type="button"
                aria-label="Abrir busqueda"
                aria-expanded={searchOpen}
                aria-controls="mobile-global-search"
                className="rounded-lg p-2 text-[var(--color-gray-medium)] hover:bg-[var(--color-gray-light)] sm:hidden"
                onClick={() => setSearchOpen((current) => !current)}
              >
                <Search size={20} />
              </button>

              <NotificationsCenter session={session} />

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowProfileMenu((current) => !current)}
                  className="flex max-w-[12rem] items-center gap-2 rounded-lg p-2 hover:bg-[var(--color-gray-light)]"
                >
                  <UserCircle size={20} className="text-[var(--color-burgundy)]" />
                  <div className="hidden min-w-0 text-right md:block">
                    <p className="truncate text-sm font-medium text-[var(--color-charcoal)]">{session?.user.fullName}</p>
                    <p className="truncate text-xs text-[var(--color-gray-medium)]">{session?.user.role}</p>
                  </div>
                </button>

                {showProfileMenu && (
                  <div className="absolute right-0 z-50 mt-2 w-48 rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] shadow-lg">
                    <div className="border-b border-[var(--color-gray-light)] px-4 py-3">
                      <p className="text-sm font-medium text-[var(--color-charcoal)]">{session?.user.fullName}</p>
                      <p className="text-xs text-[var(--color-gray-medium)]">{session?.user.email}</p>
                    </div>
                    <button
                      type="button"
                      className="flex w-full items-center gap-2 px-4 py-2 text-sm text-[var(--color-charcoal)] hover:bg-[var(--color-gray-light)]"
                    >
                      <Settings size={16} />
                      Configuracion
                    </button>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 border-t border-[var(--color-gray-light)] px-4 py-2 text-sm text-[var(--color-red)] hover:bg-[var(--color-gray-light)]"
                    >
                      <LogOut size={16} />
                      Cerrar sesion
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {searchOpen && (
            <div id="mobile-global-search" className="border-t border-[var(--color-gray-light)] px-4 py-3 sm:hidden">
              <GlobalSearch session={session} compact autoFocus />
            </div>
          )}

          {mobileNavOpen && (
            <div id="mobile-navigation" className="border-t border-[var(--color-gray-light)] bg-[var(--color-white)] px-4 py-3 lg:hidden">
              <nav aria-label="Navegacion principal movil" className="grid gap-1">
                {visibleRoutes.map((item) => {
                  const ItemIcon = iconByPath[item.to as keyof typeof iconByPath] ?? LayoutDashboard

                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileNavOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
                          isActive
                            ? 'bg-[rgba(122,15,46,0.1)] text-[var(--color-burgundy-dark)]'
                            : 'text-[var(--color-charcoal)] hover:bg-[var(--color-gray-light)]'
                        }`
                      }
                    >
                      <ItemIcon size={18} />
                      {item.label}
                    </NavLink>
                  )
                })}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-2 flex items-center gap-3 rounded-lg border border-[var(--color-gray-light)] px-3 py-2.5 text-sm font-semibold text-[var(--color-red)]"
                >
                  <LogOut size={18} />
                  Cerrar sesion
                </button>
              </nav>
            </div>
          )}
        </header>

        <main className="min-w-0 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}