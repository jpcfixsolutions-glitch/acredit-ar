import { lazy, useState } from 'react'
import { Link } from 'react-router'
import { Plus } from 'lucide-react'
import { Badge, Dialog, Field, Input, Notice } from '@/components/ui'
import { registersFor } from '@/development/operations'
import { available, dateLabel, eventUrl, type Listing } from '../events/model'
import Dashboard, { Occupancy } from './Dashboard'
const Editor = lazy(() => import('./Editor'))
type Props = { admin: boolean; events: Listing[]; view: string; id?: string }
function EventList({ events, admin }: { events: Listing[]; admin: boolean }) {
  const [q, setQ] = useState(''),
    [state, filter] = useState(''),
    [target, select] = useState<Listing>()
  const items = events.filter(
    (e) =>
      (!state || e.status === state) &&
      (e.name + ' ' + e.organizer).toLowerCase().includes(q.toLowerCase()),
  )
  return (
    <section className="panel stack">
      <div className="grid items-end gap-3 md:grid-cols-[1fr_14rem_auto]">
        <Input
          label="Buscar eventos"
          value={q}
          placeholder="Nombre u organización"
          onChange={(e) => setQ(e.target.value)}
        />
        <Field label="Estado">
          <select className="control" value={state} onChange={(e) => filter(e.target.value)}>
            <option value="">Todos</option>
            {Array.from(new Set(events.map((e) => e.status))).map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </Field>
        {admin && (
          <Link className="primary" to="/ops/admin/editor/nuevo">
            <Plus size={18} />
            Crear evento
          </Link>
        )}
      </div>
      {!items.length && <Notice>No se encontraron eventos.</Notice>}
      {items.map((e) => (
        <article
          className="grid items-center gap-4 rounded-xl border border-line p-4 xl:grid-cols-[2fr_1.1fr_.8fr]"
          key={e.slug}
        >
          <div className="grid gap-2">
            <img
              src={e.image}
              loading="lazy"
              className="h-16 w-40 rounded-lg object-cover"
              width={160}
              height={64}
              alt=""
            />
            <Badge>{e.status}</Badge>
            <div>
              <h3 className="font-sans">{e.name}</h3>
              <p className="muted">
                {e.organizer} · {dateLabel(e.date)}
              </p>
            </div>
            <Occupancy event={e} />
          </div>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            {[
              ['Capacidad', e.capacity],
              ['Vendidas', e.sold],
              ['Reservas', e.reserved],
              ['Disponibles', available(e)],
            ].map(([k, n]) => (
              <div key={k}>
                <dt className="text-muted">{k}</dt>
                <dd className="font-bold">{n}</dd>
              </div>
            ))}
          </dl>
          <div className="grid gap-2">
            {admin && (
              <Link className="secondary" to={'/ops/admin/editor/' + e.slug}>
                Editar
              </Link>
            )}
            <button className="secondary" onClick={() => select(e)}>
              Acciones
            </button>
          </div>
        </article>
      ))}
      {target && (
        <Dialog title={target.name} close={() => select(undefined)}>
          <Link className="secondary" to={eventUrl(target)}>
            Ver evento
          </Link>
          {admin && (
            <>
              <Notice>La publicación y cancelación aún no están habilitadas.</Notice>
              {['Publicar', 'Despublicar', 'Cancelar evento'].map((action) => (
                <button className="secondary" disabled key={action}>
                  {action}
                </button>
              ))}
            </>
          )}
        </Dialog>
      )}
    </section>
  )
}
function Inventory({ events, admin }: Pick<Props, 'events' | 'admin'>) {
  const [item, choose] = useState(events[0]),
    [count, setCount] = useState(item.capacity)
  const min = item.sold + item.reserved
  const invalid = !Number.isSafeInteger(count) || count < Math.max(1, min)
  return (
    <section className="panel stack">
      <Field label="Evento">
        <select
          className="control"
          onChange={(ev) => {
            const next = events[ev.target.selectedIndex]
            choose(next)
            setCount(next.capacity)
          }}
        >
          {events.map((e) => (
            <option key={e.slug}>{e.name}</option>
          ))}
        </select>
      </Field>
      <Occupancy event={item} />
      <h2>{available(item)} cupos disponibles</h2>
      <Input
        label="Capacidad total"
        type="number"
        value={count}
        readOnly={!admin}
        onChange={(ev) => setCount(ev.target.valueAsNumber || 0)}
      />
      <Notice error={invalid}>
        Hay {min} lugares comprometidos.{' '}
        {invalid
          ? 'Elegí una capacidad entera que cubra ese compromiso.'
          : 'Los cambios son solo visuales.'}
      </Notice>
      {item.tiers.map((t) => (
        <p key={t.id}>
          {t.name} · Cupo {t.quota} · Comprometidas {t.committed}
        </p>
      ))}
    </section>
  )
}
function Register({ view, events }: { view: string; events: Listing[] }) {
  const { columns, rows } = registersFor(events)[view]
  const [search, setSearch] = useState(''),
    [detail, select] = useState<string[]>(),
    [page, go] = useState(0)
  const items = rows.filter((row) =>
    row.join(' ').toLocaleLowerCase().includes(search.toLocaleLowerCase()),
  )
  const size = 4
  return (
    <div className="panel stack">
      <Input
        label="Buscar"
        type="search"
        onChange={(e) => {
          go(0)
          setSearch(e.target.value)
        }}
      />
      {items.length ? (
        <div className="divide-y divide-line">
          {items.slice(size * page, size * (page + 1)).map((row) => (
            <div
              key={row.join('|')}
              className="grid items-center gap-3 py-4 text-sm sm:grid-cols-2 xl:grid-flow-col xl:auto-cols-fr xl:grid-cols-none"
            >
              {columns.map((c, i) => (
                <div key={c}>
                  <p className="muted">{c}</p>
                  <strong>{row[i]}</strong>
                </div>
              ))}
              <button className="secondary" onClick={() => select(row)}>
                Ver detalle
              </button>
            </div>
          ))}
        </div>
      ) : (
        <Notice>Sin resultados.</Notice>
      )}
      {items.length > size && (
        <div className="between">
          <button className="secondary" disabled={page === 0} onClick={() => go(page - 1)}>
            Anterior
          </button>
          {page + 1} de {Math.ceil(items.length / size)}
          <button
            className="secondary"
            disabled={(page + 1) * size >= items.length}
            onClick={() => go(page + 1)}
          >
            Siguiente
          </button>
        </div>
      )}
      {detail && (
        <Dialog title="Detalle" close={() => select(undefined)}>
          {columns.map((c, i) => (
            <div key={c}>
              <p className="muted">{c}</p>
              <strong>{detail[i]}</strong>
            </div>
          ))}
          {view === 'ordenes' && (
            <Link className="secondary" to={'/cuenta/orden/' + detail[0]}>
              Ver orden
            </Link>
          )}
          {view === 'notificaciones' && (
            <button disabled className="secondary">
              Reenvío no disponible
            </button>
          )}
        </Dialog>
      )}
    </div>
  )
}
export default function Admin({ events, admin, view, id }: Props) {
  switch (view) {
    case 'eventos':
      return <EventList events={events} admin={admin} />
    case 'editor': {
      const event = events.find((e) => e.slug === id)
      return id && id !== 'nuevo' && !event ? (
        <Notice error>Evento no encontrado.</Notice>
      ) : (
        <Editor source={event ?? events[0]} create={id === 'nuevo'} />
      )
    }
    case 'inventario':
      return <Inventory events={events} admin={admin} />
    case 'dashboard':
    case 'reportes':
      return <Dashboard events={events} />
    case 'configuracion':
      return (
        <section className="panel stack">
          <h2>Configuración general</h2>
          <Input label="Nombre de la plataforma" defaultValue="acredit.ar" />
          <Input
            label="Minutos de reserva predeterminados"
            type="number"
            min="1"
            defaultValue={15}
          />
          <label className="option">
            <input type="checkbox" defaultChecked />
            Permitir inscripciones
          </label>
          <Notice>Los ajustes de esta vista no se aplican al sistema.</Notice>
        </section>
      )
    default:
      return <Register events={events} view={view} />
  }
}
