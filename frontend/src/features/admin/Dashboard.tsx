import { useState } from 'react'
import {
  CalendarDays,
  Ticket,
  ShieldCheck,
  Users,
  Clock,
  Layers,
  Banknote,
  RotateCcw,
} from 'lucide-react'
import { amount, available, selling, type Listing } from '../events/model'
import { Field } from '@/components/ui'

import { orders, history } from '@/development/records'
export function Occupancy({ event: e }: { event: Listing }) {
  const percent = (n: number) => Math.round((100 * n) / e.capacity) + '%'
  return (
    <div>
      <div className="my-1 flex h-2 overflow-hidden rounded-full bg-slate-200">
        <span className="bg-action" style={{ width: percent(e.sold) }} />
        <span className="bg-amber-400" style={{ width: percent(e.reserved) }} />
      </div>
      <p className="text-xs text-muted">{percent(e.sold + e.reserved)} comprometido</p>
    </div>
  )
}
export default function Dashboard({ events }: { events: Listing[] }) {
  const [filter, apply] = useState({ slug: '', period: '30' })
  const list = events.filter((e) => !filter.slug || e.slug === filter.slug)
  const sum = (fn: (e: Listing) => number) => list.reduce((n, e) => n + fn(e), 0)
  const period = Number(filter.period)
  const recent = orders.filter((o) => list.includes(o.event) && o.daysAgo < period)
  const paid = recent.filter((o) => o.status === 'Pago aprobado')
  const intervals = Array.from({ length: 6 }, (_, index) =>
    paid
      .filter((o) => Math.floor(((period - 1 - o.daysAgo) * 6) / period) === index)
      .reduce((n, o) => n + o.people.length, 0),
  )
  const metrics = [
    [CalendarDays, 'Eventos con venta', list.filter(selling).length, 'Cupo disponible'],
    [Ticket, 'Entradas vendidas', sum((e) => e.sold), 'Acumuladas'],
    [Clock, 'Reservas activas', sum((e) => e.reserved), 'Cupos comprometidos'],
    [Layers, 'Cupos disponibles', sum(available), 'Sin comprometer'],
    [
      Banknote,
      'Recaudación bruta',
      amount(paid.reduce((s, o) => s + o.amount, 0)),
      'En el período',
    ],
    [
      ShieldCheck,
      'Pagos pendientes',
      recent.filter((o) => o.status === 'Pago pendiente').length,
      'En el período',
    ],
    [
      RotateCcw,
      'Reembolsos',
      recent.filter((o) => o.status.includes('reembolsada')).length,
      'En el período',
    ],
    [
      Users,
      'Asistentes acreditados',
      history.filter((row) => row.type === 'Ingreso' && list.some((e) => e.slug === row.event))
        .length,
      'En el período',
    ],
  ] as const
  return (
    <div className="stack">
      <form
        className="panel grid items-end gap-3 md:grid-cols-[1fr_1fr_auto]"
        onSubmit={(ev) => {
          ev.preventDefault()
          const form = new FormData(ev.currentTarget)
          apply({ slug: String(form.get('slug')), period: String(form.get('period')) })
        }}
      >
        <Field label="Evento">
          <select name="slug" className="control">
            <option value="">Todos los eventos visibles</option>
            {events.map((e) => (
              <option key={e.slug} value={e.slug}>
                {e.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Período de operaciones">
          <select name="period" className="control">
            {[30, 7, 90].map((n) => (
              <option key={n} value={n}>
                Últimos {n} días
              </option>
            ))}
          </select>
        </Field>
        <button className="secondary">Actualizar</button>
      </form>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map(([Icon, title, value, sub]) => (
          <article key={title} className="panel stack gap-2 pb-6">
            <span className="mb-1 grid size-10 place-items-center rounded-lg bg-blue-50 text-action">
              <Icon size={17} />
            </span>
            <p className="text-sm">{title}</p>
            <strong className="font-display text-2xl font-extrabold">{value}</strong>
            <p className="muted">{sub}</p>
          </article>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-[1.45fr_1fr]">
        <section className="panel">
          <h2>Evolución de ventas</h2>
          <p className="muted">
            Últimos {filter.period} días · Distribución ilustrativa por intervalo
          </p>
          <div className="mt-5 flex h-32 items-end justify-around">
            {intervals.map((n, i) => (
              <div className="grid justify-items-center gap-1 text-xs" key={i}>
                <strong>{n}</strong>
                <div
                  style={{ height: Math.max(3, n * 24) }}
                  className="w-5 rounded-t bg-blue-200"
                />
                <span>Día {Math.ceil(((i + 1) * Number(filter.period)) / 6)}</span>
              </div>
            ))}
          </div>
        </section>
        <section className="panel stack">
          <h2>Medios de pago</h2>
          {events[0].methods.map((method) => (
            <p key={method} className="between border-b-8 border-blue-50 pb-1 text-sm">
              {method}
              <strong>{paid.filter((o) => o.method === method).length}</strong>
            </p>
          ))}
        </section>
      </div>
      <section className="panel stack">
        <h2>Ocupación y ventas por categoría</h2>
        {list.map((e) => (
          <div key={e.slug}>
            <strong>{e.name}</strong>
            <Occupancy event={e} />
            <p className="muted mt-1">
              {e.tiers
                .map(
                  (t) =>
                    t.name +
                    ' · ' +
                    (t.id === 'general'
                      ? paid
                          .filter((order) => order.event === e)
                          .reduce((n, order) => n + order.people.length, 0)
                      : 0) +
                    ' en el período · ' +
                    amount(t.cents),
                )
                .join(' / ')}
            </p>
          </div>
        ))}
      </section>
    </div>
  )
}
