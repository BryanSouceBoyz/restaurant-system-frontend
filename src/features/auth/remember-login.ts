export const rememberedEmailStorageKey = 'restaurant-system-remembered-email'
export const rememberLoginStorageKey = 'restaurant-system-remember-login'

interface RememberedLogin {
  email: string
  rememberMe: boolean
}

const hasLocalStorage = () => typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'

const normalizeRememberedEmail = (email: string) => email.trim().toLowerCase()

export const getRememberedLogin = (): RememberedLogin => {
  if (!hasLocalStorage()) return { email: '', rememberMe: false }

  try {
    const rememberMe = window.localStorage.getItem(rememberLoginStorageKey) === 'true'
    const email = normalizeRememberedEmail(window.localStorage.getItem(rememberedEmailStorageKey) ?? '')

    if (!rememberMe || !email) return { email: '', rememberMe: false }

    return { email, rememberMe: true }
  } catch {
    return { email: '', rememberMe: false }
  }
}

export const saveRememberedLogin = (email: string) => {
  if (!hasLocalStorage()) return

  const normalizedEmail = normalizeRememberedEmail(email)
  if (!normalizedEmail) {
    clearRememberedLogin()
    return
  }

  try {
    window.localStorage.setItem(rememberedEmailStorageKey, normalizedEmail)
    window.localStorage.setItem(rememberLoginStorageKey, 'true')
  } catch {
    // Ignore storage failures; login must not depend on optional remembered email.
  }
}

export const clearRememberedLogin = () => {
  if (!hasLocalStorage()) return

  try {
    window.localStorage.removeItem(rememberedEmailStorageKey)
    window.localStorage.removeItem(rememberLoginStorageKey)
  } catch {
    // Ignore storage failures; this helper never stores credentials.
  }
}
