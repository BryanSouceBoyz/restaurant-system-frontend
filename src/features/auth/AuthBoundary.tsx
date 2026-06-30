import { Navigate, Outlet } from 'react-router-dom'
import { useAuthStore } from '../../store/auth-store'

export function AuthBoundary() {
  const session = useAuthStore((state) => state.session)

  if (!session) {
    return <Navigate to="/login" replace />
  }

  return <Outlet />
}
