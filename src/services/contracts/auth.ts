// Contratos mock provisionales hasta recibir Swagger/OpenAPI del backend.
export const AUTH_ENDPOINTS = {
  login: '/auth/login',
  forgotPassword: '/auth/forgot-password',
  verifyResetCode: '/auth/verify-reset-code',
  resetPassword: '/auth/reset-password',
} as const

export const PASSWORD_RESET_MESSAGES = {
  genericRequest: 'Si el correo está registrado, recibirás un código para restablecer tu contraseña.',
  success: 'Contraseña actualizada correctamente. Ya puedes iniciar sesión.',
  invalidCode: 'El código ingresado no es válido.',
  expiredCode: 'El código ha expirado. Solicita uno nuevo.',
  tooManyAttempts: 'El código fue invalidado por demasiados intentos. Solicita uno nuevo.',
  invalidToken: 'La solicitud de recuperación ya no es válida. Inicia el proceso nuevamente.',
  mismatch: 'Las contraseñas no coinciden.',
  technical: 'No pudimos completar la recuperación. Inténtalo nuevamente.',
} as const
