import { startTransition, useState } from 'react'
import { Link, Navigate, NavLink, useNavigate, useParams } from 'react-router'
import { QrCode } from 'lucide-react'
import { Badge, Brand, Dialog, Heading, Message, Notice } from '@/components/ui'
import { useSite } from '@/layouts/Site'
import { buyer, orders, tickets } from '@/development/records'
import { amount, dateLabel, locationLabel } from '../events/model'
import { PersonFields } from '../checkout/Attendees'
import { attendee } from '../auth/schemas'
const sections: Record<string, string> = {
  resumen: 'Resumen',
  entradas: 'Mis entradas',
  compras: 'Mis compras',
  reservas: 'Reservas pendientes',
  perfil: 'Mi perfil',
  seguridad: 'Seguridad',
  ayuda: 'Ayuda',
}
function Delivery({ channels }: { channels: string[] }) {
  const [resend, ask] = useState('')
  return (
    <section className="section stack">
      <h3>Estado de entrega</h3>
      {['Correo electrónico', 'WhatsApp'].map((name, i) => (
        <div key={name} className="between">
          <span>{name}</span>
          <Badge>{channels[i]}</Badge>
          <button className="secondary" onClick={() => ask(name)}>
            Reenviar por {name}
          </button>
        </div>
      ))}
      {resend && (
        <Dialog title={'Reenviar por ' + resend} close={() => ask('')}>
          <Notice>El servicio todavía no está habilitado. No se envió ningún mensaje.</Notice>
          <button className="secondary" onClick={() => ask('')}>
            Entendido
          </button>
        </Dialog>
      )}
    </section>
  )
}
function Ticket({ id }: { id: string }) {
  const item = tickets.find((t) => t.id === id)
  if (!item) return <Notice error>Entrada no encontrada.</Notice>
  const { order, person, state } = item,
    siblings = tickets.filter((t) => t.order === order),
    e = order.event
  return (
    <>
      <Link className="link min-h-8 py-1 no-print" to="/cuenta/entradas">
        ‹ Mis entradas
      </Link>
      <article className="mx-auto max-w-md overflow-hidden rounded-xl border border-line bg-white">
        <div
          className="bg-navy bg-cover bg-center p-6 text-white"
          style={{ backgroundImage: 'linear-gradient(#0b193085,#0b1930dd),url(' + e.image + ')' }}
        >
          <Brand dark />
          <h2 className="mt-4 text-2xl tracking-normal">{e.name}</h2>
          <p className="text-sm">
            {dateLabel(e.date)} · {e.hour} (ART)
            <br />
            {locationLabel(e)}
          </p>
        </div>
        <div className="grid gap-2 p-5">
          <Badge>{state}</Badge>
          <strong>
            {person.first} {person.last} · General
          </strong>
          <p className="muted">
            Orden {order.id} · {siblings.indexOf(item) + 1} de {siblings.length}
          </p>
        </div>
        <div className="section grid justify-items-center gap-4 p-5 text-center">
          <QrCode size={190} strokeWidth={1.3} aria-label="Espacio para QR no válido" />
          <strong>Sin validez para ingresar</strong>
          <p className="muted">Código no emitido · Vista local</p>
          <div className="row no-print">
            <button className="secondary" onClick={() => window.print()}>
              Imprimir vista
            </button>
            <button className="secondary" disabled>
              Compartir
            </button>
          </div>
          <div className="row">
            {siblings.map((t, i) => (
              <Link
                key={t.id}
                className={t === item ? 'primary' : 'secondary'}
                to={'/cuenta/entrada/' + t.id}
              >
                Entrada {i + 1}
              </Link>
            ))}
          </div>
        </div>
      </article>
    </>
  )
}
function Profile() {
  const [person, change] = useState(buyer),
    [saved, save] = useState(false)
  return (
    <section className="panel stack">
      <PersonFields
        person={person}
        change={(v) => {
          change(v)
          save(false)
        }}
        showErrors
      />
      <button
        disabled={!attendee.safeParse(person).success}
        className="primary"
        onClick={() => save(true)}
      >
        Revisar cambios
      </button>
      {saved && <Notice>Datos completos. La edición solo se conserva en esta pantalla.</Notice>}
    </section>
  )
}
function Content({ section, id }: { section: string; id: string }) {
  const { cart } = useSite()
  if (section === 'perfil') return <Profile />
  if (section === 'seguridad')
    return (
      <section className="panel stack">
        <Link className="secondary" to="/auth/nueva">
          Cambiar contraseña
        </Link>
        <Link className="secondary" to="/auth/verificar">
          Verificar correo
        </Link>
      </section>
    )
  if (section === 'ayuda')
    return (
      <Link to="/ayuda" className="primary">
        Ayuda y contacto
      </Link>
    )
  if (section === 'entrada') return <Ticket id={id} />
  if (section === 'entradas')
    return tickets.map((t) => (
      <article key={t.id} className="panel between">
        <div className="grid gap-2">
          <Badge>{t.state}</Badge>
          <h2>{t.order.event.name}</h2>
          <p>
            {t.person.first} {t.person.last} · General
          </p>
          <p className="muted">
            {dateLabel(t.order.event.date)} · {t.order.event.city}
          </p>
        </div>
        <Link className="primary" to={'/cuenta/entrada/' + t.id}>
          Ver entrada
        </Link>
      </article>
    ))
  if (section === 'orden') {
    const order = orders.find((o) => o.id === id)
    return order ? (
      <article className="panel stack">
        <Link className="link justify-start" to="/cuenta/compras">
          ‹ Mis compras
        </Link>
        <Badge>{order.status}</Badge>
        <h2>{order.event.name}</h2>
        <p>
          Orden {id} · {order.method} · {amount(order.amount)}
        </p>
        <h3>Asistentes</h3>
        {tickets
          .filter((t) => t.order === order)
          .map((t) => (
            <Link className="secondary" key={t.id} to={'/cuenta/entrada/' + t.id}>
              {t.person.first} {t.person.last} · General
            </Link>
          ))}
        <Delivery channels={order.delivery} />
      </article>
    ) : (
      <Notice error>Orden no encontrada.</Notice>
    )
  }
  if (section === 'compras')
    return orders.map((o) => (
      <article key={o.id} className="panel between">
        <div className="grid gap-2">
          <Badge>{o.status}</Badge>
          <h2>{o.event.name}</h2>
          <p>
            {o.id} · {o.method} · {amount(o.amount)}
          </p>
        </div>
        <Link className="secondary" to={'/cuenta/orden/' + o.id}>
          Ver orden
        </Link>
      </article>
    ))
  if (section === 'reservas')
    return cart.expiresAt && cart.expiresAt > Date.now() ? (
      <Link className="primary" to="/compra/pago">
        Consultar reserva temporal
      </Link>
    ) : (
      <Notice>No hay reservas activas en esta sesión.</Notice>
    )
  return (
    <section className="panel stack">
      <h2>Hola, {buyer.first}</h2>
      <Notice>Vista local con datos ficticios. Las entradas no tienen validez.</Notice>
      <div className="fields">
        <Link className="primary" to="/cuenta/entradas">
          Ver mis entradas
        </Link>
        <Link className="secondary" to="/cuenta/compras">
          Ver mis compras
        </Link>
      </div>
    </section>
  )
}
export default function Account() {
  const { section = 'resumen', id = '' } = useParams(),
    { signOut, signed, cart } = useSite(),
    navigate = useNavigate()
  if (!signed && !cart.preview) return <Navigate to="/auth/login" replace />
  if (!Object.hasOwn(sections, section) && !['entrada', 'orden'].includes(section))
    return <Message title="Página no encontrada" />
  return (
    <div className="wrap py-9">
      <Heading
        label={'Mi cuenta · ' + buyer.first}
        title={
          sections[section] ?? (section === 'entrada' ? 'Entrada digital' : 'Detalle de orden')
        }
      />
      <div className="grid items-start gap-5 md:grid-cols-[205px_minmax(0,1fr)] print:block">
        <nav
          aria-label="Mi cuenta"
          className={'panel row p-3 md:grid ' + (section === 'entrada' ? 'max-md:hidden' : '')}
        >
          {Object.entries(sections).map(([key, label]) => (
            <NavLink
              key={key}
              to={key === 'resumen' ? '/cuenta' : '/cuenta/' + key}
              end
              className="btn justify-start px-2 aria-[current=page]:bg-blue-50 aria-[current=page]:text-action"
            >
              {label}
            </NavLink>
          ))}
          <button
            className="btn justify-start px-2"
            onClick={() => {
              startTransition(() => {
                signOut()
                navigate('/')
              })
            }}
          >
            Cerrar sesión
          </button>
        </nav>
        <div className={section === 'entrada' ? '' : 'stack'}>
          <Content section={section} id={id} />
        </div>
      </div>
    </div>
  )
}
