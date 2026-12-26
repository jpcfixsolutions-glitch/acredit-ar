import { useEffect } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router'
import { Check } from 'lucide-react'
import { Heading, Message } from '@/components/ui'
import { useSite } from '@/layouts/Site'
import { amount, eventUrl } from '../events/model'
import { buyer, previewCart } from '@/development/records'
import Selection, { Totals } from './Selection'
import Attendees from './Attendees'
import Payment, { Result } from './Payment'
import { attendeeStatus } from './validation'
import { total, type Unit } from './cart'
const steps = ['entradas', 'asistentes', 'pago', 'confirmacion']
export default function Checkout() {
  const { events, cart, setCart, signed } = useSite(),
    navigate = useNavigate(),
    { step = '', status } = useParams(),
    [params] = useSearchParams()
  const preview = params.get('vista')
  const initializing = !cart.slug && (preview === 'activa' || preview === 'corta')
  useEffect(() => {
    if (initializing) setCart(previewCart(preview === 'corta'))
  }, [initializing, preview, setCart])
  if (initializing) return <p role="status">Cargando información…</p>
  const event = events.find((e) => e.slug === cart.slug),
    current = steps.indexOf(step)
  if (!event || current < 0)
    return (
      <Message title="Elegí un evento para continuar" to="/eventos" action="Explorar eventos">
        Tu selección local se borra al recargar la página.
      </Message>
    )
  const { units, expiresAt } = cart
  if (current > 0 && units.length && !signed && !cart.preview)
    return <Navigate to="/auth/login" replace />
  const complete =
    current === 2 && attendeeStatus(units, event.unique).every((s) => s === 'complete')
  const change = (units: Unit[]) =>
    setCart({
      ...cart,
      units,
      expiresAt: units.length === cart.units.length ? expiresAt : undefined,
    })
  const payment = () => {
    setCart({
      ...cart,
      expiresAt:
        expiresAt && expiresAt > Date.now() ? expiresAt : Date.now() + event.minutes * 60_000,
    })
    navigate('/compra/pago')
  }
  return (
    <div className="wrap py-9 sm:py-12">
      <Heading
        label="Compra de entradas"
        title={
          ['Elegí tus entradas', 'Datos de asistentes', 'Elegí cómo pagar', 'Estado de tu compra'][
            current
          ]
        }
      />
      <ol className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Etapas de compra">
        {['Entradas', 'Asistentes', 'Pago', 'Confirmación'].map((label, i) => (
          <li
            key={label}
            aria-current={i === current ? 'step' : undefined}
            className={
              'flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold ' +
              (i === current
                ? 'border-action bg-blue-50 text-action'
                : 'border-line bg-white text-muted')
            }
          >
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-blue-100 text-xs text-action">
              {i < current ? <Check size={14} /> : i + 1}
            </span>
            {label}
          </li>
        ))}
      </ol>
      <div className="grid items-start gap-5 lg:grid-cols-[1.7fr_1fr]">
        <div className="panel">
          {!units.length && current !== 0 ? (
            <Link className="primary" to={eventUrl(event)}>
              Volver a elegir entradas
            </Link>
          ) : current === 0 ? (
            <Selection
              event={event}
              units={units}
              change={change}
              next={() => navigate('/compra/asistentes')}
            />
          ) : current === 1 ? (
            <Attendees
              unique={event.unique}
              buyer={buyer}
              units={units}
              change={change}
              next={payment}
            />
          ) : current === 2 && !complete ? (
            <div className="stack">
              <p role="alert">Completá los datos pendientes para continuar.</p>
              <Link className="secondary" to="/compra/asistentes">
                Completar asistentes
              </Link>
            </div>
          ) : current === 2 && expiresAt ? (
            <Payment
              event={event}
              price={total(units)}
              expiresAt={expiresAt}
              initial={
                status === 'efectivo'
                  ? event.methods[2]
                  : status === 'internacional'
                    ? event.methods[1]
                    : undefined
              }
            />
          ) : current === 2 ? (
            <Link to="/compra/asistentes" className="secondary">
              Revisá los asistentes antes de continuar
            </Link>
          ) : (
            <Result state={status ?? 'pendiente'} />
          )}
        </div>
        <aside className="panel stack lg:sticky lg:top-4">
          <h2>{event.name}</h2>
          {event.tiers.map((t) => {
            const items = units.filter((u) => u.tier.id === t.id)
            return (
              items.length > 0 && (
                <p className="muted" key={t.id}>
                  {items.length} × {t.name} · {amount(items[0].tier.cents)}
                </p>
              )
            )
          })}
          {current !== 0 && <Totals units={units} />}
          {current !== 3 && (
            <Link className="secondary" to={eventUrl(event)}>
              Editar selección
            </Link>
          )}
          {current === 2 && complete && (
            <Link className="link" to="/compra/asistentes">
              Revisar asistentes
            </Link>
          )}
        </aside>
      </div>
    </div>
  )
}
