import { Navigate, Route, Routes } from 'react-router-dom'
import { LoginPage } from '../features/auth/LoginPage'
import { DashboardPage } from '../features/dashboard/DashboardPage'
import { AccessDeniedPage } from '../features/auth/AccessDeniedPage'
import { ProtectedRoute } from '../features/auth/ProtectedRoute'
import { RoleRoute } from '../features/auth/RoleRoute'
import { ModulePlaceholder } from '../features/dashboard/ModulePlaceholder'
import { AppLayout } from '../layouts/AppLayout'

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/acceso-denegado" element={<AccessDeniedPage />} />
      <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<RoleRoute allowedRoles={['admin', 'manager']}><DashboardPage /></RoleRoute>} />
        <Route path="/usuarios" element={<RoleRoute allowedRoles={['admin']}><ModulePlaceholder title="Gestión de usuarios" description="El módulo de usuarios se completará en fases posteriores." /></RoleRoute>} />
        <Route path="/menu" element={<RoleRoute allowedRoles={['admin', 'manager']}><ModulePlaceholder title="Gestión del menú" description="El módulo de menú se completará en fases posteriores." /></RoleRoute>} />
        <Route path="/mesas" element={<RoleRoute allowedRoles={['admin', 'receptionist', 'waiter']}><ModulePlaceholder title="Gestión de mesas" description="El módulo de mesas se completará en fases posteriores." /></RoleRoute>} />
        <Route path="/pedidos" element={<RoleRoute allowedRoles={['admin', 'waiter']}><ModulePlaceholder title="Gestión de pedidos" description="El módulo de pedidos se completará en fases posteriores." /></RoleRoute>} />
        <Route path="/cocina" element={<RoleRoute allowedRoles={['admin', 'cook']}><ModulePlaceholder title="Pantalla de cocina" description="El módulo de cocina se completará en fases posteriores." /></RoleRoute>} />
        <Route path="/facturacion" element={<RoleRoute allowedRoles={['admin', 'cashier']}><ModulePlaceholder title="Facturación" description="El módulo de facturación se completará en fases posteriores." /></RoleRoute>} />
        <Route path="/reportes" element={<RoleRoute allowedRoles={['admin', 'manager']}><ModulePlaceholder title="Consultas generales" description="Las consultas generales se completarán en fases posteriores." /></RoleRoute>} />
      </Route>
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}

export default AppRoutes
