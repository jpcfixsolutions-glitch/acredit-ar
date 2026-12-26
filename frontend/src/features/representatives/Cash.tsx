import { useState } from 'react'
import { Dialog, Input, Notice } from '@/components/ui'
import { people } from '@/development/records'
import { available, amount, parseCents, type Listing } from '../events/model'
import Selection from '../checkout/Selection'
import Attendees from '../checkout/Attendees'
import { total, type Unit } from '../checkout/cart'
import { attendeeStatus } from '../checkout/validation'
import { EventPicker, History } from '../operations/EventPicker'
export default function Cash({ events, view }: { events: Listing[]; view: string }) {
  const [event, setEvent] = useState(events[0]),
    [units, change] = useState<Unit[]>([]),
    [pending, setPending] = useState<Listing>()
  function reset(next: Listing) {
    setEvent(next)
    change([])
    setPending(undefined)
  }
  return (
    <div className="stack">
      <div className="panel stack">
        <EventPicker
          events={events}
          value={event}
          onChange={(next) => (units.length ? setPending(next) : reset(next))}
        />
        {view !== 'historial' && (
          <>
            <Notice>
              {available(event)} cupos sin comprometer · {event.status}
            </Notice>
            <PaymentDesk key={event.slug} event={event} units={units} change={change} />
          </>
        )}
      </div>
      {view === 'historial' && <History cash event={event} />}
      {pending && (
        <Dialog title="¿Descartar la selección actual?" close={() => setPending(undefined)}>
          <button className="primary" onClick={() => reset(pending)}>
            Cambiar de evento
          </button>
        </Dialog>
      )}
    </div>
  )
}
function PaymentDesk({
  event,
  units,
  change,
}: {
  event: Listing
  units: Unit[]
  change: (units: Unit[]) => void
}) {
  const [search, setSearch] = useState(''),
    [found, setFound] = useState<(typeof people)[number] | null>(),
    [matches, setMatches] = useState<typeof people>([]),
    [paid, receive] = useState(''),
    [checked, check] = useState(false),
    [review, show] = useState(false)
  const sum = total(units)
  const valid =
    found &&
    units.length &&
    attendeeStatus(units, event.unique).every((s) => s === 'complete') &&
    parseCents(paid) === sum &&
    checked
  return (
    <>
      <form
        className="stack"
        onSubmit={(ev) => {
          ev.preventDefault()
          const query = search.trim().toLocaleLowerCase()
          const results = people.filter((p) =>
            (p.first + ' ' + p.last + ' ' + p.email).toLocaleLowerCase().includes(query),
          )
          setMatches(results.length > 1 ? results : [])
          setFound(results.length > 1 ? undefined : (results[0] ?? null))
        }}
      >
        <Input
          label="Buscar comprador registrado"
          placeholder="Nombre o correo"
          value={search}
          onChange={(ev) => {
            setSearch(ev.target.value)
            setMatches([])
            check(false)
            receive('')
            setFound(undefined)
          }}
        />
        <button className="secondary" disabled={!search.trim()}>
          Buscar comprador
        </button>
      </form>
      {matches.length > 1 && (
        <fieldset className="stack">
          <legend className="mb-2 font-semibold">Elegí un comprador</legend>
          {matches.map((person) => (
            <button
              key={person.email}
              type="button"
              className="secondary"
              onClick={() => {
                setFound(person)
                setMatches([])
              }}
            >
              {person.first} {person.last} · {person.email}
            </button>
          ))}
        </fieldset>
      )}
      {found === null && <Notice error>Comprador no encontrado.</Notice>}
      {found && (
        <Notice>
          {found.first} {found.last} · {found.email}
        </Notice>
      )}
      <Selection
        event={event}
        units={units}
        change={(next) => {
          check(false)
          receive('')
          change(next)
        }}
      />
      {units.length > 0 && (
        <Attendees
          unique={event.unique}
          buyer={found ?? undefined}
          units={units}
          change={(next) => {
            check(false)
            change(next)
          }}
        />
      )}
      <Input
        label={'Importe recibido · Total ' + amount(sum)}
        type="number"
        min={0}
        step=".01"
        value={paid}
        onChange={(e) => {
          check(false)
          receive(e.target.value)
        }}
        error={
          paid && parseCents(paid) !== sum ? 'El importe debe coincidir con el total.' : undefined
        }
      />
      <label className="row min-h-11 text-sm">
        <input type="checkbox" checked={checked} onChange={(e) => check(e.target.checked)} />
        Confirmo el importe de esta vista de prueba.
      </label>
      <button className="primary" disabled={!valid} onClick={() => show(true)}>
        Revisar cobro
      </button>
      {review && found && (
        <Dialog title="Confirmación de cobro" close={() => show(false)}>
          <strong>{event.name}</strong>
          <p>
            {found.first} {found.last} · Efectivo
          </p>
          {units.map((u) => (
            <p key={u.id}>
              {u.person.first} {u.person.last} · {u.tier.name} · {amount(u.tier.cents)}
            </p>
          ))}
          <strong>Total {amount(sum)}</strong>
          <Notice>No se registró ningún cobro ni se emitieron entradas.</Notice>
          <button className="primary" disabled>
            Confirmar cobro
          </button>
        </Dialog>
      )}
    </>
  )
}
