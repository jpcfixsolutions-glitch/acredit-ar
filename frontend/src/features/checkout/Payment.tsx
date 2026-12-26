import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { ShieldCheck } from 'lucide-react'
import { Notice } from '@/components/ui'
import { amount, type Listing } from '../events/model'
import { remaining } from './cart'
export function Countdown({ expiresAt, expire }: { expiresAt: number; expire: () => void }) {
  const [seconds, setSeconds] = useState(() => remaining(expiresAt, Date.now()))
  useEffect(() => {
    function tick() {
      const left = remaining(expiresAt, Date.now())
      setSeconds(left)
      if (!left) {
        document.removeEventListener('visibilitychange', tick)
        clearInterval(timer)
        expire()
      }
    }
    const timer = setInterval(tick, 1000)
    document.addEventListener('visibilitychange', tick)
    tick()
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [expiresAt, expire])
  return (
    <strong role="timer" className={'text-lg tabular-nums ' + (seconds < 60 ? 'text-danger' : '')}>
      {[Math.floor(seconds / 60), seconds % 60].map((v) => String(v).padStart(2, '0')).join(':')}
    </strong>
  )
}
export default function Payment({
  event,
  expiresAt,
  price,
  initial,
}: {
  event: Listing
  expiresAt: number
  price: number
  initial?: string
}) {
  const [method, setMethod] = useState(
      event.methods.find((m) => m === initial) ?? event.methods[0],
    ),
    [expired, expire] = useState(() => expiresAt <= Date.now())
  const [representative, choose] = useState(event.representatives[0])
  const [review, setReview] = useState(false)
  if (expired) return <Result state="vencida" />
  return (
    <div className="stack">
      <Notice>
        <div className="between">
          <strong>Reserva temporal · Vista local</strong>
          <Countdown expiresAt={expiresAt} expire={() => expire(true)} />
        </div>
        Duración de referencia de {event.minutes} minutos. No se bloquearon cupos ni se realizó un
        cobro.
      </Notice>
      <fieldset className="grid gap-2">
        <legend className="mb-2 font-bold">Método de pago</legend>
        {event.methods.map((m) => (
          <label key={m} className="option">
            <input
              type="radio"
              name="payment"
              checked={method === m}
              onChange={() => {
                setMethod(m)
                setReview(false)
              }}
            />
            {m}
          </label>
        ))}
      </fieldset>
      <strong>Total final {amount(price)}</strong>
      {method === 'Efectivo con representante' ? (
        <>
          <p className="muted">
            Coordiná el pago únicamente con una persona autorizada para este evento.
          </p>
          <label className="stack text-sm">
            Representante
            <select
              className="control"
              value={representative}
              onChange={(e) => choose(e.target.value)}
            >
              {event.representatives.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <button disabled className="primary">
            Contactar por WhatsApp
          </button>
          <Notice>El contacto y la reserva para efectivo todavía no están habilitados.</Notice>
        </>
      ) : (
        <>
          <p className="muted">
            {method === 'Pago internacional'
              ? 'La aceptación de la tarjeta y la conversión dependen del proveedor. No hay una cotización disponible.'
              : 'El pago se realizará en un entorno del proveedor. No guardamos datos de tarjetas.'}
          </p>
          <button className="primary" onClick={() => setReview(true)}>
            <ShieldCheck size={18} />
            Revisar pago
          </button>
          {review && (
            <Notice>
              La pasarela todavía no está habilitada. No se registró ninguna operación.
            </Notice>
          )}
        </>
      )}
    </div>
  )
}
const results: Record<string, [string, string]> = {
  procesando: ['Procesando pago', 'Esperá la respuesta del proveedor antes de volver a pagar.'],
  pendiente: ['Pago pendiente', 'Todavía no hay confirmación. No repitas el pago.'],
  rechazado: ['Pago rechazado', 'Revisá el medio de pago. No se emitieron entradas.'],
  cancelado: ['Pago cancelado', 'Podés volver a elegir las entradas.'],
  aprobado: ['Pago aprobado', 'Confirmación de compra'],
  vencida: ['Reserva vencida', 'Consultá la disponibilidad nuevamente.'],
  cupo: ['La disponibilidad cambió', 'Revisá la cantidad disponible antes de continuar.'],
  precio: ['El precio cambió', 'Revisá el nuevo importe antes de continuar.'],
  revision: ['Pago pendiente de revisión', 'La operación requiere revisión.'],
  tardio: ['Pago aprobado fuera de plazo', 'En revisión. No hay entradas emitidas.'],
  reintegro: ['Reintegro en procesamiento', 'Las entradas de esta orden no están vigentes.'],
  reembolsado: ['Operación reembolsada', 'Las entradas quedaron anuladas.'],
  efectivo: ['Pago en efectivo pendiente', 'Coordiná el pago con el representante asignado.'],
}
export function Result({ state }: { state: string }) {
  const [title, copy] = Object.hasOwn(results, state)
    ? results[state]
    : ['Estado no disponible', 'Revisá la orden.']
  return (
    <div className="stack">
      <Notice>
        Vista de referencia. No se realizó ninguna operación ni se emitieron entradas.
      </Notice>
      <h2 className="text-2xl">{title}</h2>
      <p>{copy}</p>
      <div className="row">
        {state === 'aprobado' && (
          <Link className="primary" to="/cuenta/entradas">
            Mis entradas
          </Link>
        )}
        <Link to="/cuenta/compras" className="secondary">
          Mis compras
        </Link>
        <Link className="secondary" to="/eventos">
          Volver a eventos
        </Link>
      </div>
    </div>
  )
}
