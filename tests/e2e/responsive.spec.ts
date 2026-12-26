import { test, expect } from '@playwright/test'
const paths = {
  inicio: '/',
  catalogo: '/eventos',
  detalle: '/eventos/congreso-internacional-de-tecnologia-2027',
  login: '/auth/login',
  registro: '/auth/registro',
  asistentes: '/compra/asistentes?vista=activa',
  pago: '/compra/pago?vista=activa',
  entrada: '/cuenta/entrada/muestra-0',
  dashboard: '/ops/admin',
  editor: '/ops/admin/eventos',
  edicion: '/ops/admin/editor',
  cobro: '/ops/efectivo',
  escaner: '/ops/acreditacion',
  compras: '/cuenta/compras',
  orden: '/cuenta/orden/REF-A',
  notificaciones: '/ops/admin/notificaciones',
  perfil: '/cuenta/perfil',
  organizador: '/ops/organizador',
  ayuda: '/ayuda',
  manual: '/ops/acreditacion/manual',
  nuevo: '/ops/admin/editor/nuevo',
  inventario: '/ops/admin/inventario',
  ordenes: '/ops/admin/ordenes',
  reservas: '/cuenta/reservas',
  recuperar: '/auth/recuperar',
  restablecer: '/auth/nueva',
  estado: '/compra/confirmacion/rechazado?vista=activa',
  seleccion: '/compra/entradas?vista=activa',
}
for (const [screen, path] of Object.entries(paths)) {
  test('responsive · ' + screen, async ({ page }) => {
    const errors: string[] = [],
      requests: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    page.on('request', (r) => {
      if (['fetch', 'xhr', 'image', 'font'].includes(r.resourceType())) requests.push(r.url())
    })
    await page.goto(path)
    await expect(page.locator('h1').first()).toBeVisible()
    if (path.startsWith('/ops/'))
      await expect(page.getByText('Cargando…', { exact: true })).toHaveCount(0)
    await expect(page.locator('h1')).toHaveCount(1)
    await page.evaluate(() => document.fonts.ready)
    for (const width of [320, 360, 390, 430, 768, 1024, 1366, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 })
      await page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      )
      const report = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        offscreen: Array.from(document.querySelectorAll('input,select,button,textarea'))
          .filter((el) => el.getBoundingClientRect().right > innerWidth + 1)
          .map((el) => el.outerHTML.slice(0, 110)),
        small:
          innerWidth > 640
            ? []
            : Array.from(
                document.querySelectorAll(
                  'input:not([type=checkbox],[type=radio]),select,textarea',
                ),
              )
                .filter(
                  (el) =>
                    el.getBoundingClientRect().width &&
                    parseFloat(getComputedStyle(el).fontSize) < 16,
                )
                .map((el) => el.tagName),
        weight: getComputedStyle(document.querySelector('h1')!).fontWeight,
      }))
      expect
        .soft(report, screen + ' ' + width)
        .toEqual({ overflow: 0, offscreen: [], small: [], weight: '800' })
      if ([390, 1366].includes(width))
        await page.screenshot({
          path: '.evidence/current/' + width + '-' + screen + '.png',
          fullPage: true,
          animations: 'disabled',
        })
    }
    expect(errors).toEqual([])
    expect(requests.filter((url, i) => requests.indexOf(url) !== i)).toEqual([])
    expect(requests.every((url) => new URL(url).hostname === '127.0.0.1')).toBeTruthy()
  })
}
