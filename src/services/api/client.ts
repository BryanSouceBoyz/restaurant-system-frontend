import axios from 'axios'

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 8000,
  headers: {
    'Content-Type': 'application/json',
  },
})

apiClient.interceptors.request.use((config) => {
  const session = window.localStorage.getItem('restaurant-system-session')
  if (session) {
    const parsed = JSON.parse(session) as { state?: { session?: { accessToken?: string } } }
    const token = parsed.state?.session?.accessToken
    if (token) {
      config.headers.set('Authorization', `Bearer ${token}`)
    }
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error)) {
      if (error.response?.status === 401) {
        window.dispatchEvent(new Event('auth:expired'))
      }

      if (import.meta.env.DEV && (!error.response || error.response.status >= 500)) {
        const method = error.config?.method?.toUpperCase() ?? 'UNKNOWN'
        const endpoint = `${error.config?.baseURL ?? ''}${error.config?.url ?? ''}`
        const status = error.response?.status ?? 'NETWORK_ERROR'
        const data = error.response?.data
        const message =
          typeof data === 'object' && data !== null && 'message' in data && typeof data.message === 'string'
            ? data.message
            : error.message

        console.error('[apiClient] Request failed', {
          method,
          endpoint,
          status,
          message,
        })
      }
    }

    return Promise.reject(error)
  },
)
