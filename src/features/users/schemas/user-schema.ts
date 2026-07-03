import { z } from 'zod'
import { USER_ROLES, USER_STATUSES } from '../types/user-types'
import { temporaryPasswordSchema } from '../../auth/password-schema'

const phoneRegex = /^(\+?1\s?)?(\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?\d{4}$|^\+\d{8,15}$/

const baseUserShape = {
  photoUrl: z.string().optional(),
  firstName: z.string().trim().min(2, 'Ingresa los nombres.'),
  lastName: z.string().trim().min(2, 'Ingresa los apellidos.'),
  email: z.string().trim().min(1, 'Ingresa el correo electrónico.').email('Ingresa un correo válido.'),
  phone: z.string().trim().regex(phoneRegex, 'Ingresa un teléfono dominicano o internacional válido.'),
  role: z.enum(USER_ROLES, { message: 'Selecciona un rol.' }),
  status: z.enum(USER_STATUSES, { message: 'Selecciona un estado.' }),
}

const addDuplicateEmailValidation = (
  email: string,
  existingEmails: string[],
  currentEmail?: string,
) => {
  const normalizedEmail = email.trim().toLowerCase()
  const normalizedCurrentEmail = currentEmail?.trim().toLowerCase()

  return !existingEmails.some((entry) => {
    const normalizedEntry = entry.trim().toLowerCase()
    return normalizedEntry === normalizedEmail && normalizedEntry !== normalizedCurrentEmail
  })
}

export const buildCreateUserSchema = (existingEmails: string[]) =>
  z
    .object({
      ...baseUserShape,
      temporaryPassword: temporaryPasswordSchema,
      confirmPassword: z.string().min(1, 'Confirma la contraseña temporal.'),
    })
    .superRefine((data, context) => {
      if (!addDuplicateEmailValidation(data.email, existingEmails)) {
        context.addIssue({ code: 'custom', message: 'Este correo ya está registrado.', path: ['email'] })
      }

      if (data.temporaryPassword !== data.confirmPassword) {
        context.addIssue({ code: 'custom', message: 'Las contraseñas no coinciden.', path: ['confirmPassword'] })
      }
    })

export const buildEditUserSchema = (existingEmails: string[], currentEmail?: string) =>
  z.object(baseUserShape).superRefine((data, context) => {
    if (!addDuplicateEmailValidation(data.email, existingEmails, currentEmail)) {
      context.addIssue({ code: 'custom', message: 'Este correo ya está registrado.', path: ['email'] })
    }
  })

export interface UserFormValues {
  photoUrl?: string
  firstName: string
  lastName: string
  email: string
  phone: string
  role: (typeof USER_ROLES)[number]
  status: (typeof USER_STATUSES)[number]
  temporaryPassword?: string
  confirmPassword?: string
}
