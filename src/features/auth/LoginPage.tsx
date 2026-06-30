import { type ChangeEvent, type CSSProperties, type FormEvent, type PointerEvent, useState } from 'react'
import { Eye, EyeOff, LogIn, ReceiptText, Timer, Users } from 'lucide-react'
import { z } from 'zod'
import { useNavigate } from 'react-router-dom'
import { loginWithEmailAndPassword } from '../../services/api/auth'
import { useAuthStore } from '../../store/auth-store'

const schema = z.object({
  email: z.string().email('Ingresa un correo válido').transform((e) => e.trim().toLowerCase()),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres').transform((p) => p.trim()),
  rememberMe: z.boolean().optional(),
})

export function LoginPage() {
  const navigate = useNavigate()
  const login = useAuthStore((state) => state.login)
  const [showPassword, setShowPassword] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [logoTilt, setLogoTilt] = useState({ rotateX: 0, rotateY: 0 })
  const [values, setValues] = useState({
    email: '',
    password: '',
    rememberMe: false,
  })

  const logoTiltStyle = {
    '--login-logo-rotate-x': `${logoTilt.rotateX}deg`,
    '--login-logo-rotate-y': `${logoTilt.rotateY}deg`,
  } as CSSProperties

  const handleLogoPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width - 0.5
    const y = (event.clientY - rect.top) / rect.height - 0.5

    setLogoTilt({
      rotateX: Number((-y * 6).toFixed(2)),
      rotateY: Number((x * 6).toFixed(2)),
    })
  }

  const resetLogoTilt = () => {
    setLogoTilt({ rotateX: 0, rotateY: 0 })
  }

  const handleFieldChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = event.target
    setValues((currentValues) => ({
      ...currentValues,
      [name]: type === 'checkbox' ? checked : value,
    }))
    // Limpiar el error cuando el usuario modifique los campos
    if (errorMessage) {
      setErrorMessage('')
    }
  }

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    // Evitar múltiples envíos
    if (isSubmitting) return

    const parsed = schema.safeParse(values)
    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message ?? 'Revisa tus datos de acceso.')
      return
    }

    setErrorMessage('')
    setIsSubmitting(true)
    try {
      const session = await loginWithEmailAndPassword({
        email: parsed.data.email,
        password: parsed.data.password,
      })
      login(session)
      if (session.user.role === 'waiter') {
        navigate('/mesas')
      } else {
        navigate('/dashboard')
      }
    } catch {
      setErrorMessage('Credenciales inválidas. Revisa los datos de prueba indicados.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen bg-[var(--color-cream)]">
      <div className="login-brand-panel hidden w-1/2 flex-col justify-between overflow-hidden p-8 text-[var(--color-white)] lg:flex xl:p-10 2xl:p-12">
        <div className="flex flex-1 flex-col items-center justify-center gap-7 xl:gap-8">
          <div className="login-logo-float">
            <div
              className="login-logo-orb h-[13.25rem] w-[13.25rem] xl:h-[17rem] xl:w-[17rem] 2xl:h-[20rem] 2xl:w-[20rem]"
              style={logoTiltStyle}
              onPointerMove={handleLogoPointerMove}
              onPointerLeave={resetLogoTilt}
            >
              <img
                src="/brand/restaurant-system-logo.png"
                alt="Logo de Restaurant System"
                className="h-full w-full object-cover"
              />
            </div>
          </div>

          <div className="max-w-xl text-center">
            <h2 className="text-2xl font-semibold leading-tight xl:text-3xl">
              Gestión inteligente para restaurantes
            </h2>
            <p className="mt-3 text-sm text-[rgba(255,255,255,0.78)] xl:text-base">
              Mesas, pedidos, cocina y facturación en un solo lugar.
            </p>
          </div>

          <div className="grid w-full max-w-2xl grid-cols-1 gap-3 xl:grid-cols-3">
            <div className="login-indicator">
              <Users size={18} />
              <span>Usuarios y permisos</span>
            </div>
            <div className="login-indicator">
              <Timer size={18} />
              <span>Operaciones en tiempo real</span>
            </div>
            <div className="login-indicator">
              <ReceiptText size={18} />
              <span>Ventas y facturación</span>
            </div>
          </div>
        </div>

        <div className="text-center text-xs text-[rgba(255,255,255,0.66)]">
          Acceso exclusivo para personal autorizado
        </div>
      </div>

      <div className="flex w-full items-center justify-center p-4 lg:w-1/2 lg:p-8 xl:p-10">
        <div className="w-full max-w-[26rem] rounded-2xl border border-[rgba(122,15,46,0.08)] bg-[rgba(255,255,255,0.82)] p-6 shadow-[0_20px_60px_rgba(86,9,31,0.10)] backdrop-blur sm:p-8">
          <div className="mb-7 flex justify-center lg:hidden">
            <div
              className="login-logo-orb h-32 w-32"
              style={logoTiltStyle}
              onPointerMove={handleLogoPointerMove}
              onPointerLeave={resetLogoTilt}
            >
              <img
                src="/brand/restaurant-system-logo.png"
                alt="Logo de Restaurant System"
                className="h-full w-full object-cover"
              />
            </div>
          </div>

          <div className="mb-8">
            <h1 className="text-2xl font-bold text-[var(--color-burgundy-dark)]">Iniciar sesión</h1>
            <p className="mt-2 text-sm text-[var(--color-gray-medium)]">Ingresa tus credenciales para acceder al sistema</p>
          </div>

          <form className="space-y-6" onSubmit={onSubmit}>
            <div>
              <label htmlFor="email" className="mb-2 block text-sm font-medium text-[var(--color-charcoal)]">
                Correo electrónico
              </label>
              <div className="relative">
                <input
                  id="email"
                  aria-label="Correo"
                  name="email"
                  type="email"
                  value={values.email}
                  onChange={handleFieldChange}
                  disabled={isSubmitting}
                  className="w-full rounded-xl border border-[var(--color-gray-light)] bg-[var(--color-white)] px-4 py-3.5 pl-11 text-sm outline-none transition focus:border-[var(--color-burgundy)] focus:ring-2 focus:ring-[rgba(122,15,46,0.18)] disabled:cursor-not-allowed disabled:bg-[var(--color-gray-light)]"
                  placeholder="correo@restaurant.com"
                />
                <svg className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--color-gray-medium)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
            </div>

            <div>
              <label htmlFor="password" className="mb-2 block text-sm font-medium text-[var(--color-charcoal)]">
                Contraseña
              </label>
              <div className="relative">
                <input
                  id="password"
                  aria-label="Contraseña"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  value={values.password}
                  onChange={handleFieldChange}
                  disabled={isSubmitting}
                  className="w-full rounded-xl border border-[var(--color-gray-light)] bg-[var(--color-white)] px-11 py-3.5 text-sm outline-none transition focus:border-[var(--color-burgundy)] focus:ring-2 focus:ring-[rgba(122,15,46,0.18)] disabled:cursor-not-allowed disabled:bg-[var(--color-gray-light)]"
                  placeholder="••••••••"
                />
                <svg className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--color-gray-medium)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  disabled={isSubmitting}
                  className="absolute right-3.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[var(--color-gray-medium)] transition hover:bg-[var(--color-cream)] hover:text-[var(--color-charcoal)] disabled:cursor-not-allowed"
                  aria-label="Alternar visibilidad de contraseña"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  name="rememberMe"
                  checked={values.rememberMe}
                  onChange={handleFieldChange}
                  disabled={isSubmitting}
                  className="h-4 w-4 rounded border-[var(--color-gray-light)] text-[var(--color-burgundy)] focus:ring-[var(--color-burgundy)] disabled:cursor-not-allowed"
                />
                <span className="text-sm leading-none text-[var(--color-gray-medium)]">Recordarme</span>
              </label>
              <a href="/login" className="text-sm text-[var(--color-burgundy)] transition hover:text-[var(--color-burgundy-dark)]">
                Recuperar contraseña
              </a>
            </div>

            {errorMessage ? (
              <div className="rounded-xl border border-[var(--color-red)]/20 bg-[var(--color-red)]/5 p-3">
                <p className="text-sm text-[var(--color-red)]">{errorMessage}</p>
              </div>
            ) : null}

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex min-h-[3.25rem] w-full items-center justify-center gap-2 rounded-xl bg-[var(--color-burgundy)] px-4 py-3 font-medium text-[var(--color-white)] shadow-[0_12px_24px_rgba(122,15,46,0.18)] transition hover:-translate-y-0.5 hover:bg-[var(--color-burgundy-dark)] hover:shadow-[0_16px_30px_rgba(86,9,31,0.24)] focus:outline-none focus:ring-2 focus:ring-[var(--color-burgundy)] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
            >
              {isSubmitting ? (
                <>
                  <div className="h-4 w-4 flex-shrink-0 animate-spin rounded-full border-2 border-[var(--color-white)]/30 border-t-[var(--color-white)]" />
                  <span>Ingresando...</span>
                </>
              ) : (
                <>
                  <LogIn size={18} />
                  <span>Entrar</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-6 rounded-xl border border-[rgba(122,15,46,0.08)] bg-[var(--color-cream)] px-4 py-3 text-xs text-[var(--color-gray-medium)]">
            <p className="font-semibold text-[var(--color-burgundy-dark)]">Credenciales de prueba</p>
            <p className="mt-2"><span className="font-medium text-[var(--color-charcoal)]">Correo:</span> admin@restaurant.system</p>
            <p className="mt-1"><span className="font-medium text-[var(--color-charcoal)]">Contraseña:</span> Admin123!</p>
          </div>
        </div>
      </div>
    </div>
  )
}
