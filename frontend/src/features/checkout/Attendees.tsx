import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Field, Input, Notice } from '@/components/ui'
import { attendeeStatus } from './validation'
import { attendee, countries } from '../auth/schemas'
import { toggleBuyer, hasData, remove, update, type Person, type Unit } from './cart'
import { RemoveDialog } from './Selection'

export function PersonFields({
  person,
  change,
  showErrors = false,
}: {
  person: Person
  change: (next: Person) => void
  showErrors?: boolean
}) {
  const result = showErrors ? attendee.safeParse(person) : undefined
  function field(key: keyof Person, label: string, options?: string[], type = 'text') {
    const error = showErrors
      ? result?.error?.issues.find((i) => i.path[0] === key)?.message
      : undefined
    const props = {
      value: person[key],
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
        change({ ...person, [key]: e.target.value }),
    }
    return options ? (
      <Field label={label}>
        <select className="control" {...props}>
          {options.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      </Field>
    ) : (
      <Input label={label} type={type} error={error} {...props} />
    )
  }
  return (
    <div className="fields">
      {field('first', 'Nombre')}
      {field('last', 'Apellido')}
      {field('documentType', 'Tipo de documento', ['DNI', 'Pasaporte', 'Cédula', 'CPF', 'Otro'])}
      {field('documentNumber', 'Número de documento')}
      {field('country', 'País', countries)}
      {field('email', 'Correo electrónico (opcional)', undefined, 'email')}
      {field('phone', 'WhatsApp con código internacional (opcional)', undefined, 'tel')}
    </div>
  )
}
export default function Attendees({
  units,
  unique,
  change,
  next,
  buyer,
}: {
  unique: boolean
  units: Unit[]
  change: (list: Unit[]) => void
  next?: () => void
  buyer?: Person
}) {
  const [open, setOpen] = useState<string | undefined>(units[0]?.id),
    [pending, setPending] = useState<Unit>(),
    [attempt, setAttempt] = useState(false)
  const status = attendeeStatus(units, unique)
  const valid = status.map((item) => item === 'complete')
  const count = valid.filter(Boolean).length
  const active = units.find((u) => u.id === open) ?? units[0]
  function drop(unit: Unit) {
    change(remove(units, unit.id))
    setPending(undefined)
  }
  return (
    <section className="stack">
      <div className="between">
        <strong>
          {count} de {units.length} asistentes completos
        </strong>
        <span className="muted">Usá datos ficticios.</span>
      </div>
      <progress
        aria-label="Asistentes completos"
        className="w-full accent-green-700"
        value={count}
        max={units.length}
      />
      {units.map((u, i) => {
        const name =
          [u.person.first, u.person.last].filter(Boolean).join(' ') || 'Asistente ' + (i + 1)
        return (
          <article className="rounded-lg border border-line" key={u.id}>
            <div className="flex items-center gap-1 px-3">
              <button
                type="button"
                aria-expanded={active.id === u.id}
                onClick={() => {
                  setAttempt(false)
                  setOpen(u.id)
                }}
                className="between min-h-14 grow py-2 text-left text-sm font-semibold"
              >
                <span>
                  {i + 1}. {name} · {u.tier.name}
                </span>
                <span className={valid[i] ? 'text-success' : 'text-muted'}>
                  {valid[i] ? 'Completo' : 'Pendiente'} {active.id === u.id ? '−' : '+'}
                </span>
              </button>
              <button
                type="button"
                className="btn px-3 text-danger"
                aria-label={'Eliminar ' + name + ' · ' + u.tier.name}
                onClick={() => (hasData(u) ? setPending(u) : drop(u))}
              >
                <Trash2 size={16} />
              </button>
            </div>
            {active.id === u.id && (
              <div className="stack section p-4">
                {buyer && (
                  <label className="row min-h-10 text-sm font-semibold">
                    <input
                      type="checkbox"
                      checked={u.person === buyer}
                      onChange={(e) => change(toggleBuyer(units, u.id, buyer, e.target.checked))}
                    />
                    {next ? 'Esta entrada es para mí' : 'Usar datos del comprador'}
                  </label>
                )}
                {status[i] === 'duplicate' && (
                  <Notice error>
                    Este documento ya figura en otra entrada. Revisá los asistentes.
                  </Notice>
                )}
                <PersonFields
                  person={u.person}
                  showErrors={attempt}
                  change={(person) => change(update(units, u.id, person))}
                />
                {units[i + 1] && (
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => {
                      setAttempt(!valid[i])
                      if (valid[i]) setOpen(units[i + 1].id)
                    }}
                  >
                    Siguiente asistente
                  </button>
                )}
              </div>
            )}
          </article>
        )
      })}
      {attempt && count < units.length && <Notice error>Revisá los datos del asistente.</Notice>}
      {next && (
        <button
          className="primary"
          type="button"
          onClick={() => {
            const missing = valid.indexOf(false)
            if (missing >= 0) {
              setAttempt(true)
              setOpen(units[missing].id)
            } else next()
          }}
        >
          Consultar cupo y continuar
        </button>
      )}
      {pending && (
        <RemoveDialog
          unit={pending}
          close={() => setPending(undefined)}
          confirm={() => drop(pending)}
        />
      )}
    </section>
  )
}
