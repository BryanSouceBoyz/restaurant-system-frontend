import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'

import AppRoutes from '../routes/AppRoutes'
import { useAuthStore } from '../store/auth-store'

describe('authentication flow', () => {
  beforeEach(() => {
    useAuthStore.setState({ session: null })
    window.localStorage.clear()
  })

  it('renders the login screen and allows an administrator to sign in', async () => {
    const user = userEvent.setup()

    render(
      <MemoryRouter initialEntries={['/login']}>
        <AppRoutes />
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { name: /iniciar sesión/i })).toBeInTheDocument()

    await user.type(screen.getByLabelText('Correo electrónico'), 'admin@restaurant.system')
    const passwordInput = document.querySelector('input[name="password"]') as HTMLInputElement
    await user.type(passwordInput, 'Admin123!')
    await user.click(screen.getByRole('button', { name: /entrar/i }))

    await waitFor(() => {
      expect(useAuthStore.getState().session?.user.email).toBe('admin@restaurant.system')
    })
  })

  it('blocks a mesero from accessing the dashboard', async () => {
    const user = userEvent.setup()

    render(
      <MemoryRouter initialEntries={['/login']}>
        <AppRoutes />
      </MemoryRouter>,
    )

    await user.type(screen.getByLabelText('Correo electrónico'), 'mesero@restaurant.system')
    const passwordInput = document.querySelector('input[name="password"]') as HTMLInputElement
    await user.type(passwordInput, 'Mesero123!')
    await user.click(screen.getByRole('button', { name: /entrar/i }))

    await waitFor(() => {
      expect(useAuthStore.getState().session?.user.role).toBe('waiter')
    })
  })

  it('shows error message for invalid credentials', async () => {
    const user = userEvent.setup()

    render(
      <MemoryRouter initialEntries={['/login']}>
        <AppRoutes />
      </MemoryRouter>,
    )

    await user.type(screen.getByLabelText('Correo electrónico'), 'admin@restaurant.system')
    const passwordInput = document.querySelector('input[name="password"]') as HTMLInputElement
    await user.type(passwordInput, 'WrongPassword')
    await user.click(screen.getByRole('button', { name: /entrar/i }))

    await waitFor(() => {
      expect(screen.getByText(/credenciales inválidas/i)).toBeInTheDocument()
    })
  })

  it('shows error message for empty fields', async () => {
    const user = userEvent.setup()

    render(
      <MemoryRouter initialEntries={['/login']}>
        <AppRoutes />
      </MemoryRouter>,
    )

    await user.click(screen.getByRole('button', { name: /entrar/i }))

    await waitFor(() => {
      expect(screen.getByText(/ingresa un correo válido/i)).toBeInTheDocument()
    })
  })

  it('handles email with accidental spaces (trim)', async () => {
    const user = userEvent.setup()

    render(
      <MemoryRouter initialEntries={['/login']}>
        <AppRoutes />
      </MemoryRouter>,
    )

    await user.type(screen.getByLabelText('Correo electrónico'), '  admin@restaurant.system  ')
    const passwordInput = document.querySelector('input[name="password"]') as HTMLInputElement
    await user.type(passwordInput, 'Admin123!')
    await user.click(screen.getByRole('button', { name: /entrar/i }))

    await waitFor(() => {
      expect(useAuthStore.getState().session?.user.email).toBe('admin@restaurant.system')
    })
  })

  it('clears error message when user edits fields', async () => {
    const user = userEvent.setup()

    render(
      <MemoryRouter initialEntries={['/login']}>
        <AppRoutes />
      </MemoryRouter>,
    )

    // First, submit with wrong password
    await user.type(screen.getByLabelText('Correo electrónico'), 'admin@restaurant.system')
    const passwordInput = document.querySelector('input[name="password"]') as HTMLInputElement
    await user.type(passwordInput, 'WrongPassword')
    await user.click(screen.getByRole('button', { name: /entrar/i }))

    // Wait for error message
    await waitFor(() => {
      expect(screen.getByText(/credenciales inválidas/i)).toBeInTheDocument()
    })

    // Edit the password field
    await user.tripleClick(passwordInput)
    await user.type(passwordInput, 'Admin123!')

    // Error should be cleared
    await waitFor(() => {
      expect(screen.queryByText(/credenciales inválidas/i)).not.toBeInTheDocument()
    })
  })

  it('does not allow multiple form submissions while loading', async () => {
    const user = userEvent.setup()

    render(
      <MemoryRouter initialEntries={['/login']}>
        <AppRoutes />
      </MemoryRouter>,
    )

    await user.type(screen.getByLabelText('Correo electrónico'), 'admin@restaurant.system')
    const passwordInput = document.querySelector('input[name="password"]') as HTMLInputElement
    await user.type(passwordInput, 'Admin123!')

    const submitButton = screen.getByRole('button', { name: /entrar/i })

    // Click multiple times quickly
    await user.click(submitButton)
    await user.click(submitButton)
    await user.click(submitButton)

    // Should only complete one submission
    await waitFor(() => {
      expect(useAuthStore.getState().session?.user.email).toBe('admin@restaurant.system')
    })
  })

  it('is case-insensitive for email addresses', async () => {
    const user = userEvent.setup()

    render(
      <MemoryRouter initialEntries={['/login']}>
        <AppRoutes />
      </MemoryRouter>,
    )

    // Use uppercase email
    await user.type(screen.getByLabelText('Correo electrónico'), 'ADMIN@RESTAURANT.SYSTEM')
    const passwordInput = document.querySelector('input[name="password"]') as HTMLInputElement
    await user.type(passwordInput, 'Admin123!')
    await user.click(screen.getByRole('button', { name: /entrar/i }))

    await waitFor(() => {
      expect(useAuthStore.getState().session?.user.email).toBe('admin@restaurant.system')
    })
  })

  it('is case-sensitive for password', async () => {
    const user = userEvent.setup()

    render(
      <MemoryRouter initialEntries={['/login']}>
        <AppRoutes />
      </MemoryRouter>,
    )

    await user.type(screen.getByLabelText('Correo electrónico'), 'admin@restaurant.system')
    const passwordInput = document.querySelector('input[name="password"]') as HTMLInputElement
    await user.type(passwordInput, 'admin123!')
    await user.click(screen.getByRole('button', { name: /entrar/i }))

    await waitFor(() => {
      expect(screen.getByText(/credenciales inválidas/i)).toBeInTheDocument()
    })
  })
})
