declare global {
  interface Window {
    __restaurantSystemMswStartPromise?: Promise<boolean>
  }
}

const mockWorkerPath = '/mockServiceWorker.js'

export async function enableMocking() {
  const useMockApi = import.meta.env.VITE_USE_MOCK_API ?? 'true'

  if (!import.meta.env.DEV || useMockApi === 'false') {
    return false
  }

  if (window.__restaurantSystemMswStartPromise) {
    return await window.__restaurantSystemMswStartPromise
  }

  const { worker } = await import('./browser')

  window.__restaurantSystemMswStartPromise = (async () => {
    await worker.start({
      serviceWorker: {
        url: mockWorkerPath,
      },
      onUnhandledRequest(request, print) {
        const url = new URL(request.url)
        const isSameOriginApi = url.origin === window.location.origin && url.pathname.startsWith('/api')

        if (isSameOriginApi) {
          print.warning()
        }
      },
    })

    return true
  })()

  try {
    return await window.__restaurantSystemMswStartPromise
  } catch (error) {
    window.__restaurantSystemMswStartPromise = undefined
    throw error
  }
}
