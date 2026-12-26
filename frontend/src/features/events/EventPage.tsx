import { useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router'
import { ArrowRight, CalendarDays, MapPin } from 'lucide-react'
import { Badge, Dialog, Message, Notice } from '@/components/ui'
import { useSite } from '@/layouts/Site'
import Selection from '../checkout/Selection'
import type { Unit } from '../checkout/cart'
import { dateLabel, locationLabel, eventUrl, type Listing } from './model'
export function Cover({
  event: e,
  preview = false,
  compact = false,
}: {
  event: Listing
  preview?: boolean
  compact?: boolean
}) {
  const Title = preview ? 'h2' : 'h1'
  return (
    <div
      className={
        'relative isolate grid gap-4 overflow-hidden rounded-xl bg-navy p-6 text-white ' +
        (compact ? '' : 'lg:p-10')
      }
    >
      {e.image && (
        <img
          width="1300"
          height="300"
          src={e.image}
          alt=""
          className="absolute inset-0 -z-20 size-full object-cover"
        />
      )}
      <div className="absolute inset-0 -z-10 bg-linear-to-r from-navy via-navy/90 to-navy/40" />
      <div className="row gap-3 text-sm">
        <Badge>{e.status}</Badge>
        {e.category} · {e.mode ?? 'Presencial'}
      </div>
      <Title className={'max-w-3xl text-3xl ' + (compact ? '' : 'lg:text-5xl')}>{e.name}</Title>
      <div className="row gap-4 text-sm">
        <span className="flex items-center gap-2">
          <CalendarDays size={20} />
          {dateLabel(e.date)} · {e.hour} ({e.zone ?? 'ART'})
        </span>
        <span className="flex items-center gap-2">
          <MapPin size={20} />
          {locationLabel(e)}
        </span>
      </div>
    </div>
  )
}
export function Information({ event: e }: { event: Listing }) {
  return (
    <section className="panel stack gap-6">
      <div className="flex items-center gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-blue-50 font-bold text-action">
          {e.organizer
            .split(' ')
            .slice(0, 2)
            .map((word) => word[0])
            .join('')}
        </span>
        <div>
          <p className="muted">Organiza</p>
          <strong>{e.organizer}</strong>
        </div>
      </div>
      {[
        ['Sobre el evento', e.description],
        ['Programa por jornada', e.program],
        ['Disertantes', e.speakers],
        ['Patrocinadores', e.sponsors],
        [
          'Ubicación',
          e.mode === 'Virtual' ? '' : [e.address, locationLabel(e)].filter(Boolean).join(' · '),
        ],
        ['Preguntas frecuentes', e.faq],
        ['Condiciones de inscripción y cancelación', e.policy],
        ['Contacto del organizador', e.contact],
      ].map(
        ([title, body]) =>
          body && (
            <div key={title} className="section pt-5">
              <h2>{title}</h2>
              <p className="mt-2 whitespace-pre-line leading-relaxed text-muted">{body}</p>
              {title === 'Ubicación' && (
                <a
                  className="link"
                  href={
                    'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(body)
                  }
                  target="_blank"
                  rel="noreferrer"
                >
                  Cómo llegar · Google Maps <ArrowRight size={16} />
                </a>
              )}
            </div>
          ),
      )}
      <Link to="/ayuda" className="link min-h-6 justify-start">
        Ayuda de acredit.ar
      </Link>
    </section>
  )
}
export default function EventPage() {
  const { events, signed, cart, setCart } = useSite(),
    { slug } = useParams(),
    navigate = useNavigate()
  const event = events.find((e) => e.slug === slug)
  const [share, setShare] = useState(false),
    [feedback, setFeedback] = useState(''),
    [replacement, replace] = useState<Unit[]>()
  if (!event)
    return <Message title="Evento no encontrado" to="/eventos" action="Explorar eventos" />
  const current = cart.slug === event.slug
  const slugForCart = event.slug
  const publicLink = new URL(eventUrl(event), window.location.origin).href
  function change(units: Unit[]) {
    if (!current && cart.units.length) replace(units)
    else setCart({ slug: slugForCart, units, preview: current ? cart.preview : undefined })
  }
  return (
    <div className="wrap pb-28 pt-6 lg:pb-12">
      <div className="between mb-4">
        <Link className="link" to="/eventos">
          ‹ Todos los eventos
        </Link>
        <button
          className="secondary"
          onClick={() => {
            setFeedback('')
            setShare(true)
          }}
        >
          Compartir <ArrowRight size={16} />
        </button>
      </div>
      <Cover event={event} />
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(22rem,1fr)]">
        <Information event={event} />
        <aside className="panel max-lg:order-first lg:sticky lg:top-4">
          <Selection
            event={event}
            units={current ? cart.units : []}
            change={change}
            next={() =>
              navigate(signed || (current && cart.preview) ? '/compra/asistentes' : '/auth/login')
            }
          />
        </aside>
      </div>
      {share && (
        <Dialog title="Compartir evento" close={() => setShare(false)}>
          <input
            className="control"
            readOnly
            aria-label="Enlace del evento"
            value={publicLink}
            onFocus={(e) => e.target.select()}
          />
          <button
            className="primary"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(publicLink)
                setFeedback('Enlace copiado.')
              } catch {
                setFeedback('Seleccioná el enlace y copialo manualmente.')
              }
            }}
          >
            Copiar enlace
          </button>
          {feedback && <Notice>{feedback}</Notice>}
        </Dialog>
      )}
      {replacement && (
        <Dialog title="¿Cambiar de evento?" close={() => replace(undefined)}>
          <p>Se va a descartar tu selección anterior y los datos de sus asistentes.</p>
          <button
            className="primary"
            onClick={() => {
              setCart({ slug: event.slug, units: replacement })
              replace(undefined)
            }}
          >
            Cambiar de evento
          </button>
        </Dialog>
      )}
    </div>
  )
}
