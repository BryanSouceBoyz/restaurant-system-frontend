import { z } from 'zod'

export const passwordRequirementsText = 'Mínimo 8 caracteres, con mayúscula, minúscula y número.'
export const passwordComplexityRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/

export const newPasswordSchema = z
  .string()
  .min(8, 'La contraseña debe tener al menos 8 caracteres.')
  .regex(passwordComplexityRegex, 'Incluye mayúscula, minúscula y número.')

export const temporaryPasswordSchema = z
  .string()
  .min(8, 'La contraseña temporal debe tener al menos 8 caracteres.')
  .regex(passwordComplexityRegex, 'Incluye mayúscula, minúscula y número.')
