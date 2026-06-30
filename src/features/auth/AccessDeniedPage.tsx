import { ShieldAlert } from 'lucide-react'

export function AccessDeniedPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--color-cream)] p-6">
      <div className="w-full max-w-md rounded-[var(--radius-lg)] border border-[var(--color-gray-light)] bg-[var(--color-white)] p-8 shadow-[var(--shadow-soft)]">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[rgba(220,38,38,0.12)] text-[var(--color-red)]">
          <ShieldAlert size={24} />
        </div>
        <h1 className="text-2xl font-semibold text-[var(--color-burgundy-dark)]">Acceso denegado</h1>
        <p className="mt-3 text-sm text-[var(--color-gray-medium)]">
          Tu rol no tiene permiso para ver esta sección. Solicita autorización al administrador.
        </p>
      </div>
    </div>
  )
}
