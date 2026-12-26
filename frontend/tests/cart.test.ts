import { it, expect } from 'vitest'
import { events } from '../src/development/catalog'
import { amount } from '../src/features/events/model'
import {
  add,
  remove,
  blank,
  update,
  total,
  remaining,
  hasData,
} from '../src/features/checkout/cart'
const e = events[0],
  [general, preferred] = e.tiers
it('keeps attendee IDs, data and category after deleting a specific general admission', () => {
  const units = add(e, add(e, add(e, [], general), general), preferred)
  const filled = ['Juan', 'Pedro', 'María'].reduce(
    (list, first, i) => update(list, units[i].id, { ...blank, first, documentNumber: 'P00' + i }),
    units,
  )
  expect(new Set(filled.map((u) => u.id)).size).toBe(3)
  expect(filled.every(hasData)).toBe(true)
  expect(total(filled)).toBe(9800000)
  const result = remove(filled, filled[0].id)
  expect(result).toStrictEqual([filled[1], filled[2]])
  expect(result.map((u) => [u.person.first, u.tier.name])).toEqual([
    ['Pedro', 'General'],
    ['María', 'Preferencial'],
  ])
  expect(amount(total(result))).toBe('ARS 68.000')
})
it('enforces limits and availability', () => {
  const units = Array.from({ length: 8 }).reduce<ReturnType<typeof add>>(
    (acc) => add(e, acc, preferred),
    [],
  )
  expect(units).toHaveLength(4)
  const full = add(e, add(e, units, general), general)
  expect(add(e, full, general)).toBe(full)
  expect(add({ ...e, capacity: e.sold + e.reserved }, [], general)).toHaveLength(0)
  expect(add(e, [], { ...general, quota: 0 })).toHaveLength(0)
})
it('takes a price snapshot in minor units', () => {
  const tier = { ...general, cents: 123456 }
  const units = add(e, [], tier)
  tier.cents = 0
  expect(amount(total(units))).toBe('ARS 1.234,56')
})
it('uses absolute expiration even after tab suspension', () => {
  expect([0, 499, 1500, 10000].map((t) => remaining(1500, t))).toEqual([2, 2, 0, 0])
})
