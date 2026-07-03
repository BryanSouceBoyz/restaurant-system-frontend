import { zodResolver } from '@hookform/resolvers/zod'
import { EyeOff, ImagePlus, Loader2, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent, KeyboardEvent } from 'react'
import { useForm } from 'react-hook-form'
import type { Resolver } from 'react-hook-form'
import type { User } from '../types/user-types'
import { roleOptions, statusOptions } from '../utils/user-utils'
import { buildCreateUserSchema, buildEditUserSchema } from '../schemas/user-schema'
import type { UserFormValues } from '../schemas/user-schema'

interface UserFormDrawerProps {
  open: boolean
  mode: 'create' | 'edit'
  user?: User | null
  existingEmails: string[]
  isSubmitting: boolean
  onClose: () => void
  onSubmit: (values: UserFormValues) => Promise<void> | void
}

const inputClass =
  'h-11 w-full rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] px-3 text-sm text-[var(--color-charcoal)] outline-none transition placeholder:text-[var(--color-gray-medium)] focus:border-[var(--color-burgundy)] focus:ring-2 focus:ring-[rgba(122,15,46,0.16)] aria-[invalid=true]:border-[var(--color-red)]'

const labelClass = 'text-sm font-medium text-[var(--color-charcoal)]'
const acceptedPhotoTypes = ['image/png', 'image/jpeg']
const maxPhotoSizeBytes = 2 * 1024 * 1024

const readPhotoAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result)
      } else {
        reject(new Error('No se pudo leer la imagen seleccionada.'))
      }
    }
    reader.onerror = () => reject(reader.error ?? new Error('No se pudo leer la imagen seleccionada.'))
    reader.readAsDataURL(file)
  })

const getStablePhotoUrl = (value?: string) => (value?.startsWith('blob:') ? '' : value ?? '')

export function UserFormDrawer({ open, mode, user, existingEmails, isSubmitting, onClose, onSubmit }: UserFormDrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null)
  const isCreate = mode === 'create'
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState('')
  const [photoFileName, setPhotoFileName] = useState('')
  const [photoError, setPhotoError] = useState('')

  const schema = useMemo(
    () => (isCreate ? buildCreateUserSchema(existingEmails) : buildEditUserSchema(existingEmails, user?.email)),
    [existingEmails, isCreate, user?.email],
  )

  const defaultValues = useMemo<UserFormValues>(
    () => ({
      photoUrl: getStablePhotoUrl(user?.photoUrl),
      firstName: user?.firstName ?? '',
      lastName: user?.lastName ?? '',
      email: user?.email ?? '',
      phone: user?.phone ?? '',
      role: user?.role ?? 'waiter',
      status: user?.status ?? 'active',
      temporaryPassword: '',
      confirmPassword: '',
    }),
    [user],
  )

  const {
    register,
    handleSubmit,
    reset,
    setFocus,
    formState: { errors },
  } = useForm<UserFormValues>({
    resolver: zodResolver(schema) as Resolver<UserFormValues>,
    defaultValues,
  })

  useEffect(() => {
    if (open) {
      reset(defaultValues)
      const timer = window.setTimeout(() => {
        setPhotoPreviewUrl(getStablePhotoUrl(user?.photoUrl))
        setPhotoFileName('')
        setPhotoError('')
        setFocus('firstName')
      }, 0)

      return () => window.clearTimeout(timer)
    }
    return undefined
  }, [defaultValues, open, reset, setFocus, user?.photoUrl])

  if (!open) return null

  const getErrorMessage = (field: keyof UserFormValues) => errors[field]?.message

  const normalizeValues = (values: UserFormValues): UserFormValues => ({
    ...values,
    photoUrl: getStablePhotoUrl(photoPreviewUrl) || undefined,
    email: values.email.trim().toLowerCase(),
    firstName: values.firstName.trim(),
    lastName: values.lastName.trim(),
    phone: values.phone.trim(),
  })

  const onInvalid = () => {
    const firstError = Object.keys(errors)[0] as keyof UserFormValues | undefined
    if (firstError) setFocus(firstError)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      onClose()
      return
    }

    if (event.key !== 'Tab') return

    const focusable = drawerRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    )
    if (!focusable || focusable.length === 0) return

    const first = focusable[0]
    const last = focusable[focusable.length - 1]

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  const submit = handleSubmit((values) => {
    if (photoError) return
    void onSubmit(normalizeValues(values))
  }, onInvalid)

  const handlePhotoChange = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget
    const file = input.files?.[0]
    setPhotoError('')

    if (!file) {
      setPhotoPreviewUrl(getStablePhotoUrl(user?.photoUrl))
      setPhotoFileName('')
      return
    }

    if (!acceptedPhotoTypes.includes(file.type)) {
      input.value = ''
      setPhotoError('Selecciona una imagen PNG, JPG o JPEG.')
      return
    }

    if (file.size > maxPhotoSizeBytes) {
      input.value = ''
      setPhotoError('La imagen no debe superar 2 MB.')
      return
    }

    void readPhotoAsDataUrl(file)
      .then((dataUrl) => {
        setPhotoPreviewUrl(dataUrl)
        setPhotoFileName(file.name)
      })
      .catch(() => {
        input.value = ''
        setPhotoPreviewUrl(getStablePhotoUrl(user?.photoUrl))
        setPhotoFileName('')
        setPhotoError('No se pudo leer la imagen seleccionada.')
      })
  }

  const renderError = (field: keyof UserFormValues) => {
    const message = getErrorMessage(field)
    if (!message) return null

    return (
      <p id={`${field}-error`} className="text-xs font-medium text-[var(--color-red)]">
        {message}
      </p>
    )
  }

  return (
    <div className="fixed inset-0 z-50 bg-[rgba(31,31,31,0.45)]" role="presentation">
      <div
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="user-form-drawer-title"
        onKeyDown={handleKeyDown}
        className="ml-auto flex h-full w-full max-w-2xl flex-col bg-[var(--color-white)] shadow-2xl sm:w-[92vw] md:w-[680px]"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--color-gray-light)] px-5 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-burgundy)]">{isCreate ? 'Nuevo usuario' : 'Editar usuario'}</p>
            <h2 id="user-form-drawer-title" className="text-xl font-semibold text-[var(--color-charcoal)]">
              {isCreate ? 'Crear usuario' : `Editar ${user?.firstName ?? ''} ${user?.lastName ?? ''}`}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Cerrar formulario de usuario"
            onClick={onClose}
            className="rounded-lg p-2 text-[var(--color-gray-medium)] transition hover:bg-[var(--color-gray-light)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)]"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <form noValidate onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5">
            <div className="space-y-2">
              <label className={labelClass} htmlFor="photoFile">
                Foto opcional
              </label>
              <div className="flex flex-col gap-3 rounded-lg border border-[var(--color-gray-light)] bg-[rgba(251,247,242,0.6)] p-3 sm:flex-row sm:items-center">
                <div className="flex h-20 w-20 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--color-burgundy)] text-sm font-semibold text-[var(--color-white)]">
                  {photoPreviewUrl ? (
                    <img src={photoPreviewUrl} alt="Vista previa de la foto del usuario" className="h-full w-full object-cover" />
                  ) : (
                    <ImagePlus size={22} aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <input
                    id="photoFile"
                    type="file"
                    accept="image/png,image/jpeg"
                    aria-invalid={Boolean(photoError)}
                    aria-describedby={photoError ? 'photoFile-error' : 'photoFile-help'}
                    onChange={handlePhotoChange}
                    className="block w-full text-sm text-[var(--color-charcoal)] file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--color-burgundy)] file:px-3 file:py-2 file:text-sm file:font-semibold file:text-[var(--color-white)] hover:file:bg-[var(--color-burgundy-dark)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)]"
                  />
                  <p id="photoFile-help" className="mt-2 text-xs text-[var(--color-gray-medium)]">
                    PNG, JPG o JPEG. Máximo 2 MB. {photoFileName ? `Seleccionada: ${photoFileName}` : 'Si no agregas foto se usarán iniciales.'}
                  </p>
                  {photoError && (
                    <p id="photoFile-error" className="mt-1 text-xs font-medium text-[var(--color-red)]">
                      {photoError}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <label className={labelClass} htmlFor="firstName">
                  Nombres
                </label>
                <input
                  id="firstName"
                  type="text"
                  aria-invalid={Boolean(errors.firstName)}
                  aria-describedby={errors.firstName ? 'firstName-error' : undefined}
                  className={inputClass}
                  {...register('firstName')}
                />
                {renderError('firstName')}
              </div>

              <div className="space-y-1">
                <label className={labelClass} htmlFor="lastName">
                  Apellidos
                </label>
                <input
                  id="lastName"
                  type="text"
                  aria-invalid={Boolean(errors.lastName)}
                  aria-describedby={errors.lastName ? 'lastName-error' : undefined}
                  className={inputClass}
                  {...register('lastName')}
                />
                {renderError('lastName')}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <label className={labelClass} htmlFor="email">
                  Correo electrónico
                </label>
                <input
                  id="email"
                  type="email"
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'email-error' : undefined}
                  className={inputClass}
                  {...register('email')}
                />
                {renderError('email')}
              </div>

              <div className="space-y-1">
                <label className={labelClass} htmlFor="phone">
                  Teléfono
                </label>
                <input
                  id="phone"
                  type="tel"
                  aria-invalid={Boolean(errors.phone)}
                  aria-describedby={errors.phone ? 'phone-error' : undefined}
                  className={inputClass}
                  {...register('phone')}
                />
                {renderError('phone')}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <label className={labelClass} htmlFor="role">
                  Rol
                </label>
                <select id="role" aria-invalid={Boolean(errors.role)} aria-describedby={errors.role ? 'role-error' : undefined} className={inputClass} {...register('role')}>
                  {roleOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                {renderError('role')}
              </div>

              <div className="space-y-1">
                <label className={labelClass} htmlFor="status">
                  Estado
                </label>
                <select id="status" aria-invalid={Boolean(errors.status)} aria-describedby={errors.status ? 'status-error' : undefined} className={inputClass} {...register('status')}>
                  {statusOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                {renderError('status')}
              </div>
            </div>

            {isCreate ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className={labelClass} htmlFor="temporaryPassword">
                    Contraseña temporal
                  </label>
                  <input
                    id="temporaryPassword"
                    type="password"
                    aria-invalid={Boolean(errors.temporaryPassword)}
                    aria-describedby={errors.temporaryPassword ? 'temporaryPassword-error' : undefined}
                    className={inputClass}
                    {...register('temporaryPassword')}
                  />
                  {renderError('temporaryPassword')}
                </div>

                <div className="space-y-1">
                  <label className={labelClass} htmlFor="confirmPassword">
                    Confirmar contraseña
                  </label>
                  <input
                    id="confirmPassword"
                    type="password"
                    aria-invalid={Boolean(errors.confirmPassword)}
                    aria-describedby={errors.confirmPassword ? 'confirmPassword-error' : undefined}
                    className={inputClass}
                    {...register('confirmPassword')}
                  />
                  {renderError('confirmPassword')}
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-[var(--color-gray-light)] bg-[rgba(242,239,235,0.45)] p-4">
                <button
                  type="button"
                  disabled
                  className="inline-flex items-center gap-2 rounded-lg border border-[var(--color-gray-light)] px-3 py-2 text-sm font-medium text-[var(--color-gray-medium)] disabled:cursor-not-allowed"
                >
                  <EyeOff size={16} aria-hidden="true" />
                  Restablecer contraseña
                </button>
                <p className="mt-2 text-xs text-[var(--color-gray-medium)]">Disponible cuando se conecte el backend de seguridad.</p>
              </div>
            )}
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-[var(--color-gray-light)] px-5 py-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[var(--color-gray-light)] px-4 py-2 text-sm font-semibold text-[var(--color-charcoal)] transition hover:bg-[var(--color-gray-light)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--color-burgundy)] px-4 py-2 text-sm font-semibold text-[var(--color-white)] transition hover:bg-[var(--color-burgundy-dark)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isSubmitting && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
              {isCreate ? 'Crear usuario' : 'Guardar cambios'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
