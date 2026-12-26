import type { Listing } from '@/features/events/model'
import { events, staff } from './catalog'
import { orders as allOrders, tickets as allTickets, history as allHistory } from './records'
import { amount } from '@/features/events/model'
export const operators: Record<string, string> = {
  admin: 'Inés Molina',
  efectivo: staff[0],
  acreditacion: staff[1],
  organizador: 'Organizador',
}
export function assignedEvents(role: string) {
  if (role === 'admin') return events
  if (role === 'organizador') return events.filter((e) => e.organizer === events[0].organizer)
  return events.filter((e) =>
    (role === 'efectivo' ? e.representatives : e.accreditors).includes(operators[role]),
  )
}
export function registersFor(
  events: Listing[],
): Record<string, { columns: string[]; rows: string[][] }> {
  const included = (event: Listing) => events.some((e) => e.slug === event.slug)
  const orders = allOrders.filter((o) => included(o.event))
  const tickets = allTickets.filter((t) => included(t.order.event))
  const history = allHistory.filter((h) => events.some((e) => e.slug === h.event))
  return {
    ordenes: {
      columns: ['Orden', 'Evento', 'Importe', 'Estado'],
      rows: orders.map((o) => [o.id, o.event.name, amount(o.amount), o.status]),
    },
    asistentes: {
      columns: ['Asistente', 'Evento', 'Categoría', 'Estado'],
      rows: tickets.map((t) => [
        t.person.first + ' ' + t.person.last,
        t.order.event.name,
        'General',
        t.state,
      ]),
    },
    pagos: {
      columns: ['Orden', 'Medio', 'Total', 'Estado'],
      rows: orders.map((o) => [o.id, o.method, amount(o.amount), o.status]),
    },
    cobros: {
      columns: ['Comprador', 'Representante', 'Importe', 'Hora'],
      rows: history
        .filter((h) => h.type === 'Efectivo')
        .map((h) => [h.person, staff[0], amount(h.amount), h.time]),
    },
    organizaciones: {
      columns: ['Organización', 'Eventos', 'Estado'],
      rows: [...new Set(events.map((e) => e.organizer))].map((name) => [
        name,
        String(events.filter((e) => e.organizer === name).length),
        'Activa',
      ]),
    },
    usuarios: {
      columns: ['Nombre', 'Rol', 'Estado'],
      rows: [
        [operators.admin, 'Administración', 'Activa'],
        [staff[0], 'Representante', 'Activa'],
        [staff[1], 'Acreditación', 'Activa'],
      ],
    },
    representantes: {
      columns: ['Nombre', 'Evento', 'Permiso'],
      rows: events.flatMap((e) => e.representatives.map((name) => [name, e.name, 'Efectivo'])),
    },
    acreditadores: {
      columns: ['Nombre', 'Evento', 'Acceso'],
      rows: events.flatMap((e) => e.accreditors.map((name) => [name, e.name, 'Principal'])),
    },
    acreditaciones: {
      columns: ['Asistente', 'Evento', 'Hora'],
      rows: history
        .filter((h) => h.type === 'Ingreso')
        .map((h) => [h.person, events.find((e) => e.slug === h.event)!.name, h.time]),
    },
    notificaciones: {
      columns: ['Orden', 'Canal', 'Estado'],
      rows: orders.flatMap((o) => o.delivery.map((s, i) => [o.id, i ? 'WhatsApp' : 'Correo', s])),
    },
    auditoria: {
      columns: ['Hora', 'Acción', 'Responsable'],
      rows: history.map((h) => [h.time, h.type, h.type === 'Ingreso' ? staff[1] : staff[0]]),
    },
  }
}
