import { Field, Notice } from '@/components/ui'
import { history } from '@/development/records'
import { amount, type Listing } from '../events/model'
export function EventPicker({
  events,
  value,
  onChange,
}: {
  events: Listing[]
  value: Listing
  onChange: (event: Listing) => void
}) {
  return (
    <Field label="Evento asignado">
      <select
        className="control"
        value={value.slug}
        onChange={(e) => onChange(events[e.target.selectedIndex])}
      >
        {events.map((event) => (
          <option key={event.slug} value={event.slug}>
            {event.name}
          </option>
        ))}
      </select>
    </Field>
  )
}
export function History({ event, cash = false }: { event: Listing; cash?: boolean }) {
  const rows = history.filter(
    (item) => item.event === event.slug && item.type === (cash ? 'Efectivo' : 'Ingreso'),
  )
  return (
    <section className="panel stack">
      <h2>{cash ? 'Operaciones registradas' : 'Ingresos recientes'}</h2>
      {rows.length ? (
        rows.map((row) => (
          <div className="section between" key={row.time}>
            <strong>{row.person}</strong>
            <span>
              {row.time} · {cash ? amount(row.amount) : row.type}
            </span>
          </div>
        ))
      ) : (
        <Notice>No hay movimientos para este evento.</Notice>
      )}
    </section>
  )
}
