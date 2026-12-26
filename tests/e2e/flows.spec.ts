import { test, expect, type Page } from '@playwright/test'
const detail = '/eventos/congreso-internacional-de-tecnologia-2027'
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const errors = new WeakMap<Page, string[]>()
test.beforeEach(({ page }) => {
  const messages: string[] = []
  errors.set(page, messages)
  page.on('pageerror', (e) => messages.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') messages.push(m.text())
  })
  page.on('response', (res) => {
    if (res.status() >= 400) messages.push(res.url())
  })
})
test.afterEach(async ({ page }) => {
  expect(errors.get(page)).toEqual([])
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
  ).toBeLessThanOrEqual(0)
})
async function fill(page: Page, first: string, last: string, doc: string) {
  await page.getByLabel('Nombre', { exact: true }).fill(first)
  await page.getByLabel('Apellido', { exact: true }).fill(last)
  await page.getByLabel('Número de documento').fill(doc)
}
test('search, mix tickets, sign in, delete exactly Juan and preserve both other identities and amounts', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByLabel('Buscar evento').fill('internacional de tecnologia')
  await button(page, 'Buscar').click()
  await expect(page.getByText('1 evento encontrado')).toBeVisible()
  await page.getByRole('link', { name: 'Ver evento', exact: true }).click()
  await expect(page).toHaveURL(detail)
  const next = button(page, 'Continuar con la compra')
  await expect(next).toBeDisabled()
  await button(page, 'Agregar General').click()
  await button(page, 'Agregar General').click()
  await button(page, 'Agregar Preferencial').click()
  await expect(page.locator('dd').last()).toHaveText('ARS 98.000')
  await next.click()
  await expect(page.getByText(/selección de 3 entradas/)).toBeVisible()
  await page.getByLabel('Correo electrónico').fill('local@example.invalid')
  await page.getByLabel('Contraseña', { exact: true }).fill('vista-local')
  await button(page, 'Ingresar').click()
  await expect(page.getByText('0 de 3 asistentes completos')).toBeVisible()
  await fill(page, 'Juan', 'Pérez', 'DOC01')
  await button(page, 'Siguiente asistente').click()
  await fill(page, 'Pedro', 'Gómez', 'DOC02')
  await button(page, 'Siguiente asistente').click()
  await fill(page, 'María', 'López', 'DOC03')
  await expect(page.getByText('3 de 3 asistentes completos')).toBeVisible()
  await button(page, 'Eliminar Juan Pérez · General').click()
  await expect(page.getByRole('dialog')).toContainText('General de Juan Pérez')
  await button(page, 'Cancelar').click()
  await button(page, 'Eliminar Juan Pérez · General').click()
  await button(page, 'Confirmar eliminación').click()
  await expect(page.getByText(/Juan Pérez/)).toHaveCount(0)
  await expect(page.locator('dd').last()).toHaveText('ARS 68.000')
  for (const [name, doc] of [
    ['Pedro Gómez · General', 'DOC02'],
    ['María López · Preferencial', 'DOC03'],
  ]) {
    await page.getByRole('button', { name: new RegExp('^\\d. ' + name) }).click()
    await expect(page.getByLabel('Número de documento')).toHaveValue(doc)
  }
  await page.getByText('Editar selección').click()
  await button(page, 'Agregar General').click()
  await button(page, 'Quitar General').click()
  await next.click()
  await expect(page.getByText('2 de 2 asistentes completos')).toBeVisible()
  await button(page, 'Consultar cupo y continuar').click()
  await expect(page.getByRole('timer')).toBeVisible()
  await expect(page.getByRole('radio')).toHaveCount(3)
  await page.getByLabel('Pago internacional').check()
  await expect(page.getByText(/cotización/)).toBeVisible()
  await page.getByLabel('Efectivo con representante').check()
  await expect(button(page, 'Contactar por WhatsApp')).toBeDisabled()
})
test('reservation expires and no repeated application requests occur', async ({ page }) => {
  await page.clock.install()
  const calls: string[] = []
  page.on('request', (r) => {
    if (['xhr', 'fetch'].includes(r.resourceType())) calls.push(r.url())
  })
  await page.goto('/compra/pago?vista=corta')
  await expect(page.getByRole('timer')).toBeVisible()
  await page.clock.fastForward(12000)
  await expect(page.getByText('Reserva vencida')).toBeVisible()
  expect(calls).toEqual([])
})
test('availability, approval and pending states are clearly previews', async ({ page }) => {
  for (const [state, label] of [
    ['cupo', 'La disponibilidad cambió'],
    ['aprobado', 'Pago aprobado'],
    ['pendiente', 'Pago pendiente'],
    ['rechazado', 'Pago rechazado'],
  ]) {
    await page.goto('/compra/confirmacion/' + state + '?vista=activa')
    await expect(page.getByRole('heading', { name: label, exact: true })).toBeVisible()
    await expect(page.getByText(/No se realizó ninguna operación/)).toBeVisible()
  }
})
test('tickets, delivery modal, deep links and reload', async ({ page }) => {
  await page.goto('/cuenta/entradas')
  await page.getByText('Ver entrada', { exact: true }).first().click()
  await page.reload()
  await expect(page.getByText('Sin validez para ingresar')).toBeVisible()
  await page.getByRole('link', { name: 'Mis compras' }).click()
  await page.getByText('Ver orden').first().click()
  await button(page, 'Reenviar por WhatsApp').click()
  await expect(page.getByRole('dialog')).toContainText('No se envió')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(button(page, 'Reenviar por WhatsApp')).toBeFocused()
})
test('dashboard, event editing, capacity limits, dynamic fields and preview', async ({ page }) => {
  await page.goto('/ops/admin')
  await expect(page.getByText('Entradas vendidas')).toBeVisible()
  await page.getByRole('link', { name: 'Eventos', exact: true }).click()
  await page.getByText('Editar', { exact: true }).first().click()
  await page.getByLabel('Nombre del evento').fill('Encuentro de prueba')
  await button(page, 'Entradas y cupos').click()
  await page.getByLabel('Capacidad total').fill('10')
  await expect(page.getByText(/debe cubrir/)).toBeVisible()
  await page.getByLabel('Capacidad total').fill('650')
  await button(page, 'Etapas de venta').click()
  await button(page, '+ Agregar etapa').click()
  await page.getByLabel('Desde', { exact: true }).fill('2027-01-01')
  await page.getByLabel('Hasta', { exact: true }).fill('2027-02-01')
  await button(page, 'Asistentes').click()
  await button(page, '+ Agregar campo').click()
  await page.getByLabel('Nombre del campo').fill('Profesión')
  await button(page, 'Vista previa').click()
  await expect(
    page
      .getByRole('region', { name: 'Vista previa del evento' })
      .getByRole('heading', { name: 'Encuentro de prueba', level: 2 }),
  ).toBeVisible()
  await button(page, 'Vista móvil').click()
  await expect(button(page, 'Vista amplia')).toBeVisible()
})
test('cash desk validates the amount but cannot collect', async ({ page }) => {
  await page.goto('/ops/efectivo')
  await page.getByLabel('Buscar comprador registrado').fill('Pedro')
  await button(page, 'Buscar comprador').click()
  await expect(page.getByText(/Pedro Gómez/)).toBeVisible()
  await button(page, 'Agregar General').click()
  await fill(page, 'Ana', 'Sur', 'PASS01')
  await page.getByLabel(/Confirmo el importe/).check()
  await page.getByLabel(/Importe recibido/).fill('250')
  await expect(button(page, 'Revisar cobro')).toBeDisabled()
  await page.getByLabel(/Importe recibido/).fill('30000')
  await expect(button(page, 'Revisar cobro')).toBeDisabled()
  await page.getByLabel(/Confirmo el importe/).check()
  await button(page, 'Revisar cobro').click()
  await expect(button(page, 'Confirmar cobro')).toBeDisabled()
})
test('manual validation results and offline state', async ({ page, context }) => {
  await page.goto('/ops/acreditacion')
  await button(page, 'Ingresar código manualmente').click()
  for (const [code, result] of [
    ['VALIDA', 'Entrada válida'],
    ['USADA', 'Entrada ya utilizada'],
    ['OTRO', 'Evento incorrecto'],
    ['ANULADA', 'Entrada anulada'],
    ['x', 'Entrada inválida'],
  ]) {
    await page.getByLabel('Código manual', { exact: true }).fill(code)
    await button(page, 'Consultar vista').click()
    await expect(page.getByRole('heading', { name: result })).toBeVisible()
  }
  await context.setOffline(true)
  await expect(button(page, 'Consultar vista')).toBeDisabled()
  await context.setOffline(false)
})
test('mobile menus, filters, sticky CTA, modal and short viewport', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/')
  await button(page, 'Abrir menú').click()
  await page.getByRole('navigation').getByText('Eventos', { exact: true }).click()
  await button(page, 'Filtros').click()
  await page.getByLabel('Categoría').selectOption('Congreso')
  await button(page, 'Buscar').click()
  await expect(page.getByText('1 evento encontrado')).toBeVisible()
  await page.getByRole('link', { name: 'Ver evento', exact: true }).click()
  await expect(page).toHaveURL(detail)
  await expect(button(page, 'Continuar')).toBeVisible()
  await button(page, 'Compartir').click()
  await page.setViewportSize({ width: 360, height: 380 })
  await expect(page.getByRole('dialog')).toBeInViewport()
  await page.keyboard.press('Escape')
  await button(page, 'Continuar con la compra').scrollIntoViewIfNeeded()
  await expect(button(page, 'Continuar')).toHaveCount(0)
  await page.goto('/ops/admin')
  await button(page, 'Menú operativo').click()
  await page.getByRole('link', { name: 'Eventos', exact: true }).click()
  await expect(page.getByText('Crear evento')).toBeVisible()
})
test('production exposes neither private areas nor commercial fixtures', async ({ page }) => {
  const loaded: string[] = []
  page.on('request', (r) => loaded.push(r.url()))
  for (const path of [
    '/',
    '/ops/admin',
    '/cuenta/entradas',
    '/auth/login',
    '/compra/pago?vista=activa',
  ]) {
    await page.goto('http://127.0.0.1:4174' + path)
    await expect(
      page.getByText(/Todavía no hay eventos|404 · Página|Función todavía no disponible/),
    ).toBeVisible()
    await expect(page.locator('body')).not.toContainText('Juan Pérez')
  }
  expect(loaded.every((url) => new URL(url).origin === 'http://127.0.0.1:4174')).toBe(true)
  expect(
    loaded.filter((s) => /\/assets\/(Admin|Scanner|Operations|records|catalog|Auth)-/.test(s)),
  ).toEqual([])
})

test('registration, both verification screens and password recovery stay local', async ({
  page,
}) => {
  const mutations: string[] = []
  page.on('request', (r) => {
    if (r.method() !== 'GET') mutations.push(r.method())
  })
  await page.goto('/auth/registro')
  await page.getByLabel('Nombre', { exact: true }).fill('Ana')
  await page.getByLabel('Apellido', { exact: true }).fill('Sur')
  await page.getByLabel('Correo electrónico').fill('ana@example.invalid')
  await page.getByLabel('WhatsApp con código internacional').fill('+54 11 0000 0123')
  await page.getByLabel('Contraseña', { exact: true }).fill('vista-local')
  await page.getByLabel('Repetí la contraseña').fill('otra-vista')
  await page.getByLabel(/Acepto/).check()
  await button(page, 'Crear cuenta').click()
  await expect(page.getByText(/Las contraseñas no coinciden/)).toBeVisible()
  await page.getByLabel(/Repetí la contraseña/).fill('vista-local')
  await button(page, 'Crear cuenta').click()
  for (const name of ['Verificá tu correo', 'Verificá tu WhatsApp']) {
    await expect(page.getByRole('heading', { name })).toBeVisible()
    await page.getByLabel('Código de verificación').fill('123123')
    await button(page, 'Continuar').click()
  }
  await expect(page.getByText('Ver mis entradas')).toBeVisible()
  await button(page, 'Cerrar sesión').click()
  await page.goto('/auth/recuperar')
  await page.getByLabel('Correo electrónico').fill('ana@example.invalid')
  await button(page, 'Solicitar enlace').click()
  await page.getByText('Ver restablecimiento').click()
  await expect(page.getByRole('heading', { name: 'Elegí una nueva contraseña' })).toBeVisible()
  expect(mutations).toEqual([])
})
test('all operational sections open, profiles have distinct navigation and creation starts blank', async ({
  page,
}) => {
  test.setTimeout(100000)
  await page.goto('/ops/admin')
  await expect(page.getByText('Resumen operativo')).toBeVisible()
  const links = await page.locator('aside nav a').allTextContents()
  expect(links).toContain('Auditoría')
  for (const name of links) {
    await page.locator('aside nav').getByRole('link', { name, exact: true }).click()
    await expect(page.locator('aside a[aria-current=page]')).toHaveText(name)
    await expect(page.locator('main section,main .panel').first()).toBeVisible()
  }
  await page.getByRole('link', { name: 'Eventos', exact: true }).click()
  await page.getByText('Crear evento').click()
  await expect(page.getByLabel('Nombre del evento')).toHaveValue('')
  await button(page, 'Revisar cambios').click()
  await expect(page.getByText(/Completá los datos generales/)).toBeVisible()
  await page.goto('/ops/organizador')
  await expect(page.getByText('Resumen operativo')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Usuarios', exact: true })).toHaveCount(0)
})
test('public route does not request operations and an empty filter can be cleared', async ({
  page,
}) => {
  const calls: string[] = []
  page.on('request', (r) => calls.push(r.url()))
  await page.goto('/eventos')
  await page.getByLabel('Buscar evento').fill('sin-coincidencias')
  await button(page, 'Buscar').click()
  await expect(page.getByText(/No encontramos eventos/)).toBeVisible()
  await button(page, 'Limpiar filtros').click()
  await expect(page.getByRole('article')).toHaveCount(6)
  expect(
    calls.filter((url) =>
      /features\/(admin|operations|accreditation|representatives)|development\/(operations|records)/.test(
        url,
      ),
    ),
  ).toEqual([])
})
