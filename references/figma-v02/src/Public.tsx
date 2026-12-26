import { useState, type FormEvent } from "react";
import {
  primary,
  secondary,
  btn,
  Brand,
  wrap,
  Badge,
  Icon,
  Field,
  input,
  Photo,
  panel,
} from "./ui";
import { type EventItem, dateLabel, money, within, quote, onSale } from "./model";
const faqs = [
  [
    "¿Necesito una cuenta para comprar?",
    "Podés explorar todos los eventos sin registrarte. Te pediremos que ingreses a tu cuenta para continuar con la reserva.",
  ],
  [
    "¿Puedo comprar entradas para otras personas?",
    "Sí. Completá los datos de cada asistente durante la compra. Cada persona tendrá una entrada individual.",
  ],
  [
    "¿Cómo recibo mis entradas?",
    "Cuando se confirme el pago, estarán disponibles en Mi cuenta → Mis entradas. Para ingresar, presentá el QR desde tu celular.",
  ],
  [
    "¿Cómo coordino un pago en efectivo?",
    "Si el evento admite efectivo, te mostramos el representante autorizado. Contactarlo no confirma una reserva ni emite entradas.",
  ],
];
export function Faq() {
  return (
    <div className="divide-y divide-line rounded-xl border border-line bg-white">
      {faqs.map(([q, a]) => (
        <details key={q} className="group px-5">
          <summary className="flex min-h-13 list-none items-center justify-between gap-4 py-3 text-sm font-semibold">
            {q}
            <Icon name="down" size={16} />
          </summary>
          <p className="pb-4 text-sm leading-relaxed text-muted">{a}</p>
        </details>
      ))}
    </div>
  );
}
function Card({ e }: { e: EventItem }) {
  const rows = quote(e, {})
    .rows.filter((t) => t.visible && t.active)
    .sort((a, b) => a.price - b.price);
  const from = rows.find((t) => t.available) || rows[0];
  const status =
    !within(e.start, e.end) &&
    ["Publicado", "Venta activa", "Entradas disponibles", "Preventa"].includes(e.status)
      ? e.start && Date.parse(e.start) > Date.now()
        ? "Próximamente"
        : "Venta cerrada"
      : e.sold + e.reserved >= e.capacity && e.status !== "Evento cancelado"
        ? "Agotado"
        : onSale(e)
          ? !from?.available
            ? "Agotado"
            : !from.price
              ? "Evento gratuito"
              : e.status
          : e.status;
  return (
    <article className="group flex transition-shadow hover:shadow-md min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-white shadow-[0_2px_5px_#142a4610]">
      <div className="relative">
        <a href={`#/evento/${e.id}`} aria-label={e.name} className="block">
          <Photo name={e.image} style="h-44" />
        </a>
        <div className="absolute top-4 left-4">
          <Badge>{status}</Badge>
        </div>
      </div>
      <div className="flex flex-1 flex-col px-5 pt-4">
        <p className="mb-1.5 text-xs font-bold tracking-[.12em] text-action uppercase">
          {e.category}
        </p>
        <h3 className="min-h-[53px] font-display text-[20px] leading-[1.28] font-extrabold tracking-[-.025em]">
          <a className="hover:text-action" href={`#/evento/${e.id}`}>
            {e.name}
          </a>
        </h3>
        <div className="mt-2 grid gap-2 text-sm text-muted">
          <span className="flex items-center gap-2">
            <Icon name="calendar" size={16} />
            {dateLabel(e.date)}
          </span>
          <span className="flex items-center gap-2">
            <Icon name="pin" size={16} />
            {e.mode === "Virtual" ? "Virtual" : e.city + ", " + e.country}
          </span>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-line py-3">
          <div>
            <p className="text-sm text-muted">Desde</p>
            <strong className="text-[17px]">
              {from ? (from.price ? money(from.price, from.currency) : "Gratis") : "A confirmar"}
            </strong>
          </div>
          <a
            href={`#/evento/${e.id}`}
            className={`${btn} bg-blue-50 px-3 text-action hover:bg-blue-100`}
          >
            Ver evento <Icon name="arrow" size={15} />
          </a>
        </div>
      </div>
    </article>
  );
}
export function PublicHome({ events, catalog }: { events: EventItem[]; catalog: boolean }) {
  const [expanded, expand] = useState(false);
  const featured = events
    .filter((e) => e.feature && !e.featureOff && within(e.featureStart, e.featureEnd))
    .sort((a, b) => a.feature! - b.feature!);
  const initial = { q: "", category: "", city: "", date: "" };
  const [filters, setFilters] = useState(initial);
  const [applied, setApplied] = useState(initial);
  const f = applied,
    active = Object.values(f).some(Boolean);
  const shown = events.filter(
    (e) =>
      (!f.q ||
        `${e.name} ${e.organizer}`
          .toLocaleLowerCase("es")
          .includes(f.q.trim().toLocaleLowerCase("es"))) &&
      (!f.category || f.category === e.category) &&
      (!f.city || f.city === e.city) &&
      (!f.date || e.date.slice(0, 7) === f.date),
  );
  function search(ev: FormEvent) {
    ev.preventDefault();
    expand(false);
    setApplied({ ...filters });
    requestAnimationFrame(() =>
      document
        .getElementById("resultados")
        ?.scrollIntoView({ block: "start", behavior: "instant" }),
    );
  }
  return (
    <>
      {!catalog && (
        <section className="relative isolate overflow-hidden bg-[#06122c] text-white">
          <div className="absolute inset-0 -z-10 bg-[url('/images/auditorio.webp')] bg-cover bg-[65%_53%] max-sm:opacity-60" />
          <div className="absolute inset-0 -z-10 bg-linear-to-r from-[#07142d] via-[#07142d]/70 to-transparent" />
          <div className={`${wrap} pt-10 pb-16 sm:pt-12 sm:pb-24`}>
            <h1 className="font-display text-4xl leading-[1.06] font-extrabold tracking-[-.045em] sm:text-6xl lg:text-[64px]">
              Tu próximo evento
              <br />
              <span className="text-[#85cfff]">empieza acá.</span>
            </h1>
            <p className="mt-4 max-w-[585px] text-balance text-[16px] leading-[1.65] text-[#e0eaff] sm:text-[17px]">
              Encontrá congresos, convenciones y encuentros profesionales. Conseguí tus entradas de
              forma simple y segura.
            </p>
            <a href="#/eventos" className={`${primary} mt-6 min-h-12 px-6`}>
              Explorar eventos <Icon name="arrow" size={18} />
            </a>
          </div>
        </section>
      )}
      <div className={`${wrap} relative ${catalog ? "pt-10" : "-mt-7 sm:-mt-13"}`}>
        {catalog && (
          <>
            <p className="text-sm font-bold tracking-widest text-action uppercase">
              Agenda acredit.ar
            </p>
            <h1 className="mt-2 mb-6 font-display text-4xl font-extrabold">Catálogo de eventos</h1>
          </>
        )}
        <form
          onSubmit={search}
          className="grid gap-3 rounded-xl border border-line bg-white p-4 shadow-[0_8px_24px_#142a4612] grid-cols-[1fr_auto] lg:grid-cols-[1.45fr_1fr_1fr_1fr_auto] lg:items-end lg:gap-3 lg:px-6 lg:py-5 [&_input]:font-normal [&_select]:font-normal"
        >
          <Field label="Buscar evento">
            <span className="relative flex items-center">
              <span className="pointer-events-none absolute left-3 text-muted">
                <Icon name="search" size={17} />
              </span>
              <input
                className={`${input} pl-9`}
                placeholder="Nombre…"
                value={filters.q}
                onChange={(e) => setFilters({ ...filters, q: e.target.value })}
              />
            </span>
          </Field>
          <button
            type="button"
            aria-expanded={expanded}
            className={`${secondary} self-end lg:hidden`}
            onClick={() => expand(!expanded)}
          >
            Filtros <Icon name="down" size={15} />
          </button>
          <div
            className={`${expanded ? "grid" : "hidden"} col-span-2 gap-3 sm:grid-cols-3 lg:contents`}
          >
            {(
              [
                [
                  "category",
                  "Categoría",
                  "Todas",
                  "grid",
                  [...new Set(events.map((e) => e.category))],
                ],
                [
                  "city",
                  "Ubicación",
                  "Cualquier lugar",
                  "pin",
                  [...new Set(events.map((e) => e.city))],
                ],
                [
                  "date",
                  "Fecha",
                  "Cualquier fecha",
                  "calendar",
                  [...new Set(events.map((e) => e.date.slice(0, 7)))].sort(),
                ],
              ] as const
            ).map(([k, label, all, icon, options]) => (
              <Field key={k} label={label}>
                <span className="relative flex items-center">
                  <span className="pointer-events-none absolute left-3 text-muted">
                    <Icon name={icon} size={17} />
                  </span>
                  <select
                    className={`${input} appearance-none pr-8 pl-9`}
                    value={filters[k]}
                    onChange={(e) => setFilters({ ...filters, [k]: e.target.value })}
                  >
                    <option value="">{all}</option>
                    {options.map((v) => (
                      <option key={v} value={v}>
                        {k === "date"
                          ? new Intl.DateTimeFormat("es-AR", {
                              month: "long",
                              year: "numeric",
                            }).format(new Date(v + "-15"))
                          : v}
                      </option>
                    ))}
                  </select>
                  <span className="pointer-events-none absolute right-3 text-muted">
                    <Icon name="down" size={14} />
                  </span>
                </span>
              </Field>
            ))}
          </div>
          <button className={`${primary} col-span-2 lg:col-span-1 lg:px-6`}>
            <Icon name="search" size={17} /> Buscar
          </button>
        </form>
        {active && (
          <div className="mt-4 flex flex-wrap gap-2">
            {Object.entries(applied).map(
              ([key, value]) =>
                value && (
                  <button
                    key={key}
                    className={secondary}
                    onClick={() => {
                      const next = { ...applied, [key]: "" };
                      setFilters(next);
                      setApplied(next);
                    }}
                  >
                    {value}
                    <Icon name="x" size={14} />
                  </button>
                ),
            )}
          </div>
        )}
        {!active && !catalog && featured.length > 0 && (
          <section className="pt-8">
            <h2 className="mb-4 font-display text-3xl font-extrabold">Eventos destacados</h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((e) => (
                <Card key={e.id} e={{ ...e, image: e.promo || e.image }} />
              ))}
            </div>
          </section>
        )}
        <section id="resultados" className="scroll-mt-8 pt-9 pb-12">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-3xl leading-tight font-extrabold tracking-[-.035em]">
                {active
                  ? "Resultados de búsqueda"
                  : catalog
                    ? "Todos los eventos"
                    : "Próximos eventos"}
              </h2>
              {(active || catalog) && (
                <p className="mt-1.5 text-sm text-muted">
                  {active || catalog
                    ? `${shown.length} ${shown.length === 1 ? "evento encontrado" : "eventos encontrados"}`
                    : "Encontrá tu próximo encuentro profesional."}
                </p>
              )}
            </div>
            {active ? (
              <button
                className={secondary}
                onClick={() => {
                  setApplied(initial);
                  setFilters(initial);
                }}
              >
                Limpiar filtros
              </button>
            ) : (
              !catalog && (
                <a href="#/eventos" className={`${btn} text-action hover:bg-blue-50 px-0`}>
                  Ver todos los eventos <Icon name="arrow" size={17} />
                </a>
              )
            )}
          </div>
          {shown.length ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {(catalog || active ? shown : shown.slice(0, 3)).map((e) => (
                <Card key={e.id} e={e} />
              ))}
            </div>
          ) : (
            <div className={`${panel} text-center`}>
              <Icon name="search" />
              <h3 className="mt-2 font-bold">No encontramos eventos</h3>
              <p className="mt-1 text-sm text-muted">Probá con otro nombre o cambiá los filtros.</p>
            </div>
          )}
        </section>
        {!catalog && (
          <>
            <section className="mb-12 rounded-2xl border border-line bg-white p-6 sm:p-9">
              <p className="text-xs font-extrabold tracking-[.16em] text-action uppercase">
                Tu entrada, sin vueltas
              </p>
              <h2 className="mt-2 font-display text-3xl font-extrabold">
                Del evento al ingreso, en tres pasos
              </h2>
              <div className="mt-6 grid gap-5 md:grid-cols-3">
                {[
                  ["search", "Encontrá tu evento", "Buscá por fecha, categoría o ubicación."],
                  [
                    "shield",
                    "Comprá con claridad",
                    "Consultá el importe final antes de confirmar.",
                  ],
                  ["scan", "Ingresá con tu QR", "Encontrá las entradas confirmadas en Mi cuenta."],
                ].map(([icon, t, d]) => (
                  <div key={t}>
                    <span className="mb-3 grid size-11 place-items-center rounded-lg bg-blue-50 text-action">
                      <Icon name={icon} />
                    </span>
                    <h3 className="font-bold">{t}</h3>
                    <p className="mt-1 text-sm text-muted">{d}</p>
                  </div>
                ))}
              </div>
            </section>
            <section className="mb-14">
              <h2 className="mb-4 font-display text-3xl font-extrabold">Preguntas frecuentes</h2>
              <Faq />
            </section>
          </>
        )}
      </div>
    </>
  );
}
export function Footer() {
  return (
    <footer className="bg-navy py-10 text-white">
      <div className={`${wrap} grid gap-7 sm:grid-cols-[1.6fr_1fr_1fr]`}>
        <div>
          <a href="#/">
            <Brand dark />
          </a>
          <p className="mt-3 text-sm text-slate-300">Servicios de acreditaciones para eventos.</p>
        </div>
        <div>
          <strong className="text-sm">Plataforma</strong>
          <div className="mt-1 grid text-sm text-slate-300">
            {[
              ["eventos", "Eventos"],
              ["acerca", "Qué es acredit.ar"],
              ["ayuda", "Ayuda y contacto"],
              ["demo", "Recorridos de demostración"],
            ].map(([h, t]) => (
              <a className="flex min-h-11 items-center hover:text-white" key={h} href={`#/${h}`}>
                {t}
              </a>
            ))}
          </div>
        </div>
        <div>
          <strong className="text-sm">Información legal</strong>
          <div className="mt-1 grid text-sm text-slate-300">
            {[
              ["terminos", "Términos y condiciones"],
              ["privacidad", "Política de privacidad"],
              ["sistema", "Sistema de diseño"],
            ].map(([h, t]) => (
              <a className="flex min-h-11 items-center hover:text-white" key={h} href={`#/${h}`}>
                {t}
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
