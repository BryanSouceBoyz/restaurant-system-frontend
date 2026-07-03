import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { enableMocking } from './mocks/enable-mocking'

void enableMocking().catch((error: unknown) => {
  if (import.meta.env.DEV) {
    console.error('[MSW] No se pudo iniciar la API simulada.', error)
  }
}).then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})
