import {
  type ChangeEvent,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent,
  useEffect,
  useRef,
  type PointerEvent,
  useState,
} from 'react'
import { ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound, LogIn, Mail, ReceiptText, RefreshCw, ShieldCheck, Timer, Users, X } from 'lucide-react'
import { z } from 'zod'
import { useNavigate } from 'react-router-dom'
import { loginWithEmailAndPassword, requestPasswordReset, resetPassword, verifyPasswordResetCode } from '../../services/api/auth'
import { useAuthStore } from '../../store/auth-store'
import { PASSWORD_RESET_MESSAGES } from '../../services/contracts/auth'
import { newPasswordSchema, passwordRequirementsText } from './password-schema'
import { clearRememberedLogin, getRememberedLogin, saveRememberedLogin } from './remember-login'

const schema = z.object({
  email: z.string().email('Ingresa un correo válido').transform((e) => e.trim().toLowerCase()),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres').transform((p) => p.trim()),
  rememberMe: z.boolean().optional(),
})

const routeByRole = {
  admin: '/dashboard',
  manager: '/dashboard',
  receptionist: '/mesas',
  waiter: '/pedidos',
  cook: '/cocina',
  cashier: '/facturacion',
} as const

const recoveryEmailSchema = z.string().trim().email('Ingresa un correo válido.').transform((email) => email.toLowerCase())
const recoveryCodeSchema = z.string().trim().regex(/^\d{6}$/u, 'Ingresa un código de seis dígitos.')
type RecoveryStep = 'request' | 'verify' | 'reset' | 'success'

export function LoginPage() {
  const navigate = useNavigate()
  const login = useAuthStore((state) => state.login)
  const [showPassword, setShowPassword] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [logoTilt, setLogoTilt] = useState({ rotateX: 0, rotateY: 0 })
  const [values, setValues] = useState(() => {
    const rememberedLogin = getRememberedLogin()

    return {
      email: rememberedLogin.email,
      password: '',
      rememberMe: rememberedLogin.rememberMe,
    }
  })
  const [isRecoveryOpen, setIsRecoveryOpen] = useState(false)
  const [recoveryStep, setRecoveryStep] = useState<RecoveryStep>('request')
  const [recoveryEmail, setRecoveryEmail] = useState('')
  const [recoveryCode, setRecoveryCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmNewPassword, setConfirmNewPassword] = useState('')
  const [resetToken, setResetToken] = useState('')
  const [devResetCode, setDevResetCode] = useState('')
  const [recoveryMessage, setRecoveryMessage] = useState('')
  const [recoveryError, setRecoveryError] = useState('')
  const [isRecoverySubmitting, setIsRecoverySubmitting] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false)
  const recoveryButtonRef = useRef<HTMLButtonElement>(null)
  const recoveryDialogRef = useRef<HTMLDivElement>(null)
  const recoveryInitialInputRef = useRef<HTMLElement | null>(null)
  const wasRecoveryOpenRef = useRef(false)

  const logoTiltStyle = {
    '--login-logo-rotate-x': `${logoTilt.rotateX}deg`,
    '--login-logo-rotate-y': `${logoTilt.rotateY}deg`,
  } as CSSProperties

  const handleLogoPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width - 0.5
    const y = (event.clientY - rect.top) / rect.height - 0.5

    setLogoTilt({
      rotateX: Number((-y * 7).toFixed(2)),
      rotateY: Number((x * 7).toFixed(2)),
    })
  }

  const resetLogoTilt = () => {
    setLogoTilt({ rotateX: 0, rotateY: 0 })
  }

  const handleFieldChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = event.target

    if (name === 'rememberMe' && type === 'checkbox' && !checked) {
      clearRememberedLogin()
    }

    setValues((currentValues) => ({
      ...currentValues,
      [name]: type === 'checkbox' ? checked : value,
    }))

    if (errorMessage) {
      setErrorMessage('')
    }
  }

  useEffect(() => {
    if (!isRecoveryOpen) return undefined

    const focusTimer = window.setTimeout(() => {
      recoveryInitialInputRef.current?.focus()
    }, 0)

    return () => window.clearTimeout(focusTimer)
  }, [isRecoveryOpen, recoveryStep])

  useEffect(() => {
    if (wasRecoveryOpenRef.current && !isRecoveryOpen) {
      recoveryButtonRef.current?.focus()
    }

    wasRecoveryOpenRef.current = isRecoveryOpen
  }, [isRecoveryOpen])

  const clearRecoveryStatus = () => {
    setRecoveryError('')
    setRecoveryMessage('')
  }

  const openRecoveryDialog = () => {
    setRecoveryStep('request')
    setRecoveryEmail(values.email)
    setRecoveryCode('')
    setNewPassword('')
    setConfirmNewPassword('')
    setResetToken('')
    setDevResetCode('')
    clearRecoveryStatus()
    setIsRecoveryOpen(true)
  }

  const closeRecoveryDialog = () => {
    if (isRecoverySubmitting) return
    setIsRecoveryOpen(false)
  }

  const handleRecoveryKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && !isRecoverySubmitting) {
      event.preventDefault()
      closeRecoveryDialog()
      return
    }

    if (event.key !== 'Tab') return

    const focusableElements = Array.from(
      recoveryDialogRef.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
      ) ?? [],
    )

    if (focusableElements.length === 0) return

    const firstElement = focusableElements[0]
    const lastElement = focusableElements[focusableElements.length - 1]

    if (event.shiftKey && document.activeElement === firstElement) {
      event.preventDefault()
      lastElement.focus()
    } else if (!event.shiftKey && document.activeElement === lastElement) {
      event.preventDefault()
      firstElement.focus()
    }
  }

  const requestRecoveryCode = async (emailValue: string) => {
    const parsedEmail = recoveryEmailSchema.safeParse(emailValue)

    if (!parsedEmail.success) {
      setRecoveryError(parsedEmail.error.issues[0]?.message ?? PASSWORD_RESET_MESSAGES.technical)
      return
    }

    setRecoveryError('')
    setRecoveryMessage('')
    setDevResetCode('')
    setIsRecoverySubmitting(true)

    try {
      const response = await requestPasswordReset({ email: parsedEmail.data })
      setRecoveryEmail(parsedEmail.data)
      setRecoveryCode('')
      setResetToken('')
      setNewPassword('')
      setConfirmNewPassword('')
      setDevResetCode(response.devResetCode ?? '')
      setRecoveryMessage(response.message)
      setRecoveryStep('verify')
    } catch (error) {
      setRecoveryError(error instanceof Error ? error.message : PASSWORD_RESET_MESSAGES.technical)
    } finally {
      setIsRecoverySubmitting(false)
    }
  }

  const handleRecoveryRequestSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isRecoverySubmitting) return
    await requestRecoveryCode(recoveryEmail)
  }

  const handleRequestAnotherCode = async () => {
    if (isRecoverySubmitting) return
    await requestRecoveryCode(recoveryEmail)
  }

  const handleRecoveryVerifySubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isRecoverySubmitting) return

    const parsedCode = recoveryCodeSchema.safeParse(recoveryCode)
    if (!parsedCode.success) {
      setRecoveryError(parsedCode.error.issues[0]?.message ?? PASSWORD_RESET_MESSAGES.invalidCode)
      return
    }

    setRecoveryError('')
    setRecoveryMessage('')
    setIsRecoverySubmitting(true)

    try {
      const response = await verifyPasswordResetCode({
        email: recoveryEmail,
        code: parsedCode.data,
      })
      setResetToken(response.resetToken)
      setDevResetCode('')
      setRecoveryCode('')
      setRecoveryMessage('Código validado. Define una contraseña nueva.')
      setRecoveryStep('reset')
    } catch (error) {
      setRecoveryError(error instanceof Error ? error.message : PASSWORD_RESET_MESSAGES.technical)
    } finally {
      setIsRecoverySubmitting(false)
    }
  }

  const handleRecoveryResetSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isRecoverySubmitting) return

    const parsedPassword = newPasswordSchema.safeParse(newPassword)
    if (!parsedPassword.success) {
      setRecoveryError(parsedPassword.error.issues[0]?.message ?? PASSWORD_RESET_MESSAGES.technical)
      return
    }

    if (newPassword !== confirmNewPassword) {
      setRecoveryError(PASSWORD_RESET_MESSAGES.mismatch)
      return
    }

    setRecoveryError('')
    setRecoveryMessage('')
    setIsRecoverySubmitting(true)

    try {
      const response = await resetPassword({
        resetToken,
        newPassword: parsedPassword.data,
      })

      setValues((currentValues) => ({
        ...currentValues,
        email: recoveryEmail,
        password: '',
      }))
      setShowPassword(false)
      setShowNewPassword(false)
      setShowConfirmNewPassword(false)
      setNewPassword('')
      setConfirmNewPassword('')
      setResetToken('')
      setRecoveryMessage(response.message)
      setRecoveryStep('success')
    } catch (error) {
      setRecoveryError(error instanceof Error ? error.message : PASSWORD_RESET_MESSAGES.technical)
    } finally {
      setIsRecoverySubmitting(false)
    }
  }

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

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

      if (parsed.data.rememberMe) {
        saveRememberedLogin(parsed.data.email)
      } else {
        clearRememberedLogin()
      }

      login({ ...session, rememberMe: Boolean(parsed.data.rememberMe) })
      navigate(routeByRole[session.user.role])
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Correo o contraseña incorrectos.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const recoveryDescription = {
    request: 'Ingresa tu correo para solicitar un código temporal de recuperación.',
    verify: 'Valida el código de seis dígitos antes de definir una contraseña nueva.',
    reset: 'Crea una contraseña nueva para esta cuenta.',
    success: 'La contraseña se actualizó correctamente.',
  }[recoveryStep]

  const renderRecoveryContent = () => {
    if (recoveryStep === 'request') {
      return (
        <form className="space-y-5" onSubmit={handleRecoveryRequestSubmit}>
          <div>
            <label htmlFor="recovery-email" className="mb-2 block text-sm font-medium text-[var(--color-charcoal)]">
              Correo electrónico
            </label>
            <input
              id="recovery-email"
              ref={(node) => { recoveryInitialInputRef.current = node }}
              type="email"
              value={recoveryEmail}
              onChange={(event) => {
                setRecoveryEmail(event.target.value)
                clearRecoveryStatus()
              }}
              autoComplete="email"
              disabled={isRecoverySubmitting}
              className="login-glass-field w-full rounded-xl border px-4 py-3 text-sm outline-none transition focus:border-[var(--color-burgundy)] focus:ring-2 focus:ring-[rgba(122,15,46,0.18)] disabled:cursor-not-allowed"
              placeholder="correo@restaurant.com"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
            <button
              type="submit"
              disabled={isRecoverySubmitting}
              className="login-glass-submit inline-flex min-h-[3rem] items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-[var(--color-white)] transition focus:outline-none focus:ring-2 focus:ring-[var(--color-burgundy)] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isRecoverySubmitting ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--color-white)]/30 border-t-[var(--color-white)]" /> : <Mail size={17} />}
              <span>Enviar código</span>
            </button>
            <button
              type="button"
              onClick={closeRecoveryDialog}
              disabled={isRecoverySubmitting}
              className="login-recovery-secondary inline-flex min-h-[3rem] items-center justify-center rounded-xl px-4 py-3 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-[var(--color-burgundy)] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Cancelar
            </button>
          </div>
        </form>
      )
    }

    if (recoveryStep === 'verify') {
      return (
        <div className="space-y-5">
          <div className="login-recovery-note rounded-xl px-4 py-3 text-sm">
            Código solicitado para <span className="font-semibold">{recoveryEmail}</span>. Expira en 10 minutos.
          </div>

          {devResetCode ? (
            <div className="login-recovery-dev-code rounded-xl px-4 py-3" aria-label="Código de prueba para entorno local">
              <span>Código de prueba para entorno local</span>
              <strong>{devResetCode}</strong>
            </div>
          ) : null}

          <form className="space-y-4" onSubmit={handleRecoveryVerifySubmit}>
            <div>
              <label htmlFor="recovery-code" className="mb-2 block text-sm font-medium text-[var(--color-charcoal)]">
                Código de recuperación
              </label>
              <input
                id="recovery-code"
                ref={(node) => { recoveryInitialInputRef.current = node }}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                value={recoveryCode}
                onChange={(event) => {
                  setRecoveryCode(event.target.value.replace(/\D/gu, '').slice(0, 6))
                  clearRecoveryStatus()
                }}
                autoComplete="one-time-code"
                disabled={isRecoverySubmitting}
                className="login-glass-field w-full rounded-xl border px-4 py-3 text-center font-mono text-lg font-semibold outline-none transition focus:border-[var(--color-burgundy)] focus:ring-2 focus:ring-[rgba(122,15,46,0.18)] disabled:cursor-not-allowed"
                placeholder="000000"
              />
            </div>

            <button
              type="submit"
              disabled={isRecoverySubmitting}
              className="login-glass-submit inline-flex min-h-[3rem] w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-[var(--color-white)] transition focus:outline-none focus:ring-2 focus:ring-[var(--color-burgundy)] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isRecoverySubmitting ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--color-white)]/30 border-t-[var(--color-white)]" /> : <ShieldCheck size={17} />}
              <span>Verificar código</span>
            </button>
          </form>

          <div className="grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={handleRequestAnotherCode}
              disabled={isRecoverySubmitting}
              className="login-recovery-secondary inline-flex min-h-[2.75rem] items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-[var(--color-burgundy)] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw size={16} />
              <span>Solicitar otro código</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setRecoveryStep('request')
                setDevResetCode('')
                setRecoveryCode('')
                clearRecoveryStatus()
              }}
              disabled={isRecoverySubmitting}
              className="login-recovery-secondary inline-flex min-h-[2.75rem] items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-[var(--color-burgundy)] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <ArrowLeft size={16} />
              <span>Cambiar correo</span>
            </button>
          </div>
        </div>
      )
    }

    if (recoveryStep === 'reset') {
      return (
        <form className="space-y-5" onSubmit={handleRecoveryResetSubmit}>
          <p className="login-recovery-note rounded-xl px-4 py-3 text-sm">{passwordRequirementsText}</p>

          <div>
            <label htmlFor="recovery-new-password" className="mb-2 block text-sm font-medium text-[var(--color-charcoal)]">
              Nueva contraseña
            </label>
            <div className="relative">
              <input
                id="recovery-new-password"
                ref={(node) => { recoveryInitialInputRef.current = node }}
                type={showNewPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={(event) => {
                  setNewPassword(event.target.value)
                  clearRecoveryStatus()
                }}
                autoComplete="new-password"
                disabled={isRecoverySubmitting}
                className="login-glass-field w-full rounded-xl border px-4 py-3 pr-11 text-sm outline-none transition focus:border-[var(--color-burgundy)] focus:ring-2 focus:ring-[rgba(122,15,46,0.18)] disabled:cursor-not-allowed"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((value) => !value)}
                disabled={isRecoverySubmitting}
                className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[var(--color-gray-medium)] transition hover:bg-[var(--color-cream)] hover:text-[var(--color-charcoal)] focus:outline-none focus:ring-2 focus:ring-[var(--color-burgundy)] disabled:cursor-not-allowed"
                aria-label="Alternar visibilidad de nueva contraseña"
              >
                {showNewPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="recovery-confirm-password" className="mb-2 block text-sm font-medium text-[var(--color-charcoal)]">
              Confirmar nueva contraseña
            </label>
            <div className="relative">
              <input
                id="recovery-confirm-password"
                type={showConfirmNewPassword ? 'text' : 'password'}
                value={confirmNewPassword}
                onChange={(event) => {
                  setConfirmNewPassword(event.target.value)
                  clearRecoveryStatus()
                }}
                autoComplete="new-password"
                disabled={isRecoverySubmitting}
                className="login-glass-field w-full rounded-xl border px-4 py-3 pr-11 text-sm outline-none transition focus:border-[var(--color-burgundy)] focus:ring-2 focus:ring-[rgba(122,15,46,0.18)] disabled:cursor-not-allowed"
              />
              <button
                type="button"
                onClick={() => setShowConfirmNewPassword((value) => !value)}
                disabled={isRecoverySubmitting}
                className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[var(--color-gray-medium)] transition hover:bg-[var(--color-cream)] hover:text-[var(--color-charcoal)] focus:outline-none focus:ring-2 focus:ring-[var(--color-burgundy)] disabled:cursor-not-allowed"
                aria-label="Alternar visibilidad de confirmación"
              >
                {showConfirmNewPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isRecoverySubmitting}
            className="login-glass-submit inline-flex min-h-[3rem] w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-[var(--color-white)] transition focus:outline-none focus:ring-2 focus:ring-[var(--color-burgundy)] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isRecoverySubmitting ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--color-white)]/30 border-t-[var(--color-white)]" /> : <KeyRound size={17} />}
            <span>Actualizar contraseña</span>
          </button>
        </form>
      )
    }

    return (
      <div className="space-y-5 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[rgba(34,197,94,0.12)] text-[var(--color-green)]">
          <CheckCircle2 size={30} />
        </div>
        <p className="text-sm text-[var(--color-gray-medium)]">{PASSWORD_RESET_MESSAGES.success}</p>
        <button
          type="button"
          ref={(node) => { recoveryInitialInputRef.current = node }}
          onClick={closeRecoveryDialog}
          className="login-glass-submit inline-flex min-h-[3rem] w-full items-center justify-center rounded-xl px-4 py-3 text-sm font-semibold text-[var(--color-white)] transition focus:outline-none focus:ring-2 focus:ring-[var(--color-burgundy)] focus:ring-offset-2"
        >
          Volver al login
        </button>
      </div>
    )
  }

  return (
    <div className="login-tech-shell flex min-h-screen">
      <div className="login-brand-panel login-circuit-panel hidden w-1/2 flex-col justify-center overflow-hidden p-8 text-[var(--color-white)] lg:flex xl:p-10 2xl:p-12">
        <div className="flex flex-col items-center justify-center gap-8 xl:gap-9">
          <div className="login-logo-float">
            <div
              className="login-logo-orb login-brand-logo-orb h-[14.5rem] w-[14.5rem] xl:h-[18.5rem] xl:w-[18.5rem] 2xl:h-[21.5rem] 2xl:w-[21.5rem]"
              style={logoTiltStyle}
              onPointerMove={handleLogoPointerMove}
              onPointerLeave={resetLogoTilt}
            >
              <img
                src="/brand/restaurant-system-logo.png"
                alt="Logo de Restaurant System"
                className="h-full w-full object-contain p-5"
              />
            </div>
          </div>

          <div className="login-brand-copy max-w-xl text-center">
            <h2 className="text-3xl font-semibold leading-tight xl:text-4xl">Operación conectada</h2>
            <p className="mt-3 text-sm text-[rgba(255,255,255,0.78)] xl:text-base">Control seguro para tu equipo.</p>
          </div>

          <div className="grid w-full max-w-lg grid-cols-3 gap-3">
            <div className="login-indicator">
              <Users size={18} />
              <span>Usuarios</span>
            </div>
            <div className="login-indicator">
              <Timer size={18} />
              <span>Pedidos</span>
            </div>
            <div className="login-indicator">
              <ReceiptText size={18} />
              <span>Caja</span>
            </div>
          </div>
        </div>
      </div>

      <div className="login-glass-stage flex w-full flex-col items-center justify-center gap-5 p-4 lg:w-1/2 lg:p-8 xl:p-10">
        <div className="login-logo-float lg:hidden">
          <div
            className="login-logo-orb login-mobile-logo-orb h-28 w-28 sm:h-32 sm:w-32"
            style={logoTiltStyle}
            onPointerMove={handleLogoPointerMove}
            onPointerLeave={resetLogoTilt}
          >
            <img
              src="/brand/restaurant-system-logo.png"
              alt="Logo de Restaurant System"
              className="h-full w-full object-contain p-3"
            />
          </div>
        </div>

        <div className="login-glass-card w-full max-w-[26rem] rounded-2xl p-6 sm:p-8">
          <div className="mb-7">
            <h1 className="text-2xl font-bold text-[var(--color-burgundy-dark)]">Iniciar sesión</h1>
            <p className="mt-2 text-sm text-[var(--color-gray-medium)]">Acceso seguro al sistema</p>
          </div>

          <form className="space-y-5" onSubmit={onSubmit}>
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
                  className="login-glass-field w-full rounded-xl border px-4 py-3.5 pl-11 text-sm outline-none transition focus:border-[var(--color-burgundy)] focus:ring-2 focus:ring-[rgba(122,15,46,0.18)] disabled:cursor-not-allowed disabled:bg-[rgba(242,239,235,0.72)]"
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
                  className="login-glass-field w-full rounded-xl border px-11 py-3.5 text-sm outline-none transition focus:border-[var(--color-burgundy)] focus:ring-2 focus:ring-[rgba(122,15,46,0.18)] disabled:cursor-not-allowed disabled:bg-[rgba(242,239,235,0.72)]"
                  placeholder="........"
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
                <span className="login-glass-secondary text-sm leading-none">Recordarme</span>
              </label>
              <button
                type="button"
                ref={recoveryButtonRef}
                onClick={openRecoveryDialog}
                disabled={isSubmitting}
                className="login-glass-link text-sm transition focus:outline-none focus:ring-2 focus:ring-[var(--color-burgundy)] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Recuperar contraseña
              </button>
            </div>

            {errorMessage ? (
              <div className="login-glass-error rounded-xl p-3">
                <p className="text-sm text-[var(--color-red)]">{errorMessage}</p>
              </div>
            ) : null}

            <button
              type="submit"
              disabled={isSubmitting}
              className="login-glass-submit flex min-h-[3.25rem] w-full items-center justify-center gap-2 rounded-xl px-4 py-3 font-medium text-[var(--color-white)] transition hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-[var(--color-burgundy)] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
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

          <div className="login-glass-credentials mt-5 rounded-xl px-4 py-3 text-xs text-[var(--color-gray-medium)]">
            <p><span className="font-semibold text-[var(--color-burgundy-dark)]">Demo:</span> admin@restaurant.system / Admin123!</p>
          </div>
        </div>
      </div>

      {isRecoveryOpen ? (
        <div className="login-recovery-overlay fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            ref={recoveryDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="password-recovery-title"
            aria-describedby="password-recovery-description password-recovery-status"
            className="login-recovery-dialog w-full max-w-[30rem] rounded-2xl p-5 sm:p-6"
            onKeyDown={handleRecoveryKeyDown}
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <p className="mb-2 inline-flex items-center gap-2 rounded-full bg-[rgba(122,15,46,0.08)] px-3 py-1 text-xs font-semibold uppercase text-[var(--color-burgundy)]">
                  <KeyRound size={14} />
                  Acceso seguro
                </p>
                <h2 id="password-recovery-title" className="text-xl font-bold text-[var(--color-burgundy-dark)]">
                  Recuperar contraseña
                </h2>
                <p id="password-recovery-description" className="mt-2 text-sm text-[var(--color-gray-medium)]">
                  {recoveryDescription}
                </p>
              </div>
              <button
                type="button"
                onClick={closeRecoveryDialog}
                disabled={isRecoverySubmitting}
                className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-[var(--color-gray-medium)] transition hover:bg-[rgba(122,15,46,0.08)] hover:text-[var(--color-burgundy)] focus:outline-none focus:ring-2 focus:ring-[var(--color-burgundy)] disabled:cursor-not-allowed disabled:opacity-60"
                aria-label="Cerrar recuperación de contraseña"
              >
                <X size={18} />
              </button>
            </div>

            {renderRecoveryContent()}

            <div id="password-recovery-status" className="mt-4 min-h-[2.25rem]" aria-live="polite">
              {recoveryError ? (
                <p role="alert" className="login-recovery-error rounded-xl px-4 py-3 text-sm">
                  {recoveryError}
                </p>
              ) : recoveryMessage ? (
                <p className="login-recovery-success rounded-xl px-4 py-3 text-sm">
                  {recoveryMessage}
                </p>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
