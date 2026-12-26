import { blank, add, update, type Cart } from '@/features/checkout/cart'
import { events } from './catalog'
const event = events[0]
export const people = ['Juan Pérez', 'Pedro Gómez', 'María López'].map((name, i) => ({
  ...blank,
  first: name.split(' ')[0],
  last: name.split(' ')[1],
  documentNumber: 'FIC' + (184 + i),
  email: ['juan', 'pedro', 'maria'][i] + '@example.invalid',
  phone: '+54 11 0000 018' + i,
}))
export const buyer = people[0]
export const orders = [
  {
    id: 'REF-A',
    daysAgo: 3,
    event,
    people,
    status: 'Pago aprobado',
    amount: 9000000,
    method: 'Mercado Pago',
    delivery: ['Entregado', 'Error de entrega'],
  },
  {
    id: 'REF-B',
    daysAgo: 12,
    event: events[1],
    people: [buyer],
    status: 'Pago pendiente',
    amount: 2450000,
    method: 'Efectivo con representante',
    delivery: ['Pendiente', 'Pendiente'],
  },
  {
    id: 'REF-C',
    daysAgo: 25,
    event,
    people: [people[2]],
    status: 'Operación reembolsada',
    amount: 3000000,
    method: 'Pago internacional',
    delivery: ['Entregado', 'Entregado'],
  },
]
export const tickets = [
  ...people.map((person, index) => ({
    id: 'muestra-' + index,
    person,
    state: index === 1 ? 'Utilizada' : 'Entrada válida',
    order: orders[0],
  })),
  { id: 'bloqueada', person: buyer, state: 'Bloqueada', order: orders[1] },
  { id: 'anulada', person: people[2], state: 'Anulada', order: orders[2] },
]
export const history = [
  { event: event.slug, person: 'Pedro Gómez', time: '17:48', type: 'Ingreso', amount: 0 },
  { event: event.slug, person: 'Juan Pérez', time: '16:32', type: 'Efectivo', amount: 3000000 },
]
export function previewCart(short = false): Cart {
  let units: Cart['units'] = []
  for (const person of people) {
    units = add(event, units, event.tiers[0])
    units = update(units, units[units.length - 1].id, person)
  }
  return {
    preview: true,
    slug: event.slug,
    units,
    expiresAt: Date.now() + (short ? 10 : 900) * 1000,
  }
}
