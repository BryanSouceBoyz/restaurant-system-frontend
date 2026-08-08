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
const screenshotDir = path.join(process.cwd(), 'artifacts', 'orders')

const getProcessEnv = () => ({
  ...Object.fromEntries(Object.entries(process.env).filter(([key, value]) => value !== undefined && !key.startsWith('='))),
  BROWSER: 'none',
})

const getViteCommand = () => process.platform === 'win32'
  ? { command: 'cmd.exe', args: ['/d', '/s', '/c', `npm.cmd run dev -- --host ${host} --port ${port} --strictPort`] }
  : { command: 'npm', args: ['run', 'dev', '--', '--host', host, '--port', String(port), '--strictPort'] }

const isPortAvailable = () => new Promise((resolve) => {
  const server = net.createServer()
  server.once('error', () => resolve(false))
  server.once('listening', () => server.close(() => resolve(true)))
  server.listen(port, host)
})

const getPortOwner = async () => {
  if (process.platform === 'win32') {
    try {
      const { stdout } = await execFileAsync('netstat', ['-ano', '-p', 'tcp'])
      const line = stdout.split(/\r?\n/u).find((entry) => entry.includes(`${host}:${port}`) && /LISTENING/iu.test(entry))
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
  await new Promise((resolve, reject) => {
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
  if (!(await isPortAvailable())) throw new Error(`Port 5173 is occupied (${await getPortOwner()}). Stop that process and retry.`)
  const output = []
  const { command, args } = getViteCommand()
  const viteProcess = spawn(command, args, { cwd: process.cwd(), env: getProcessEnv(), stdio: ['ignore', 'pipe', 'pipe'] })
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

const setSessionRole = async (page, role, id = `verify-${role}`) => {
  await page.goto(`${appUrl}/login`, { waitUntil: 'domcontentloaded' })
  await page.evaluate(({ selectedRole, userId }) => {
    window.localStorage.setItem('restaurant-system-session', JSON.stringify({
      state: {
        session: {
          accessToken: `verify-token-${selectedRole}`,
          rememberMe: false,
          user: {
            id: userId,
            fullName: `Verify ${selectedRole}`,
            email: `${selectedRole}@verify.restaurant.system`,
            role: selectedRole,
          },
        },
      },
      version: 0,
    }))
  }, { selectedRole: role, userId: id })
}

const waitForOrdersPage = async (page) => {
  await page.getByRole('heading', { name: /gesti.n de pedidos/i }).waitFor()
}

const ensureNoHorizontalOverflow = async (page) => {
  const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)
  if (hasOverflow) throw new Error(`Horizontal overflow detected at ${page.viewportSize()?.width ?? 'unknown'}px viewport.`)
}

const verifyRoleAccess = async (page) => {
  for (const role of ['admin', 'waiter']) {
    await setSessionRole(page, role, role === 'waiter' ? 'waiter-1' : 'admin-1')
    await page.goto(`${appUrl}/pedidos`, { waitUntil: 'networkidle' })
    await waitForOrdersPage(page)
  }

  for (const role of ['manager', 'receptionist', 'cook', 'cashier']) {
    await setSessionRole(page, role)
    await page.goto(`${appUrl}/pedidos`, { waitUntil: 'networkidle' })
    await page.getByRole('heading', { name: /acceso denegado/i }).waitFor()
  }
}

const verifyOrderFlow = async (page) => {
  await setSessionRole(page, 'admin', 'admin-1')
  await page.goto(`${appUrl}/pedidos`, { waitUntil: 'networkidle' })
  await waitForOrdersPage(page)

  await page.getByRole('button', { name: /nuevo pedido/i }).click()
  const formDialog = page.getByRole('dialog', { name: /crear pedido/i })
  await formDialog.waitFor()
  await formDialog.getByText(/mesa ocupada/i).locator('..').getByRole('combobox').selectOption('table-m-02').catch(async () => {
    await formDialog.getByRole('combobox').nth(0).selectOption('table-m-02')
  })
  await formDialog.getByRole('combobox', { name: /seleccionar plato/i }).selectOption('item-pollo-plancha')
  await formDialog.getByRole('button', { name: /^agregar$/i }).click()
  await formDialog.getByPlaceholder(/familia rodr.guez/i).fill('Verificación Playwright')
  await formDialog.getByRole('button', { name: /crear borrador/i }).click()

  const detailDialog = page.getByRole('dialog', { name: /ord-/i })
  await detailDialog.waitFor()
  await detailDialog.getByRole('button', { name: /enviar a cocina/i }).click()
  await detailDialog.getByRole('button', { name: /marcar en preparaci.n/i }).click()
  await detailDialog.getByRole('button', { name: /marcar como listo/i }).click()
  await detailDialog.getByRole('button', { name: /marcar como servido/i }).click()
  await page.getByText(/estado actualizado correctamente/i).last().waitFor()
  await detailDialog.getByRole('button', { name: /cerrar detalle de pedido/i }).click()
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
    await page.goto(`${appUrl}/pedidos`, { waitUntil: 'networkidle' })
    await waitForOrdersPage(page)
    await ensureNoHorizontalOverflow(page)
    const screenshotPath = path.join(screenshotDir, `pedidos-${viewport.name}.png`)
    await page.screenshot({ path: screenshotPath, fullPage: true })
    screenshots.push(screenshotPath)
  }

  return screenshots
}

let viteProcess
let browser

try {
  viteProcess = await startVite()
  browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 } })
  const page = await context.newPage()
  const runtimeFailures = []
  page.on('pageerror', (error) => runtimeFailures.push(`pageerror: ${error.stack ?? error.message}`))
  page.on('console', (message) => {
    if (message.type() === 'error') runtimeFailures.push(`console.error: ${message.text()}`)
  })

  await verifyOrderFlow(page)
  await verifyRoleAccess(page)
  await setSessionRole(page, 'admin', 'admin-1')
  const screenshots = await captureResponsiveScreenshots(page)

  if (runtimeFailures.length > 0) throw new Error(`Orders verification found runtime failures:\n${runtimeFailures.join('\n')}`)
  console.log('Orders verification completed successfully.')
  screenshots.forEach((screenshot) => console.log(`- ${screenshot}`))
  await context.close()
} finally {
  if (browser) await browser.close()
  await stopVite(viteProcess)
}
