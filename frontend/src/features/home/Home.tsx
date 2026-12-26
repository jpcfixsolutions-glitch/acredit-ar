import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import {
  Search,
  ArrowRight,
  MapPin,
  CalendarDays,
  LayoutGrid,
  ChevronDown,
  ScanLine,
  ShieldCheck,
  X,
} from 'lucide-react'
import { useSite } from '@/layouts/Site'
import { Badge, Field, Notice } from '@/components/ui'
import { amount, dateLabel, eventUrl, type Listing } from '@/features/events/model'
import { Faq } from './Info'

const normalize = (value: string) =>
  value.normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase()
function EventCard({ event: e }: { event: Listing }) {
  const price = Math.min(...e.tiers.map((t) => t.cents))
  return (
    <article className="relative flex flex-col overflow-hidden rounded-xl border border-line bg-white shadow-card transition-shadow hover:shadow-md">
      <img
        className="h-44 w-full object-cover"
        alt=""
        src={e.image}
        width={400}
        height={176}
        loading="lazy"
      />
      <div className="absolute left-4 top-4">
        <Badge>{e.status}</Badge>
      </div>
      <div className="flex grow flex-col px-5 pt-4">
        <p className="eyebrow mb-1.5 tracking-[.12em]">{e.category}</p>
        <h3 className="min-h-[53px] text-card">
          <Link className="after:absolute after:inset-0 hover:text-action" to={eventUrl(e)}>
            {e.name}
          </Link>
        </h3>
        <div className="muted my-2 mb-4 grid gap-2">
          <p className="row">
            <CalendarDays size={16} />
            {dateLabel(e.date)}
          </p>
          <p className="row">
            <MapPin size={16} />
            {e.city}, {e.country ?? 'Argentina'}
          </p>
        </div>
        <div className="between section mt-auto py-3">
          <div>
            <p className="muted">Desde</p>
            <strong className="text-[17px]">{price ? amount(price) : 'Gratis'}</strong>
          </div>
          <Link
            className="btn relative bg-blue-50 px-3 text-action hover:bg-blue-100"
            to={eventUrl(e)}
          >
            Ver evento <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </article>
  )
}
function Cards({ events }: { events: Listing[] }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {events.map((e) => (
        <EventCard key={e.slug} event={e} />
      ))}
    </div>
  )
}
function Guide() {
  return (
    <>
      <section className="panel p-6 sm:p-9">
        <p className="eyebrow">Tu entrada, sin vueltas</p>
        <h2 className="headline mt-2">Del evento al ingreso, en tres pasos</h2>
        <div className="mt-6 grid gap-6 sm:grid-cols-3">
          {(
            [
              [Search, 'Encontrá tu evento', 'Buscá por fecha, categoría o ubicación.'],
              [ShieldCheck, 'Comprá con claridad', 'Consultá el importe final antes de confirmar.'],
              [ScanLine, 'Ingresá con tu QR', 'Encontrá tus entradas confirmadas en Mi cuenta.'],
            ] as const
          ).map(([Icon, title, text]) => (
            <div key={title} className="grid gap-2">
              <span className="grid size-11 place-items-center rounded-lg bg-blue-50 text-action">
                <Icon size={20} />
              </span>
              <h3 className="mt-1">{title}</h3>
              <p className="muted">{text}</p>
            </div>
          ))}
        </div>
      </section>
      <h2 className="headline mb-4 mt-12">Preguntas frecuentes</h2>
      <Faq />
    </>
  )
}
export default function Home({ catalog = false }: { catalog?: boolean }) {
  const { events, hero } = useSite()
  const [query, setQuery] = useSearchParams(),
    [open, setOpen] = useState(false)
  const filters = [
    ['category', 'Categoría', 'Todas', LayoutGrid],
    ['city', 'Ubicación', 'Cualquier lugar', MapPin],
    ['date', 'Fecha', 'Cualquier fecha', CalendarDays],
  ] as const
  const criteria = Object.fromEntries(query)
  const value = (e: Listing, k: 'date' | 'category' | 'city') =>
    k === 'date' ? e.date.slice(0, 7) : e[k]
  const term = normalize(criteria.q ?? '')
  const filtered = events.filter(
    (e) =>
      normalize(e.name + ' ' + e.organizer).includes(term) &&
      filters.every(([key]) => !criteria[key] || criteria[key] === value(e, key)),
  )
  const active = !!(criteria.q || filters.some(([k]) => criteria[k]))
  const featured = events.filter((e) => e.featured)
  return (
    <>
      {!catalog && (
        <section className="relative isolate bg-navy text-white">
          {hero && (
            <img
              src={hero}
              width={1600}
              height={600}
              fetchPriority="high"
              alt=""
              className="absolute inset-0 -z-20 size-full object-cover object-[65%_53%] max-sm:opacity-60"
            />
          )}
          <div className="absolute inset-0 -z-10 bg-linear-to-r from-[#07142d] via-[#07142d]/70 to-transparent" />
          <div className="wrap pb-16 pt-10 sm:pb-24 sm:pt-12">
            <h1 className="text-4xl leading-[1.06] tracking-[-.045em] sm:text-6xl lg:text-[64px]">
              Tu próximo evento
              <br />
              <span className="text-sky-brand">empieza acá.</span>
            </h1>
            <p className="mt-4 max-w-[585px] text-balance leading-[1.65] text-[#e0eaff] sm:text-[17px]">
              Encontrá congresos, convenciones y encuentros profesionales. Conseguí tus entradas de
              forma simple y segura.
            </p>
            <Link className="primary mt-6 min-h-12 px-6" to="/eventos">
              Explorar eventos <ArrowRight size={18} />
            </Link>
          </div>
        </section>
      )}
      <div className={'wrap relative ' + (catalog ? 'pt-10' : 'pb-12 -mt-7 sm:-mt-13')}>
        {catalog && (
          <>
            <p className="eyebrow text-sm">Agenda acredit.ar</p>
            <h1 className="mb-6 mt-2 text-4xl tracking-normal">Catálogo de eventos</h1>
          </>
        )}
        <form
          key={query.toString()}
          className="grid grid-cols-[1fr_auto] gap-3 rounded-xl border border-line bg-white p-4 shadow-search lg:grid-cols-[1.45fr_1fr_1fr_1fr_auto] lg:items-end lg:px-6 lg:py-5 [&_.control]:font-normal"
          onSubmit={(ev) => {
            ev.preventDefault()
            const values = new URLSearchParams()
            new FormData(ev.currentTarget).forEach((v, k) => {
              if (String(v).trim()) values.set(k, String(v).trim())
            })
            setQuery(values)
            setOpen(false)
            requestAnimationFrame(() => document.getElementById('results')?.scrollIntoView())
          }}
        >
          <Field label="Buscar evento">
            <span className="relative flex items-center">
              <Search className="absolute left-3 text-muted" size={17} />
              <input
                name="q"
                defaultValue={criteria.q}
                className="control pl-9"
                placeholder="Nombre…"
              />
            </span>
          </Field>
          <button
            type="button"
            className="secondary self-end max-[360px]:px-2 lg:hidden"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            Filtros <ChevronDown size={15} />
          </button>
          <div
            className={(open ? 'grid' : 'hidden') + ' col-span-2 gap-3 sm:grid-cols-3 lg:contents'}
          >
            {filters.map(([key, label, all, Icon]) => (
              <Field key={key} label={label}>
                <span className="relative flex items-center">
                  <Icon size={17} className="pointer-events-none absolute left-3 text-muted" />
                  <select
                    name={key}
                    defaultValue={criteria[key]}
                    className="control appearance-none pl-9 pr-8"
                  >
                    <option value="">{all}</option>
                    {[...new Set(events.map((e) => value(e, key)))].map((v) => (
                      <option value={v} key={v}>
                        {key === 'date'
                          ? new Date(v + '-15').toLocaleDateString('es-AR', {
                              month: 'long',
                              year: 'numeric',
                            })
                          : v}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={14}
                    className="pointer-events-none absolute right-3 text-muted"
                  />
                </span>
              </Field>
            ))}
          </div>
          <button className="primary col-span-2 lg:col-span-1 lg:px-6">
            <Search size={17} />
            Buscar
          </button>
        </form>
        {active && (
          <div className="row mt-4">
            {Object.entries(criteria)
              .filter(([key]) => ['q', 'city', 'date', 'category'].includes(key))
              .map(([key, v]) => (
                <button
                  key={key}
                  className="secondary"
                  onClick={() => {
                    query.delete(key)
                    setQuery(query)
                  }}
                >
                  {v}
                  <X size={14} />
                </button>
              ))}
          </div>
        )}
        {!active && !catalog && featured.length > 0 && (
          <>
            <h2 className="headline mb-4 pt-8">Eventos destacados</h2>
            <Cards events={featured} />
          </>
        )}
        <section id="results" className="scroll-mt-8 pb-12 pt-9">
          <div className="between mb-5">
            <div>
              <h2 className="headline">
                {active
                  ? 'Resultados de búsqueda'
                  : catalog
                    ? 'Todos los eventos'
                    : 'Próximos eventos'}
              </h2>
              {(active || catalog) && (
                <p className="muted mt-1.5" role="status">
                  {filtered.length}{' '}
                  {filtered.length === 1 ? 'evento encontrado' : 'eventos encontrados'}
                </p>
              )}
            </div>
            {active ? (
              <button className="secondary" onClick={() => setQuery({})}>
                Limpiar filtros
              </button>
            ) : (
              !catalog && (
                <Link className="link" to="/eventos">
                  Ver todos los eventos <ArrowRight size={17} />
                </Link>
              )
            )}
          </div>
          {filtered.length ? (
            <Cards events={catalog || active ? filtered : filtered.slice(0, 3)} />
          ) : (
            <Notice>
              {active
                ? 'No encontramos eventos. Probá con otros filtros.'
                : 'Todavía no hay eventos publicados. La venta no está habilitada.'}
            </Notice>
          )}
        </section>
        {!catalog && <Guide />}
      </div>
    </>
  )
}
