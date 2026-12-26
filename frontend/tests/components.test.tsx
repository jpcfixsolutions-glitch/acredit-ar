import { it, expect, afterEach, vi } from 'vitest'
import { fireEvent, render, screen, cleanup, act } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import App from '@/app/App'
import { events } from '@/development/catalog'
import { buyer } from '@/development/records'
import { Dialog, Input } from '@/components/ui'
import { Countdown } from '@/features/checkout/Payment'
import { attendee, authSchema } from '@/features/auth/schemas'
import { draft, validate } from '@/features/admin/editorModel'
import { type Unit } from '@/features/checkout/cart'
import Selection from '@/features/checkout/Selection'
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
})
function Selector() {
  const [units, change] = useState<Unit[]>([])
  return <Selection event={{ ...events[0], limit: 1 }} units={units} change={change} />
}
it('renders labelled quantity controls and disables other tiers at the limit', () => {
  render(<Selector />)
  const minus = screen.getByLabelText('Quitar General') as HTMLButtonElement
  expect(minus.disabled).toBe(true)
  fireEvent.click(screen.getByLabelText('Agregar General'))
  expect((screen.getByLabelText('Agregar Preferencial') as HTMLButtonElement).disabled).toBe(true)
  expect(screen.getAllByText('ARS 30.000').length).toBeGreaterThan(1)
  fireEvent.click(minus)
  expect(minus.disabled).toBe(true)
})
it('announces field errors', () => {
  render(<Input label="Documento" error="Revisá los datos." />)
  expect(screen.getByRole('textbox', { name: /Documento/ }).getAttribute('aria-invalid')).toBe(
    'true',
  )
  expect(screen.getByRole('alert').textContent).toContain('Revisá')
})
it('describes a native modal and handles the close button', () => {
  // jsdom no implementa el diálogo modal. Playwright prueba el foco y Escape en Chromium.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function () {
    this.open = false
  }
  const close = vi.fn()
  render(
    <Dialog title="Confirmar" close={close}>
      Contenido
    </Dialog>,
  )
  expect(screen.getByRole('dialog', { name: 'Confirmar' })).toBeTruthy()
  fireEvent.click(screen.getByLabelText('Cerrar'))
  expect(close).toHaveBeenCalledOnce()
})
it('handles loading, a rejected catalog request and a retry', async () => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
  const client = new QueryClient()
  const importer = vi.spyOn(await import('@/services/catalog'), 'useCatalog')

  const { useQuery } = await import('@tanstack/react-query')
  let fail = true
  function useUnstableCatalog() {
    return useQuery({
      queryKey: ['catalog'],
      retry: false,
      queryFn: async () => {
        if (fail) throw Error('network')
        return { events }
      },
    })
  }
  importer.mockImplementation(useUnstableCatalog)
  render(
    <MemoryRouter>
      <QueryClientProvider client={client}>
        <App />
      </QueryClientProvider>
    </MemoryRouter>,
  )
  expect(screen.getByRole('status').textContent).toMatch(/Cargando/)
  expect((await screen.findByRole('alert')).textContent).toMatch(/No pudimos/)
  fail = false
  fireEvent.click(screen.getByText('Reintentar'))
  expect(await screen.findByText('Próximos eventos')).toBeTruthy()
  fireEvent.click(screen.getByText('Explorar eventos'))
  expect(await screen.findByText('Catálogo de eventos')).toBeTruthy()
  importer.mockRestore()
  client.clear()
})
it('expires once and cleans up the interval', () => {
  vi.useFakeTimers()
  const expire = vi.fn()
  render(<Countdown expiresAt={Date.now() + 2000} expire={expire} />)
  expect(screen.getByRole('timer').textContent).toBe('00:02')
  act(() => vi.advanceTimersByTime(5000))
  expect(expire).toHaveBeenCalledOnce()
  expect(screen.getByRole('timer').textContent).toBe('00:00')
  expect(vi.getTimerCount()).toBe(0)
})
it('accepts international documents but rejects malformed optional email and password mismatch', () => {
  expect(
    attendee.safeParse({
      ...buyer,
      documentType: 'Pasaporte',
      country: 'Brasil',
      documentNumber: 'AX-456',
    }).success,
  ).toBe(true)
  expect(attendee.safeParse({ ...buyer, email: 'bad' }).success).toBe(false)
  const form = { ...buyer, password: 'not-a-secret', repeat: 'not-a-secret', terms: true }
  expect(authSchema('registro').safeParse(form).success).toBe(true)
  expect(authSchema('registro').safeParse({ ...form, repeat: 'different' }).success).toBe(false)
})
it('checks committed stock and overlapping stages on the same tier', () => {
  const model = draft(events[0], false)
  expect(validate(model)).toEqual([])
  const sale = {
    tier: 'general',
    name: 'Preventa',
    start: '2027-01-01',
    end: '2027-03-01',
    limit: 20,
    enabled: true,
    cents: 400,
  }
  expect(validate({ ...model, capacity: 329, stages: [sale, sale] }).join(' ')).toMatch(
    /capacidad.*superpuestas/,
  )
  expect(validate({ ...model, stages: [sale, { ...sale, tier: 'preferencial' }] })).toEqual([])
})
