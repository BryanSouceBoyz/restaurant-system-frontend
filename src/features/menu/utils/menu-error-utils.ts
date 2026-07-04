import { isAxiosError } from 'axios'

const fallbackMessage = 'No se pudo completar la operación.'

const httpFallbackMessages: Record<number, string> = {
  400: 'La solicitud enviada no es válida.',
  404: 'El registro solicitado no existe.',
  409: 'La operación no puede completarse por una regla de negocio.',
  500: 'El servicio mock no pudo completar la operación.',
}

export const getMenuErrorMessage = (error: unknown) => {
  if (isAxiosError<{ message?: unknown }>(error)) {
    const responseMessage = error.response?.data?.message
    if (typeof responseMessage === 'string' && responseMessage.trim()) return responseMessage

    if (error.response?.status) {
      return httpFallbackMessages[error.response.status] ?? `${fallbackMessage} Código HTTP ${error.response.status}.`
    }

    if (error.code === 'ECONNABORTED') {
      return 'La solicitud tardó demasiado. Inténtalo nuevamente.'
    }

    return error.message || fallbackMessage
  }

  if (error instanceof Error && error.message.trim()) return error.message

  return fallbackMessage
}
