import { lazy, Suspense, useState, useEffect, useRef } from 'react'
import { Link, useParams } from 'react-router'
import { Mail, Menu, ChevronDown } from 'lucide-react'
import { Brand, Heading, Message, Notice } from '@/components/ui'
import { events } from '@/development/catalog'
import { operators, assignedEvents } from '@/development/operations'
import { navigation, roles } from './navigation'
const Admin = lazy(() => import('../admin/Admin'))
const Cash = lazy(() => import('../representatives/Cash'))
const Scanner = lazy(() => import('../accreditation/Scanner'))
export default function Operations() {
  const { role = '', view, id } = useParams()
  const [open, toggle] = useState(false),
    [profile, show] = useState(false),
    [compact, collapse] = useState(false)
  const main = useRef<HTMLElement>(null)
  useEffect(() => {
    main.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [role, view, id])
  const nav = navigation(role),
    page = view ?? nav[0][0],
    base = '/ops/' + role
  const admin = role === 'admin',
    staff = role === 'efectivo' || role === 'acreditacion'
  const title =
    admin && page === 'editor'
      ? 'Editor de eventos'
      : role === 'acreditacion' && ['manual', 'duplicada'].includes(page)
        ? 'Control de ingreso'
        : nav.find(([key]) => key === page)?.[2]
  if (!Object.hasOwn(roles, role) || !title) return <Message title="Acceso no autorizado" />
  const list = assignedEvents(role)
  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="between mx-auto max-w-[1536px] px-4 py-3 lg:px-8">
          <Brand />
          <span className="muted hidden lg:block">{events[0].organizer}</span>
          <div className="row relative">
            {admin && (
              <Link
                className="secondary px-3 max-[370px]:hidden"
                aria-label="Notificaciones"
                to={base + '/notificaciones'}
              >
                <Mail size={17} />
              </Link>
            )}
            <button
              className="secondary max-[370px]:px-2"
              aria-expanded={profile}
              onClick={() => show(!profile)}
            >
              {operators[role]}
              <ChevronDown size={14} />
            </button>
            {profile && (
              <div className="panel stack absolute right-0 top-full z-20 w-56 p-4 shadow-md">
                <Link className="secondary" to="/">
                  Ir al sitio
                </Link>
                <Link className="primary" to="/auth/personal">
                  Salir
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>
      <div
        className={
          'mx-auto grid max-w-[1480px] items-start gap-4 px-4 py-6 lg:gap-6 lg:px-8 ' +
          (compact ? 'lg:grid-cols-[88px_1fr]' : 'lg:grid-cols-[276px_1fr]')
        }
      >
        <aside className={'panel p-7 ' + (compact ? 'lg:px-3' : '')}>
          <div className="between lg:flex-nowrap lg:gap-4">
            <button
              className="secondary order-last lg:hidden"
              aria-expanded={open}
              aria-label="Menú operativo"
              onClick={() => toggle(!open)}
            >
              <Menu size={18} />
            </button>
            <button
              className="secondary hidden lg:flex"
              aria-label="Plegar navegación"
              onClick={() => collapse(!compact)}
            >
              <Menu size={18} />
            </button>
            <div className={compact ? 'lg:hidden' : 'grow'}>
              <span className="eyebrow block tracking-widest">Espacio operativo</span>
              <h2 className="mt-1 text-lg">{roles[role]}</h2>
            </div>
          </div>
          <nav
            className={(open ? 'grid' : 'hidden') + ' mt-2 gap-1 border-t border-line pt-1 lg:grid'}
          >
            {nav.map(([key, label, , Icon], i) => (
              <div key={key}>
                {(i === 0 || (admin && ['organizaciones', 'notificaciones'].includes(key))) && (
                  <h3
                    className={
                      'my-1 px-2 text-xs uppercase tracking-wide text-muted ' +
                      (compact ? 'lg:hidden' : '')
                    }
                  >
                    {i === 0
                      ? staff
                        ? role === 'efectivo'
                          ? 'Cobro y emisión'
                          : 'Ingreso'
                        : admin
                          ? 'Operación'
                          : 'Eventos asignados'
                      : key === 'organizaciones'
                        ? 'Equipo'
                        : 'Control'}
                  </h3>
                )}
                <Link
                  title={label}
                  aria-label={label}
                  aria-current={key === page ? 'page' : undefined}
                  className={
                    'btn w-full justify-start lg:px-4 text-muted aria-[current=page]:bg-blue-50 aria-[current=page]:text-action ' +
                    (compact ? 'lg:justify-center lg:px-0' : '')
                  }
                  to={base + '/' + key}
                  onClick={() => toggle(false)}
                >
                  <Icon size={16} />
                  <span className={compact ? 'lg:hidden' : ''}>{label}</span>
                </Link>
              </div>
            ))}
          </nav>
        </aside>
        <main tabIndex={-1} className="outline-none [&_h1]:mt-1" ref={main}>
          <Heading label="Entorno de revisión" title={title}>
            {staff
              ? 'Vista local con operaciones simuladas, sin conexiones reales.'
              : 'Administrá eventos, ventas y accesos con datos ficticios.'}
          </Heading>
          <Suspense fallback={<Notice>Cargando…</Notice>}>
            {role === 'efectivo' ? (
              <Cash events={list} view={page} />
            ) : role === 'acreditacion' ? (
              <Scanner key={page} events={list} view={page} />
            ) : (
              <Admin
                key={role + '/' + page + '/' + id}
                events={list}
                admin={admin}
                view={page}
                id={id}
              />
            )}
          </Suspense>
        </main>
      </div>
    </>
  )
}
