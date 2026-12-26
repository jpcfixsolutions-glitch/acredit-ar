import { Component, Suspense, lazy, type ReactNode } from 'react'
import { Routes, Route } from 'react-router'
import Site from '@/layouts/Site'
import { Notice, Message } from '@/components/ui'
import type { Catalog } from '@/features/events/model'
import { useCatalog } from '@/services/catalog'
import Home from '@/features/home/Home'
import Info from '@/features/home/Info'
const Design = import.meta.env.LOCAL_REVIEW
  ? lazy(() => import('@/development/Design'))
  : Unavailable
const EventPage = import.meta.env.LOCAL_REVIEW
  ? lazy(() => import('@/features/events/EventPage'))
  : Unavailable
const Auth = import.meta.env.LOCAL_REVIEW ? lazy(() => import('@/features/auth/Auth')) : Unavailable
const Checkout = import.meta.env.LOCAL_REVIEW
  ? lazy(() => import('@/features/checkout/Checkout'))
  : Unavailable
const Account = import.meta.env.LOCAL_REVIEW
  ? lazy(() => import('@/features/account/Account'))
  : Unavailable
const Operations = import.meta.env.LOCAL_REVIEW
  ? lazy(() => import('@/features/operations/Operations'))
  : Unavailable
function Unavailable() {
  return <Message title="Función todavía no disponible" />
}
class Boundary extends Component<{ children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? (
      <Notice error>
        No se pudo abrir la página. <a href="/">Volvé a intentarlo</a>.
      </Notice>
    ) : (
      this.props.children
    )
  }
}
const loading = (
  <div className="wrap py-8">
    <Notice>Cargando información…</Notice>
  </div>
)
export default function App() {
  const catalog = useCatalog()
  if (catalog.isError)
    return (
      <Notice error>
        No pudimos cargar los eventos. <button onClick={() => catalog.refetch()}>Reintentar</button>
      </Notice>
    )
  return catalog.data ? <Pages catalog={catalog.data} /> : loading
}
export function Pages({ catalog }: { catalog: Catalog }) {
  return (
    <Boundary>
      <Suspense fallback={loading}>
        <Routes>
          {import.meta.env.LOCAL_REVIEW && (
            <Route path="/ops/:role/:view?/:id?" element={<Operations />} />
          )}
          <Route element={<Site catalog={catalog} />}>
            {import.meta.env.LOCAL_REVIEW && <Route path="sistema" element={<Design />} />}
            <Route index element={<Home />} />
            <Route path="eventos" element={<Home catalog />} />
            <Route path="eventos/:slug" element={<EventPage />} />
            <Route path="auth/:mode" element={<Auth />} />
            <Route path="compra/:step/:status?" element={<Checkout />} />
            <Route path="cuenta/:section?/:id?" element={<Account />} />
            <Route path="estado/:state" element={<Info />} />
            <Route path=":page" element={<Info />} />
            <Route path="*" element={<Info />} />
          </Route>
        </Routes>
      </Suspense>
    </Boundary>
  )
}
