import { zodResolver } from '@hookform/resolvers/zod'
import { ImagePlus, Loader2, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { ChangeEvent, KeyboardEvent } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import type { Resolver } from 'react-hook-form'
import type { MenuCategory, MenuItem } from '../types/menu-types'
import { allergenOptions, availabilityOptions, dietaryTagOptions, itemStatusOptions } from '../utils/menu-utils'
import { buildMenuItemSchema } from '../schemas/menu-schema'
import type { MenuItemFormValues } from '../schemas/menu-schema'

interface MenuItemFormDrawerProps {
  open: boolean
  mode: 'create' | 'edit'
  item?: MenuItem | null
  categories: MenuCategory[]
  items: MenuItem[]
  isSubmitting: boolean
  onClose: () => void
  onSubmit: (values: MenuItemFormValues) => Promise<void> | void
}

const inputClass =
  'h-11 w-full rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] px-3 text-sm text-[var(--color-charcoal)] outline-none transition placeholder:text-[var(--color-gray-medium)] focus:border-[var(--color-burgundy)] focus:ring-2 focus:ring-[rgba(122,15,46,0.16)] aria-[invalid=true]:border-[var(--color-red)]'
const textareaClass =
  'min-h-24 w-full rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] px-3 py-2 text-sm text-[var(--color-charcoal)] outline-none transition placeholder:text-[var(--color-gray-medium)] focus:border-[var(--color-burgundy)] focus:ring-2 focus:ring-[rgba(122,15,46,0.16)] aria-[invalid=true]:border-[var(--color-red)]'
const labelClass = 'text-sm font-medium text-[var(--color-charcoal)]'
const acceptedImageTypes = ['image/png', 'image/jpeg', 'image/webp']
const maxImageSizeBytes = 2 * 1024 * 1024

const readImageAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result)
      else reject(new Error('No se pudo leer la imagen seleccionada.'))
    }
    reader.onerror = () => reject(reader.error ?? new Error('No se pudo leer la imagen seleccionada.'))
    reader.readAsDataURL(file)
  })

const getStableImageUrl = (value?: string) => (value?.startsWith('blob:') ? '' : value ?? '')

export function MenuItemFormDrawer({ open, mode, item, categories, items, isSubmitting, onClose, onSubmit }: MenuItemFormDrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null)
  const isCreate = mode === 'create'
  const activeCategories = useMemo(
    () => categories.filter((category) => category.status === 'active' || category.id === item?.categoryId),
    [categories, item?.categoryId],
  )
  const [imagePreviewUrl, setImagePreviewUrl] = useState('')
  const [imageFileName, setImageFileName] = useState('')
  const [imageError, setImageError] = useState('')

  const schema = useMemo(
    () => buildMenuItemSchema({ items, categories: activeCategories, currentId: item?.id }),
    [activeCategories, item?.id, items],
  )

  const defaultValues = useMemo<MenuItemFormValues>(
    () => ({
      imageUrl: getStableImageUrl(item?.imageUrl),
      name: item?.name ?? '',
      description: item?.description ?? '',
      categoryId: item?.categoryId ?? activeCategories[0]?.id ?? '',
      price: item?.price ?? 0,
      preparationTimeMinutes: item?.preparationTimeMinutes ?? 15,
      status: item?.status ?? 'active',
      availability: item?.availability ?? 'available',
      featured: item?.featured ?? false,
      allergens: item?.allergens ?? [],
      dietaryTags: item?.dietaryTags ?? [],
    }),
    [activeCategories, item],
  )

  const {
    register,
    handleSubmit,
    reset,
    setFocus,
    setValue,
    control,
    formState: { errors, isDirty },
  } = useForm<MenuItemFormValues>({
    resolver: zodResolver(schema) as Resolver<MenuItemFormValues>,
    defaultValues,
  })

  useEffect(() => {
    if (!open) return undefined

    reset(defaultValues)
    const timer = window.setTimeout(() => {
      setImagePreviewUrl(getStableImageUrl(item?.imageUrl))
      setImageFileName('')
      setImageError('')
      setFocus('name')
    }, 0)

    return () => window.clearTimeout(timer)
  }, [defaultValues, item?.imageUrl, open, reset, setFocus])

  const closeSafely = () => {
    if ((isDirty || imagePreviewUrl !== getStableImageUrl(item?.imageUrl)) && !window.confirm('Hay cambios sin guardar. ¿Deseas cerrar el formulario?')) {
      return
    }
    onClose()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      closeSafely()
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

  const normalizeValues = (values: MenuItemFormValues): MenuItemFormValues => ({
    ...values,
    imageUrl: getStableImageUrl(imagePreviewUrl) || undefined,
    name: values.name.trim(),
    description: values.description.trim(),
    price: Number(values.price),
    preparationTimeMinutes: Number(values.preparationTimeMinutes),
  })

  const submit = handleSubmit((values) => {
    if (imageError) return
    void onSubmit(normalizeValues(values))
  }, () => {
    const firstError = Object.keys(errors)[0] as keyof MenuItemFormValues | undefined
    if (firstError) setFocus(firstError)
  })

  const handleImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget
    const file = input.files?.[0]
    setImageError('')

    if (!file) return

    if (!acceptedImageTypes.includes(file.type)) {
      input.value = ''
      setImageError('Selecciona una imagen PNG, JPG o WEBP.')
      return
    }

    if (file.size > maxImageSizeBytes) {
      input.value = ''
      setImageError('La imagen no debe superar 2 MB.')
      return
    }

    void readImageAsDataUrl(file)
      .then((dataUrl) => {
        setImagePreviewUrl(dataUrl)
        setImageFileName(file.name)
        setValue('imageUrl', dataUrl, { shouldDirty: true, shouldValidate: true })
      })
      .catch(() => {
        input.value = ''
        setImageError('No se pudo leer la imagen seleccionada.')
      })
  }

  const removeImage = () => {
    setImagePreviewUrl('')
    setImageFileName('')
    setImageError('')
    setValue('imageUrl', undefined, { shouldDirty: true, shouldValidate: true })
  }

  const renderError = (field: keyof MenuItemFormValues) => {
    const message = errors[field]?.message
    if (!message) return null

    return <p id={`${field}-error`} className="text-xs font-medium text-[var(--color-red)]">{String(message)}</p>
  }

  const watchedAllergens = useWatch({ control, name: 'allergens' }) ?? []
  const watchedTags = useWatch({ control, name: 'dietaryTags' }) ?? []

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 bg-[rgba(31,31,31,0.45)]" role="presentation">
      <div
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="menu-item-form-title"
        onKeyDown={handleKeyDown}
        className="ml-auto flex h-full w-full max-w-3xl flex-col bg-[var(--color-white)] shadow-2xl sm:w-[94vw] md:w-[760px]"
      >
        <div className="flex flex-shrink-0 items-start justify-between gap-4 border-b border-[var(--color-gray-light)] px-5 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-burgundy)]">{isCreate ? 'Nuevo plato' : 'Editar plato'}</p>
            <h2 id="menu-item-form-title" className="text-xl font-semibold text-[var(--color-charcoal)]">
              {isCreate ? 'Crear plato' : `Editar ${item?.name ?? ''}`}
            </h2>
          </div>
          <button type="button" aria-label="Cerrar formulario de plato" onClick={closeSafely} className="rounded-lg p-2 text-[var(--color-gray-medium)] transition hover:bg-[var(--color-gray-light)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)]">
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <form noValidate onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5">
            <input type="hidden" {...register('imageUrl')} />
            <div className="space-y-2">
              <label className={labelClass} htmlFor="menu-image-file">Imagen opcional</label>
              <div className="flex flex-col gap-3 rounded-lg border border-[var(--color-gray-light)] bg-[rgba(251,247,242,0.6)] p-3 sm:flex-row sm:items-center">
                <div className="flex h-24 w-24 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[rgba(122,15,46,0.08)] text-[var(--color-burgundy)]">
                  {imagePreviewUrl ? <img src={imagePreviewUrl} alt="Vista previa del plato" className="h-full w-full object-cover" /> : <ImagePlus size={24} aria-hidden="true" />}
                </div>
                <div className="min-w-0 flex-1">
                  <input
                    id="menu-image-file"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    aria-invalid={Boolean(imageError || errors.imageUrl)}
                    aria-describedby={imageError ? 'menu-image-error' : 'menu-image-help'}
                    onChange={handleImageChange}
                    className="block w-full text-sm text-[var(--color-charcoal)] file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--color-burgundy)] file:px-3 file:py-2 file:text-sm file:font-semibold file:text-[var(--color-white)] hover:file:bg-[var(--color-burgundy-dark)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)]"
                  />
                  <p id="menu-image-help" className="mt-2 text-xs text-[var(--color-gray-medium)]">
                    PNG, JPG o WEBP. Máximo 2 MB. {imageFileName ? `Seleccionada: ${imageFileName}` : 'Si no agregas imagen se usará un fallback.'}
                  </p>
                  {(imageError || errors.imageUrl?.message) && <p id="menu-image-error" className="mt-1 text-xs font-medium text-[var(--color-red)]">{imageError || String(errors.imageUrl?.message)}</p>}
                  {imagePreviewUrl && (
                    <button type="button" onClick={removeImage} className="mt-2 text-sm font-semibold text-[var(--color-burgundy)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)]">
                      Quitar imagen
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nombre" id="menu-item-name" error={renderError('name')}>
                <input id="menu-item-name" type="text" aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'name-error' : undefined} className={inputClass} {...register('name')} />
              </Field>
              <Field label="Categoría" id="menu-item-category" error={renderError('categoryId')}>
                <select id="menu-item-category" aria-invalid={Boolean(errors.categoryId)} aria-describedby={errors.categoryId ? 'categoryId-error' : undefined} className={inputClass} {...register('categoryId')}>
                  {activeCategories.map((category) => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </select>
              </Field>
            </div>

            <Field label="Descripción" id="menu-item-description" error={renderError('description')}>
              <textarea id="menu-item-description" aria-invalid={Boolean(errors.description)} aria-describedby={errors.description ? 'description-error' : undefined} className={textareaClass} {...register('description')} />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Precio" id="menu-item-price" error={renderError('price')}>
                <input id="menu-item-price" type="number" min="0" step="0.01" aria-invalid={Boolean(errors.price)} aria-describedby={errors.price ? 'price-error' : undefined} className={inputClass} {...register('price')} />
              </Field>
              <Field label="Tiempo de preparación" id="menu-item-time" error={renderError('preparationTimeMinutes')}>
                <input id="menu-item-time" type="number" min="1" max="180" aria-invalid={Boolean(errors.preparationTimeMinutes)} aria-describedby={errors.preparationTimeMinutes ? 'preparationTimeMinutes-error' : undefined} className={inputClass} {...register('preparationTimeMinutes')} />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Disponibilidad" id="menu-item-availability" error={renderError('availability')}>
                <select id="menu-item-availability" className={inputClass} {...register('availability')}>
                  {availabilityOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
              </Field>
              <Field label="Estado" id="menu-item-status" error={renderError('status')}>
                <select id="menu-item-status" className={inputClass} {...register('status')}>
                  {itemStatusOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
              </Field>
              <div className="flex items-end">
                <label className="flex h-11 w-full items-center gap-2 rounded-lg border border-[var(--color-gray-light)] px-3 text-sm font-medium text-[var(--color-charcoal)]">
                  <input type="checkbox" className="h-4 w-4 rounded border-[var(--color-gray-light)] text-[var(--color-burgundy)] focus:ring-[var(--color-burgundy)]" {...register('featured')} />
                  Destacado
                </label>
              </div>
            </div>

            <CheckboxGroup title="Alérgenos" options={allergenOptions} selected={watchedAllergens} registerName="allergens" register={register} />
            <CheckboxGroup title="Etiquetas alimentarias" options={dietaryTagOptions} selected={watchedTags} registerName="dietaryTags" register={register} />
          </div>

          <div className="flex flex-shrink-0 flex-col-reverse gap-3 border-t border-[var(--color-gray-light)] bg-[var(--color-white)] px-5 py-4 sm:flex-row sm:justify-end">
            <button type="button" onClick={closeSafely} className="rounded-lg border border-[var(--color-gray-light)] px-4 py-2 text-sm font-semibold text-[var(--color-charcoal)] transition hover:bg-[var(--color-gray-light)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)]">
              Cancelar
            </button>
            <button type="submit" disabled={isSubmitting} className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--color-burgundy)] px-4 py-2 text-sm font-semibold text-[var(--color-white)] transition hover:bg-[var(--color-burgundy-dark)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70">
              {isSubmitting && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
              {isCreate ? 'Crear plato' : 'Guardar cambios'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function Field({ label, id, error, children }: { label: string; id: string; error: ReactNode; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <label className={labelClass} htmlFor={id}>{label}</label>
      {children}
      {error}
    </div>
  )
}

function CheckboxGroup({
  title,
  options,
  selected,
  registerName,
  register,
}: {
  title: string
  options: Array<{ value: string; label: string }>
  selected: string[]
  registerName: 'allergens' | 'dietaryTags'
  register: ReturnType<typeof useForm<MenuItemFormValues>>['register']
}) {
  return (
    <fieldset className="rounded-lg border border-[var(--color-gray-light)] p-3">
      <legend className="px-1 text-sm font-medium text-[var(--color-charcoal)]">{title}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((option) => (
          <label key={option.value} className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium ${selected.includes(option.value) ? 'border-[var(--color-burgundy)] bg-[rgba(122,15,46,0.08)] text-[var(--color-burgundy-dark)]' : 'border-[var(--color-gray-light)] text-[var(--color-charcoal)]'}`}>
            <input type="checkbox" value={option.value} className="h-4 w-4 rounded border-[var(--color-gray-light)] text-[var(--color-burgundy)] focus:ring-[var(--color-burgundy)]" {...register(registerName)} />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
