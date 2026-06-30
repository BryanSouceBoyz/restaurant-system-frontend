import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AuthSession, AuthUser } from '../types/auth'

interface AuthState {
  session: AuthSession | null
  login: (session: AuthSession) => void
  logout: () => void
  setUser: (user: AuthUser) => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      session: null,
      login: (session) => set({ session }),
      logout: () => set({ session: null }),
      setUser: (user) =>
        set((state) => ({
          session: state.session ? { ...state.session, user } : state.session,
        })),
    }),
    {
      name: 'restaurant-system-session',
      partialize: (state) => ({ session: state.session }),
    },
  ),
)
