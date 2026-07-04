/* global clearInterval, console, document, fetch, process, setInterval, window */
import { execFile, spawn } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
import net from 'node:net'
import path from 'node:path'
import { promisify } from 'node:util'
import { chromium } from 'playwright'

const execFileAsync = promisify(execFile)
const host = '127.0.0.1'
const port = 5173
const appUrl = `http://${host}:${port}`
const readyTimeoutMs = 30_000
const runId = Date.now()
const areaName = `Salon Playwright ${runId}`
const tableCode = `PW-${String(runId).slice(-5)}`
const screenshotDir = path.join(process.cwd(), 'artifacts', 'tables')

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
  const viteProcess = spawn(command, args, {
    cwd: process.cwd(),
    env: getProcessEnv(),
    stdio: ['ignore', 'pipe', 'pipe'],
  })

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

const describeRequest = (request, failureText) => [
  request.method(),
  request.resourceType(),
  request.isNavigationRequest() ? 'navigation' : 'subresource',
  request.url(),
  failureText,
].join(' ')

const assertNoRuntimeFailures = async (page, failures) => {
  const unhandledRejections = await page.evaluate(() => window.__restaurantSystemUnhandledRejections ?? [])
  const allFailures = [
    ...failures.pageErrors.map((entry) => `pageerror: ${entry}`),
    ...failures.requestFailures.map((entry) => `requestfailed: ${entry}`),
    ...failures.consoleErrors.map((entry) => `console.error: ${entry}`),
    ...unhandledRejections.map((entry) => `unhandledrejection: ${entry}`),
  ]

  if (allFailures.length > 0) {
    throw new Error(`Tables verification found runtime failures:\n${allFailures.join('\n')}`)
  }
}

const fillLogin = async (page, email, password) => {
  await page.locator('#email').fill(email)
  await page.locator('#password').fill(password)
  await page.getByRole('button', { name: /^entrar$/i }).click()
}

const setSessionRole = async (page, role) => {
  await page.goto(`${appUrl}/login`, { waitUntil: 'domcontentloaded' })
  await page.evaluate((selectedRole) => {
    window.localStorage.setItem('restaurant-system-session', JSON.stringify({
      state: {
        session: {
          accessToken: `verify-token-${selectedRole}`,
          rememberMe: false,
          user: {
            id: `verify-${selectedRole}`,
            fullName: `Verify ${selectedRole}`,
            email: `${selectedRole}@verify.restaurant.system`,
            role: selectedRole,
          },
        },
      },
      version: 0,
    }))
  }, role)
}

const waitForTablesPage = async (page) => {
  await page.getByRole('heading', { name: /gesti.n de mesas/i }).waitFor()
  await page.getByLabel(/mesa m-01/i).waitFor()
}

const ensureNoHorizontalOverflow = async (page) => {
  const hasOverflow = await page.evaluate(() => (
    document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
  ))

  if (hasOverflow) {
    throw new Error(`Horizontal overflow detected at ${page.viewportSize()?.width ?? 'unknown'}px viewport.`)
  }
}

const captureResponsiveScreenshots = async (page) => {
  await mkdir(screenshotDir, { recursive: true })
  const viewports = [
    { name: '1920x1080', width: 1920, height: 1080 },
    { name: '1366x768', width: 1366, height: 768 },
    { name: '1024x768', width: 1024, height: 768 },
    { name: '390x844', width: 390, height: 844 },
  ]
  const screenshots = []

  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height })
    await page.goto(`${appUrl}/mesas`, { waitUntil: 'networkidle' })
    await waitForTablesPage(page)
    await ensureNoHorizontalOverflow(page)
    const screenshotPath = path.join(screenshotDir, `mesas-${viewport.name}.png`)
    await page.screenshot({ path: screenshotPath, fullPage: true })
    screenshots.push(screenshotPath)
  }

  return screenshots
}

const verifyRoleAccess = async (page) => {
  const allowedRoles = ['admin', 'manager', 'receptionist', 'waiter']
  const deniedRoles = ['cook', 'cashier']

  for (const role of allowedRoles) {
    await setSessionRole(page, role)
    await page.goto(`${appUrl}/mesas`, { waitUntil: 'networkidle' })
    await waitForTablesPage(page)
  }

  for (const role of deniedRoles) {
    await setSessionRole(page, role)
    await page.goto(`${appUrl}/mesas`, { waitUntil: 'networkidle' })
    await page.getByRole('heading', { name: /acceso denegado/i }).waitFor()
  }
}

const verifyTablesFlow = async (page) => {
  await page.goto(`${appUrl}/login`, { waitUntil: 'networkidle' })
  await fillLogin(page, 'admin@restaurant.system', 'Admin123!')
  await page.waitForURL(/\/dashboard$/u)
  await page.goto(`${appUrl}/mesas`, { waitUntil: 'networkidle' })
  await waitForTablesPage(page)

  await page.getByRole('button', { name: /administrar .reas/i }).click()
  const areasDialog = page.getByRole('dialog', { name: /administrar .reas/i })
  await areasDialog.waitFor()
  await areasDialog.getByLabel(/^nombre$/i).fill(areaName)
  await areasDialog.getByLabel(/descripci.n/i).fill('Área temporal de verificación Playwright')
  await areasDialog.getByRole('button', { name: /crear .rea/i }).click()
  await page.getByText(/.rea creada correctamente/i).waitFor()
  await areasDialog.getByRole('button', { name: /cerrar administraci.n de .reas/i }).click()
  await areasDialog.waitFor({ state: 'detached' })

  await page.getByRole('button', { name: /nueva mesa/i }).click()
  const tableDialog = page.getByRole('dialog', { name: /crear mesa/i })
  await tableDialog.waitFor()
  await tableDialog.getByLabel(/c.digo/i).fill(tableCode)
  await tableDialog.getByLabel(/nombre opcional/i).fill('Mesa verificación')
  await tableDialog.getByLabel(/^.rea$/i).selectOption({ label: areaName })
  await tableDialog.getByLabel(/capacidad/i).fill('4')
  await tableDialog.getByRole('button', { name: /crear mesa/i }).click()
  await page.getByText(/mesa creada correctamente/i).waitFor()
  await tableDialog.waitFor({ state: 'detached' })

  await page.getByRole('button', { name: new RegExp(`Reservar ${tableCode}`, 'iu') }).click()
  const reserveDialog = page.getByRole('dialog', { name: new RegExp(`Reservar ${tableCode}`, 'iu') })
  await reserveDialog.waitFor()
  await reserveDialog.getByLabel(/nombre del cliente/i).fill('Cliente Playwright')
  await reserveDialog.getByLabel(/tel.fono/i).fill('+1 809 555 0800')
  await reserveDialog.getByRole('button', { name: /registrar reserva/i }).click()
  await page.getByText(/reserva registrada correctamente/i).waitFor()
  await reserveDialog.waitFor({ state: 'detached' })

  await page.getByRole('button', { name: new RegExp(`Sentar clientes ${tableCode}`, 'iu') }).click()
  const occupyDialog = page.getByRole('dialog', { name: new RegExp(`Sentar clientes en ${tableCode}`, 'iu') })
  await occupyDialog.waitFor()
  await occupyDialog.getByLabel(/cantidad de personas/i).fill('3')
  await occupyDialog.getByRole('button', { name: /ocupar mesa/i }).click()
  await page.getByText(/mesa ocupada correctamente/i).waitFor()
  await occupyDialog.waitFor({ state: 'detached' })

  await page.getByRole('button', { name: new RegExp(`Asignar mesero ${tableCode}`, 'iu') }).click()
  const waiterDialog = page.getByRole('dialog', { name: new RegExp(`Asignar mesero a ${tableCode}`, 'iu') })
  await waiterDialog.waitFor()
  await waiterDialog.getByLabel(/^mesero$/i).selectOption('waiter-2')
  await waiterDialog.getByRole('button', { name: /guardar asignaci.n/i }).click()
  await page.getByText(/mesero asignado correctamente/i).waitFor()
  await waiterDialog.waitFor({ state: 'detached' })

  await page.getByRole('button', { name: new RegExp(`Enviar a limpieza ${tableCode}`, 'iu') }).click()
  let confirmDialog = page.getByRole('alertdialog')
  await confirmDialog.waitFor()
  await confirmDialog.getByRole('button', { name: /enviar a limpieza/i }).click()
  await page.getByText(/mesa enviada a limpieza/i).waitFor()

  await page.getByRole('button', { name: new RegExp(`Finalizar limpieza ${tableCode}`, 'iu') }).click()
  await page.getByText(/mesa disponible nuevamente/i).waitFor()

  await page.getByRole('button', { name: new RegExp(`Marcar fuera de servicio ${tableCode}`, 'iu') }).click()
  confirmDialog = page.getByRole('alertdialog')
  await confirmDialog.waitFor()
  await confirmDialog.getByRole('button', { name: /marcar fuera de servicio/i }).click()
  await page.getByText(/mesa marcada fuera de servicio/i).waitFor()

  await page.getByRole('button', { name: new RegExp(`Reactivar ${tableCode}`, 'iu') }).click()
  await page.getByText(/mesa reactivada correctamente/i).waitFor()
}

let viteProcess
let browser

try {
  viteProcess = await startVite()
  browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 } })
  const page = await context.newPage()
  const failures = {
    pageErrors: [],
    requestFailures: [],
    consoleErrors: [],
  }

  page.on('pageerror', (error) => {
    failures.pageErrors.push(error.stack ?? error.message)
  })

  page.on('requestfailed', (request) => {
    const failureText = request.failure()?.errorText ?? ''
    if (failureText === 'net::ERR_ABORTED') return
    failures.requestFailures.push(describeRequest(request, failureText))
  })

  page.on('console', (message) => {
    if (message.type() === 'error') {
      failures.consoleErrors.push(message.text())
    }
  })

  await page.addInitScript(() => {
    window.__restaurantSystemUnhandledRejections = []
    window.addEventListener('unhandledrejection', (event) => {
      window.__restaurantSystemUnhandledRejections.push(String(event.reason?.stack ?? event.reason ?? 'unknown'))
    })
  })

  await verifyTablesFlow(page)
  await verifyRoleAccess(page)
  await setSessionRole(page, 'admin')
  const screenshots = await captureResponsiveScreenshots(page)
  await assertNoRuntimeFailures(page, failures)

  console.log(JSON.stringify({
    ok: true,
    appUrl,
    checked: [
      'login',
      '/mesas access',
      'create area',
      'create table',
      'reserve table',
      'occupy table',
      'assign waiter',
      'cleaning flow',
      'out-of-service flow',
      'role permissions',
      'responsive viewports',
    ],
    screenshots,
    pageErrors: 0,
    requestFailures: 0,
    consoleErrors: 0,
    unhandledRejections: 0,
  }, null, 2))
} finally {
  if (browser) await browser.close()
  if (viteProcess) await stopVite(viteProcess)
}
