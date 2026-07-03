/* global console, fetch, process, setInterval, clearInterval, window */
import { execFile, spawn } from 'node:child_process'
import net from 'node:net'
import { promisify } from 'node:util'
import { chromium } from 'playwright'

const execFileAsync = promisify(execFile)
const host = '127.0.0.1'
const port = 5173
const appUrl = `http://${host}:${port}`
const blockedEmail = `blocked.navigation.${Date.now()}@restaurant.system`
const readyTimeoutMs = 30_000

const getProcessEnv = () => ({
  ...Object.fromEntries(
    Object
      .entries(process.env)
      .filter(([key, value]) => value !== undefined && !key.startsWith('=')),
  ),
  BROWSER: 'none',
})

const getViteCommand = () => {
  if (process.platform === 'win32') {
    return {
      command: 'cmd.exe',
      args: ['/d', '/s', '/c', `npm.cmd run dev -- --host ${host} --port ${port} --strictPort`],
    }
  }

  return {
    command: 'npm',
    args: ['run', 'dev', '--', '--host', host, '--port', String(port), '--strictPort'],
  }
}

const isPortAvailable = () => (
  new Promise((resolve) => {
    const server = net.createServer()

    server.once('error', () => resolve(false))
    server.once('listening', () => {
      server.close(() => resolve(true))
    })
    server.listen(port, host)
  })
)

const getPortOwner = async () => {
  if (process.platform === 'win32') {
    try {
      const { stdout } = await execFileAsync('netstat', ['-ano', '-p', 'tcp'])
      const line = stdout
        .split(/\r?\n/u)
        .find((entry) => entry.includes(`${host}:${port}`) && /LISTENING/iu.test(entry))
      const pid = line?.trim().split(/\s+/u).at(-1)

      return pid ? `PID ${pid}` : 'PID desconocido'
    } catch {
      return 'PID desconocido'
    }
  }

  try {
    const { stdout } = await execFileAsync('lsof', ['-nP', `-iTCP:${port}`, '-sTCP:LISTEN'])
    const line = stdout.split(/\r?\n/u).find((entry) => entry.includes(`:${port}`))
    const parts = line?.trim().split(/\s+/u)

    return parts?.[1] ? `PID ${parts[1]}` : 'PID desconocido'
  } catch {
    return 'PID desconocido'
  }
}

const waitForVite = async (viteProcess, output) => {
  const startedAt = Date.now()

  return await new Promise((resolve, reject) => {
    const timer = setInterval(async () => {
      if (Date.now() - startedAt > readyTimeoutMs) {
        clearInterval(timer)
        reject(new Error(`Vite did not become ready on ${appUrl}.\n${output.join('')}`))
        return
      }

      if (viteProcess.exitCode !== null) {
        clearInterval(timer)
        reject(new Error(`Vite exited before serving ${appUrl}.\n${output.join('')}`))
        return
      }

      try {
        const response = await fetch(`${appUrl}/login`, { cache: 'no-store' })
        if (response.ok) {
          clearInterval(timer)
          resolve()
        }
      } catch {
        // Vite is still starting.
      }
    }, 250)
  })
}

const startVite = async () => {
  if (!(await isPortAvailable())) {
    const owner = await getPortOwner()
    throw new Error(`Port 5173 is occupied (${owner}). Stop that process and retry.`)
  }

  const output = []
  const { command, args } = getViteCommand()
  const viteProcess = spawn(
    command,
    args,
    {
      cwd: process.cwd(),
      env: getProcessEnv(),
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  )

  viteProcess.stdout.on('data', (chunk) => output.push(chunk.toString()))
  viteProcess.stderr.on('data', (chunk) => output.push(chunk.toString()))

  await waitForVite(viteProcess, output)

  return viteProcess
}

const stopVite = async (viteProcess) => {
  if (!viteProcess || viteProcess.exitCode !== null) return

  if (process.platform === 'win32') {
    await execFileAsync('taskkill', ['/pid', String(viteProcess.pid), '/T', '/F']).catch(() => {})
    return
  }

  viteProcess.kill('SIGTERM')
}

const expectedConsoleNoise = (text) => (
  /Failed to load resource: the server responded with a status of 401 \(Unauthorized\)/u.test(text) ||
  /Failed to load resource: the server responded with a status of 403 \(Forbidden\)/u.test(text)
)

const describeRequest = (request, failureText, cdpRequest) => {
  const initiator = cdpRequest?.initiator?.type
    ? ` initiator=${cdpRequest.initiator.type}`
    : ' initiator=unknown'

  return [
    request.method(),
    request.resourceType(),
    request.isNavigationRequest() ? 'navigation' : 'subresource',
    request.url(),
    failureText,
    initiator,
  ].join(' ')
}

const assertNoRuntimeFailures = async (page, failures) => {
  const unhandledRejections = await page.evaluate(() => window.__restaurantSystemUnhandledRejections ?? [])
  const cdpFailures = failures.cdpLoadingFailures.map((entry) => (
    `cdp-loadingfailed: ${entry.type ?? 'unknown'} ${entry.errorText ?? 'unknown'} requestId=${entry.requestId}`
  ))
  const allFailures = [
    ...failures.pageErrors.map((entry) => `pageerror: ${entry}`),
    ...failures.requestFailures.map((entry) => `requestfailed: ${entry}`),
    ...cdpFailures,
    ...failures.consoleErrors.map((entry) => `console.error: ${entry}`),
    ...unhandledRejections.map((entry) => `unhandledrejection: ${entry}`),
  ]

  if (allFailures.length > 0) {
    throw new Error(`Navigation verification found runtime failures:\n${allFailures.join('\n')}`)
  }
}

const fillLogin = async (page, email, password) => {
  await page.locator('#email').fill(email)
  await page.locator('#password').fill(password)
  await page.getByRole('button', { name: /^entrar$/i }).click()
}

const ensureLoginReady = async (page) => {
  await page.getByRole('heading', { name: /iniciar sesi.n/i }).waitFor()
  await page.getByRole('button', { name: /recuperar contrase.a/i }).waitFor()
}

const createBlockedUser = async (page) => {
  const result = await page.evaluate(async (email) => {
    const response = await fetch('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        firstName: 'Blocked',
        lastName: 'Navigation',
        email,
        phone: '+1 809 555 0880',
        role: 'manager',
        status: 'blocked',
        temporaryPassword: 'Temporal123',
      }),
    })

    return {
      status: response.status,
      body: await response.json(),
    }
  }, blockedEmail)

  if (result.status !== 201 && result.status !== 409) {
    throw new Error(`Unable to prepare blocked user. Status: ${result.status}`)
  }
}

const openAndCloseRecovery = async (page) => {
  await page.getByRole('button', { name: /recuperar contrase.a/i }).click()
  const dialog = page.getByRole('dialog', { name: /recuperar contrase.a/i })
  await dialog.waitFor()
  await dialog.getByRole('button', { name: /cerrar recuperaci.n de contrase.a/i }).click()
  await dialog.waitFor({ state: 'detached' })
}

let viteProcess
let browser

try {
  viteProcess = await startVite()
  browser = await chromium.launch({ headless: true })
  const context = await browser.newContext()
  const page = await context.newPage()
  const cdp = await context.newCDPSession(page)
  const cdpRequestsByUrl = new Map()
  const failures = {
    pageErrors: [],
    requestFailures: [],
    cdpLoadingFailures: [],
    consoleErrors: [],
  }

  await cdp.send('Network.enable')
  cdp.on('Network.requestWillBeSent', (event) => {
    cdpRequestsByUrl.set(`${event.request.method} ${event.request.url}`, event)
  })
  cdp.on('Network.loadingFailed', (event) => {
    if (event.canceled && event.errorText === 'net::ERR_ABORTED') return
    failures.cdpLoadingFailures.push(event)
  })

  page.on('pageerror', (error) => {
    failures.pageErrors.push(error.stack ?? error.message)
  })

  page.on('requestfailed', (request) => {
    const cdpRequest = cdpRequestsByUrl.get(`${request.method()} ${request.url()}`)
    const failureText = request.failure()?.errorText ?? ''

    failures.requestFailures.push(describeRequest(request, failureText, cdpRequest))
  })

  page.on('console', (message) => {
    if (message.type() !== 'error') return

    const text = message.text()
    if (!expectedConsoleNoise(text)) {
      failures.consoleErrors.push(text)
    }
  })

  await page.addInitScript(() => {
    window.__restaurantSystemUnhandledRejections = []
    window.addEventListener('unhandledrejection', (event) => {
      window.__restaurantSystemUnhandledRejections.push(String(event.reason?.stack ?? event.reason ?? 'unknown'))
    })
  })

  const directResponse = await page.goto(`${appUrl}/login`, { waitUntil: 'networkidle' })
  if (!directResponse?.ok()) {
    throw new Error(`Direct /login navigation failed with status ${directResponse?.status() ?? 'unknown'}`)
  }
  await ensureLoginReady(page)

  const workerSource = await page.evaluate(async () => {
    const response = await fetch('/mockServiceWorker.js', { cache: 'no-store' })
    return await response.text()
  })

  if (!workerSource.includes("PACKAGE_VERSION = '2.14.6'")) {
    throw new Error('mockServiceWorker.js does not match MSW 2.14.6')
  }

  const firstReloadResponse = await page.reload({ waitUntil: 'networkidle' })
  if (!firstReloadResponse?.ok()) {
    throw new Error(`Reload /login failed with status ${firstReloadResponse?.status() ?? 'unknown'}`)
  }
  await ensureLoginReady(page)
  await openAndCloseRecovery(page)

  await fillLogin(page, 'admin@restaurant.system', 'Admin123!')
  await page.waitForURL(/\/dashboard$/u)
  await page.waitForLoadState('networkidle')
  await page.getByRole('button', { name: /cerrar sesion/i }).first().click()
  await page.waitForURL(/\/login$/u)
  await page.waitForLoadState('networkidle')
  await ensureLoginReady(page)

  const secondReloadResponse = await page.reload({ waitUntil: 'networkidle' })
  if (!secondReloadResponse?.ok()) {
    throw new Error(`Reload after logout failed with status ${secondReloadResponse?.status() ?? 'unknown'}`)
  }
  await ensureLoginReady(page)

  await fillLogin(page, 'admin@restaurant.system', 'WrongPassword')
  await page.getByText(/correo o contrase.a incorrectos/i).waitFor()

  await createBlockedUser(page)
  await fillLogin(page, blockedEmail, 'Temporal123')
  await page.getByText(/tu cuenta est. bloqueada/i).waitFor()

  await assertNoRuntimeFailures(page, failures)

  console.log(JSON.stringify({
    ok: true,
    appUrl,
    checked: [
      'direct /login',
      'reload /login',
      'password recovery open/close',
      'successful login',
      'logout to /login',
      'reload after logout',
      '401 login',
      '403 login',
    ],
    pageErrors: 0,
    requestFailures: 0,
    cdpLoadingFailures: 0,
    consoleErrors: 0,
    unhandledRejections: 0,
  }, null, 2))
} finally {
  if (browser) await browser.close()
  if (viteProcess) await stopVite(viteProcess)
}
