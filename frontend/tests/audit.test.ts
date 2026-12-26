import { it, expect } from 'vitest'
import { publicConfig } from '../src/config'
import { events } from '@/development/catalog'
import { previewCart, buyer } from '@/development/records'
import { assignedEvents, registersFor, operators } from '@/development/operations'
import { parseCents } from '@/features/events/model'
import { canAdd, update } from '@/features/checkout/cart'
import { attendeeStatus } from '@/features/checkout/validation'
import { draft, validate } from '@/features/admin/editorModel'
import { attendee } from '@/features/auth/schemas'

it('parses exact minor units and rejects unsafe or ambiguous money', () => {
  expect(['0', '0,29', '10.1', '001.03'].map(parseCents)).toEqual([0, 29, 1010, 103])
  for (const input of ['', '-1', '1.234', '2e3', '1,000.00', '90071992547409.92'])
    expect(parseCents(input)).toBeNull()
})
it('protects committed places even when the event has overall capacity left', () => {
  const e = draft(events[0], false)
  const general = { ...e.tiers[0], quota: 330 }
  expect(canAdd(e, [], general)).toBe(false)
  expect(canAdd(e, [], e.tiers[1])).toBe(true)
  expect(validate({ ...e, tiers: [{ ...general, quota: 329 }] }).join(' ')).toContain('cupos')
  expect(draft(events[0], true).tiers[0].committed).toBe(0)
})
it('validates documents by type and country only when uniqueness is required', () => {
  const { units } = previewCart()
  const duplicate = update(units, units[1].id, { ...buyer, documentNumber: 'fic-184' })
  expect(attendeeStatus(duplicate, true)).toEqual(['complete', 'duplicate', 'complete'])
  expect(attendeeStatus(duplicate, false)).toEqual(['complete', 'complete', 'complete'])
  expect(
    attendeeStatus(update(duplicate, units[1].id, { ...buyer, country: 'Brasil' }), true)[1],
  ).toBe('complete')
})
it('rejects separators in place of actual phone or document digits', () => {
  for (const invalid of [
    { phone: '+54------' },
    { documentNumber: '- . -' },
    { phone: '+1234567890123456' },
  ])
    expect(attendee.safeParse({ ...buyer, ...invalid }).success).toBe(false)
})
it('scopes local registers to the assigned organizer and separates operational roles', () => {
  const assigned = assignedEvents('organizador')
  expect(assigned.every((e) => e.organizer === events[0].organizer)).toBe(true)
  const records = registersFor(assigned)
  expect(records.pagos.rows.map((row) => row[0])).toEqual(['REF-A', 'REF-C'])
  expect(records.asistentes.rows.some((row) => row.includes(events[1].name))).toBe(false)
  expect(registersFor(events).pagos.rows).toHaveLength(3)
  expect(events[0].representatives).not.toContain(operators.acreditacion)
  expect(events[0].accreditors).not.toContain(operators.efectivo)
})
it('reports only the configuration key for invalid public addresses', () => {
  for (const value of [
    'bad value',
    'ftp://example.invalid',
    'https://example.invalid?q=private',
    'https://example.invalid#a',
    'https://private@example.invalid',
  ])
    expect(() => publicConfig(value)).toThrow(/^Revisá VITE_API_URL$/)
})
