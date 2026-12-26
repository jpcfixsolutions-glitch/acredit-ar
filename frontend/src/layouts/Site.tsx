import { useEffect, useState, useRef, type Dispatch, type SetStateAction } from 'react'
import { Link, NavLink, Outlet, useLocation, useOutletContext } from 'react-router'
import { Menu, UserRound, X } from 'lucide-react'
import type { Cart } from '@/features/checkout/cart'
import type { Catalog } from '@/features/events/model'
import { Brand } from '@/components/ui'
type Session = Catalog & {
  cart: Cart
  setCart: Dispatch<SetStateAction<Cart>>
  signed: boolean
  signIn: () => void
  signOut: () => void
}
export const useSite = () => useOutletContext<Session>()
const menu = [
  ['/', 'Inicio'],
  ['/eventos', 'Eventos'],
  ['/acerca', 'Qué es acredit.ar'],
  ['/ayuda', 'Ayuda'],
]
function Header({ signed, back }: { signed: boolean; back?: string }) {
  const [expanded, toggle] = useState(false)
  const links = menu.map(([path, label]) => (
    <NavLink
      key={path}
      className="flex min-h-11 items-center text-sm font-semibold text-muted hover:text-action aria-[current=page]:text-action"
      to={path}
    >
      {label}
    </NavLink>
  ))
  const account = signed ? (
    <Link className="secondary" to="/cuenta">
      <UserRound size={17} />
      Mi cuenta
    </Link>
  ) : (
    <>
      <Link to="/auth/login" className="btn">
        Iniciar sesión
      </Link>
      <Link to="/auth/registro" className="primary">
        Registrarse
      </Link>
    </>
  )
  return (
    <header className="border-b border-line bg-white">
      <div className={back ? 'wrap between gap-3 py-4' : 'wrap between min-h-[73px] py-3'}>
        <Brand />
        {back ? (
          <>
            <Link className="btn px-0" to={back}>
              Volver al evento
            </Link>
            {signed && (
              <Link to="/cuenta" className="btn px-0">
                Mi cuenta
              </Link>
            )}
            <Link className="secondary" to="/ayuda">
              Ayuda
            </Link>
          </>
        ) : (
          <>
            <nav aria-label="Principal" className="hidden gap-7 lg:flex">
              {links}
            </nav>
            <div className="hidden gap-2 lg:flex">{account}</div>
            <button
              aria-label={expanded ? 'Cerrar menú' : 'Abrir menú'}
              className="secondary lg:hidden"
              onClick={() => toggle(!expanded)}
              aria-expanded={expanded}
            >
              {expanded ? <X size={20} /> : <Menu size={20} />}
            </button>
            {expanded && (
              <nav
                className="grid w-full gap-1 border-t border-line lg:hidden"
                onClick={() => toggle(false)}
              >
                {links}
                {account}
              </nav>
            )}
          </>
        )}
      </div>
    </header>
  )
}
function Footer() {
  return (
    <footer className="bg-navy text-white">
      <div className="wrap grid gap-8 py-10 sm:grid-cols-[1.6fr_1fr_1fr]">
        <div>
          <Brand dark />
          <p className="mt-3 text-sm">Servicios de acreditaciones para eventos.</p>
        </div>
        <div className="grid content-start text-sm">
          <strong className="mb-2">Plataforma</strong>
          {menu.slice(1).map(([path, label]) => (
            <Link key={path} className="py-3 hover:underline" to={path}>
              {path === '/ayuda' ? 'Ayuda y contacto' : label}
            </Link>
          ))}
        </div>
        <div className="grid content-start text-sm">
          <strong className="mb-2">Información legal</strong>
          <Link className="py-3 hover:underline" to="/terminos">
            Términos y condiciones
          </Link>
          <Link className="py-3 hover:underline" to="/privacidad">
            Política de privacidad
          </Link>
        </div>
      </div>
    </footer>
  )
}
export default function Site({ catalog }: { catalog: Catalog }) {
  const { pathname } = useLocation()
  const [cart, setCart] = useState<Cart>({ slug: '', units: [] })
  const [signed, setSigned] = useState(
    import.meta.env.LOCAL_REVIEW && pathname.startsWith('/cuenta'),
  )
  const main = useRef<HTMLElement>(null)
  useEffect(() => {
    main.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [pathname])
  const checkout =
    pathname.startsWith('/compra/') || (pathname.startsWith('/auth/') && !!cart.units.length)
  const session: Session = {
    ...catalog,
    cart,
    setCart,
    signed,
    signIn: () => setSigned(true),
    signOut: () => {
      setSigned(false)
      setCart({ slug: '', units: [] })
    },
  }
  return (
    <>
      <a className="sr-only focus:not-sr-only" href="#contenido">
        Saltar al contenido
      </a>
      <Header
        key={pathname}
        signed={signed || !!(checkout && cart.preview)}
        back={checkout ? (cart.slug ? '/eventos/' + cart.slug : '/eventos') : undefined}
      />
      <main id="contenido" tabIndex={-1} ref={main} className="outline-none">
        <Outlet context={session} />
      </main>
      {!checkout && <Footer />}
    </>
  )
}
