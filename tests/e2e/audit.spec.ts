import { test, expect, type Page } from '@playwright/test'
const detail = '/eventos/congreso-internacional-de-tecnologia-2027'
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
test('shared event URL contains only the public path', async ({ page, baseURL }) => {
  await page.goto(detail + '?origen=privado#fragmento')
  await button(page, 'Compartir').click()
  await expect(page.getByLabel('Enlace del evento')).toHaveValue(baseURL + detail)
})
test('cash review rejects fractional cent amounts and requires unambiguous buyer selection', async ({
  page,
}) => {
  await page.goto('/ops/efectivo')
  const search = page.getByLabel('Buscar comprador registrado')
  await search.fill('Pedro')
  await button(page, 'Buscar comprador').click()
  await button(page, 'Agregar General').click()
  await page.getByLabel('Usar datos del comprador').check()
  await page.getByLabel(/Confirmo el importe/).check()
  await page.getByLabel(/Importe recibido/).fill('30000.001')
  await page.getByLabel(/Confirmo el importe/).check()
  await expect.soft(button(page, 'Revisar cobro')).toBeDisabled()
  await search.fill('example.invalid')
  await button(page, 'Buscar comprador').click()
  await expect(page.getByText('Elegí un comprador')).toBeVisible()
  await expect(button(page, 'Revisar cobro')).toBeDisabled()
})
test('editing the same reservation keeps its deadline and cannot bypass incomplete attendees', async ({
  page,
}) => {
  const now = new Date('2027-01-01T12:00:00Z')
  await page.clock.setFixedTime(now)
  await page.goto('/compra/asistentes?vista=activa')
  await expect(button(page, 'Consultar cupo y continuar')).toBeVisible()
  await page.clock.setFixedTime(new Date(now.getTime() + 61000))
  await button(page, 'Consultar cupo y continuar').click()
  await expect(page.getByRole('timer')).toHaveText('13:59')
  await page.getByText('Revisar asistentes').click()
  await page.getByLabel('Nombre', { exact: true }).fill('')
  await page.goBack()
  await expect(page.getByRole('radio')).toHaveCount(0)
  await expect(page.getByText('Completá los datos pendientes para continuar.')).toBeVisible()
})
test('checkout links preserve the fixture while editing and do not duplicate totals', async ({
  page,
}) => {
  await page.goto('/compra/pago?vista=activa')
  await page.getByText('Editar selección').click()
  await expect(page.locator('dd').last()).toHaveText('ARS 90.000')
  await page.goto('/compra/entradas?vista=activa')
  await expect(page.getByText('Total', { exact: true })).toHaveCount(1)
})
test('restoring a buyer leaves previously entered attendee information intact', async ({
  page,
}) => {
  await page.goto('/compra/asistentes?vista=activa')
  await page.getByRole('button', { name: /^2. Pedro/ }).click()
  const self = page.getByLabel('Esta entrada es para mí')
  await self.check()
  await expect(page.getByText(/Este documento ya figura/)).toBeVisible()
  await button(page, 'Consultar cupo y continuar').click()
  await expect(page).toHaveURL(/asistentes/)
  await self.uncheck()
  await expect(page.getByLabel('Nombre', { exact: true })).toHaveValue('Pedro')
})
test('leaving the local account clears its state when navigating back', async ({ page }) => {
  await page.goto('/cuenta/compras')
  await button(page, 'Cerrar sesión').click()
  await expect(page).toHaveURL('/')
  await expect(page.getByLabel('Buscar evento')).toBeVisible()
  await page.goBack()
  await expect(page).toHaveURL('/auth/login')
  await expect(page.getByText('REF-A')).toHaveCount(0)
})
test('visual payment and organizer lists only show their assigned people and records', async ({
  page,
}) => {
  await page.goto('/compra/pago/efectivo?vista=activa')
  const options = page.getByRole('combobox', { name: 'Representante' }).locator('option')
  await expect(options).toHaveText(['Lucía Torres', 'Martín Álvarez'])
  await page.goto('/ops/organizador/pagos')
  await expect(page.getByText('REF-A')).toBeVisible()
  await expect(page.getByText('REF-B')).toHaveCount(0)
  await page.goto('/ops/admin/pagos')
  await expect(page.getByText('REF-B')).toBeVisible()
})
test('each editor preview has one page title and empty or fractional prices are not silently rounded', async ({
  page,
}) => {
  await page.goto('/ops/admin/editor')
  await button(page, 'Entradas y cupos').click()
  const price = page.getByLabel('Precio ARS').first()
  await price.fill('')
  await expect(page.getByRole('alert').first()).toBeVisible()
  await price.fill('0.001')
  await expect(page.getByRole('alert').first()).toBeVisible()
  await price.fill('21.25')
  await button(page, 'Vista previa').click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
  await expect(page.getByText('ARS 21,25', { exact: true })).toBeVisible()
})
