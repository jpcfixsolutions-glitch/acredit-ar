import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Minus, Plus } from 'lucide-react'
import { Badge, Dialog } from '@/components/ui'
import { amount, available, selling, type Listing, type Category } from '../events/model'
import { add, canAdd, hasData, remove, total, type Unit } from './cart'
export function Totals({ units }: { units: Unit[] }) {
  const price = amount(total(units))
  return (
    <dl className="section grid gap-2 text-sm tabular-nums" aria-live="polite">
      {[
        ['Cantidad de entradas', units.length],
        ['Subtotal', price],
        ['Cargos adicionales', amount(0)],
        ['Total', price],
      ].map(([name, value]) => (
        <div
          className="between last:mt-1 last:border-t last:border-line last:pt-3 last:text-lg last:font-bold"
          key={name}
        >
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}
export function RemoveDialog({
  unit,
  close,
  confirm,
}: {
  unit: Unit
  close: () => void
  confirm: () => void
}) {
  return (
    <Dialog title="¿Eliminar esta entrada?" close={close}>
      <p>
        Vas a quitar la entrada {unit.tier.name} de {unit.person.first} {unit.person.last}. Se
        perderán sus datos.
      </p>
      <div className="row">
        <button className="secondary" onClick={close}>
          Cancelar
        </button>
        <button className="primary" onClick={confirm}>
          Confirmar eliminación
        </button>
      </div>
    </Dialog>
  )
}
function Continue({ units, next }: { units: Unit[]; next: () => void }) {
  const ref = useRef<HTMLButtonElement>(null),
    [show, setShow] = useState(false)
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setShow(!entry.isIntersecting))
    observer.observe(ref.current!)
    return () => observer.disconnect()
  }, [])
  return (
    <>
      <button
        type="button"
        ref={ref}
        onClick={next}
        disabled={!units.length}
        className="primary min-h-12"
      >
        Continuar con la compra <ArrowRight size={18} />
      </button>
      {show && (
        <div className="between fixed inset-x-0 bottom-0 z-10 border-t border-line bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-lg lg:hidden">
          <p className="text-sm">
            {units.length} entradas · Total
            <br />
            <strong>{amount(total(units))}</strong>
          </p>
          <button type="button" className="primary" onClick={next} disabled={!units.length}>
            Continuar
          </button>
        </div>
      )}
    </>
  )
}
type Props = { event: Listing; units: Unit[]; change: (next: Unit[]) => void; next?: () => void }
export default function Selection({ event, units, change, next }: Props) {
  const [pending, setPending] = useState<Unit>()
  function subtract(tier: Category) {
    const unit = units.findLast((u) => u.tier.id === tier.id)
    if (!unit) return
    if (hasData(unit)) setPending(unit)
    else change(remove(units, unit.id))
  }
  return (
    <section className="stack">
      <div className="between">
        <h2 className="text-2xl">Entradas</h2>
        <Badge>{selling(event) ? available(event) + ' disponibles' : event.status}</Badge>
      </div>
      <p className="muted">
        Máximo {event.limit} por compra. La selección no garantiza una reserva.
      </p>
      {event.tiers.map((t) => {
        const count = units.filter((u) => u.tier.id === t.id).length
        return (
          <div key={t.id} className="section grid gap-2">
            <strong>{t.name}</strong>
            <p className="muted">{t.description}</p>
            <div className="between">
              <span className="font-semibold">{t.cents ? amount(t.cents) : 'Gratis'}</span>
              {selling(event) && t.quota > t.committed ? (
                <div className="row">
                  <button
                    type="button"
                    aria-label={'Quitar ' + t.name}
                    disabled={!count}
                    className="secondary min-w-11 px-2"
                    onClick={() => subtract(t)}
                  >
                    <Minus size={14} />
                  </button>
                  <strong aria-live="polite" className="min-w-5 text-center">
                    {count}
                  </strong>
                  <button
                    type="button"
                    aria-label={'Agregar ' + t.name}
                    disabled={!canAdd(event, units, t)}
                    className="secondary min-w-11 px-2"
                    onClick={() => change(add(event, units, t))}
                  >
                    <Plus size={14} />
                  </button>
                </div>
              ) : (
                <span className="muted">No disponible</span>
              )}
            </div>
            {count > 0 && <p className="muted text-right">Subtotal {amount(count * t.cents)}</p>}
          </div>
        )
      })}
      <Totals units={units} />
      {next && <Continue units={units} next={next} />}
      {pending && (
        <RemoveDialog
          unit={pending}
          close={() => setPending(undefined)}
          confirm={() => {
            change(remove(units, pending.id))
            setPending(undefined)
          }}
        />
      )}
    </section>
  )
}
