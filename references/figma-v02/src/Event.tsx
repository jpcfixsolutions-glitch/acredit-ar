import { useState, type ReactNode } from "react";
import {
  Badge,
  Dialog,
  Icon,
  Notice,
  Photo,
  Qty,
  btn,
  primary,
  secondary,
  panel,
  wrap,
} from "./ui";
import {
  type Quote,
  type EventItem,
  money,
  locationOf,
  schedule,
  phase,
  onSale,
  countOpen,
} from "./model";
export function Totals({ q }: { q: Quote }) {
  return (
    <dl aria-live="polite" className="grid gap-2 border-t border-line pt-4 text-sm tabular-nums">
      {[
        ["Cantidad de entradas", q.count],
        ["Subtotal", money(q.amount, q.currency)],
        ["Cargos adicionales", money(0, q.currency)],
        ["Total", money(q.amount, q.currency)],
      ].map(([t, v]) => (
        <div
          key={t}
          className="flex flex-wrap justify-between gap-1 last:mt-1 last:border-t last:border-line last:pt-3 last:text-lg last:font-bold"
        >
          <dt>{t}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}
export function Selector({
  event: e,
  q,
  change,
  next,
}: {
  event: EventItem;
  q: Quote;
  change: (id: string, n: number) => void;
  next?: () => void;
}) {
  return (
    <section className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-2xl font-extrabold">Entradas</h2>
        <Badge>{onSale(e) ? `${countOpen(e)} disponibles` : e.status}</Badge>
      </div>
      <p className="text-sm text-muted">
        Máximo {e.limit} por compra. La selección no garantiza una reserva.
      </p>
      {q.rows
        .filter((t) => (t.visible && t.active) || t.qty)
        .map((t) => {
          const max = Math.min(
            t.max,
            t.available,
            e.limit - q.count + t.qty,
            countOpen(e) - q.count + t.qty,
          );
          const mixed = q.count > 0 && q.currency !== t.currency;
          return (
            <div key={t.id} className="grid gap-2 border-t border-line pt-4">
              <strong>
                {t.name} {phase(e, t.id)?.name}
              </strong>
              <p className="text-sm text-muted">
                {[t.description, t.benefits, t.requirements].filter(Boolean).join(" · ")}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold">
                  {t.price ? money(t.price, t.currency) : "Gratis"}
                </span>
                {t.available || t.qty ? (
                  <Qty
                    label={t.name}
                    value={t.qty}
                    max={mixed || max < t.min ? 0 : max}
                    change={(v) => change(t.id, v < t.min ? (v > t.qty ? t.min : 0) : v)}
                  />
                ) : (
                  <span className="text-sm text-muted">No disponible</span>
                )}
              </div>
              {mixed && <small>Elegí una sola moneda por compra.</small>}
              {!!t.qty && (
                <p className="text-right text-sm text-muted">
                  Subtotal: {money(t.price * t.qty, t.currency)}
                </p>
              )}
            </div>
          );
        })}
      <Totals q={q} />
      {next && (
        <button disabled={!q.valid} className={`${primary} min-h-12`} onClick={next}>
          Continuar con la compra <Icon name="arrow" />
        </button>
      )}
    </section>
  );
}
export function EventPage({
  event: e,
  children,
  mobile,
}: {
  event: EventItem;
  children: ReactNode;
  mobile?: ReactNode;
}) {
  const [share, setShare] = useState("");
  const url = location.href.split("#")[0] + "#/evento/" + (e.slug || e.id);
  const virtual = e.mode === "Virtual";
  return (
    <div className={`${wrap} py-6 pb-32 lg:pb-12`}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <a href="#/eventos" className="text-sm font-semibold text-action">
          ‹ Todos los eventos
        </a>
        <button className={secondary} onClick={() => setShare("Compartir evento")}>
          Compartir <Icon name="arrow" size={16} />
        </button>
      </div>
      <header className="relative isolate overflow-hidden rounded-xl bg-navy text-white">
        <div className="absolute inset-0 -z-20">
          <Photo name={e.image} style="h-full" />
        </div>
        <div className="absolute inset-0 -z-10 bg-linear-to-r from-navy via-navy/90 to-navy/40" />
        <div className="grid gap-4 p-6 lg:p-10">
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <Badge>{e.status}</Badge>
            {e.category} · {e.mode}
          </div>
          <h1 className="max-w-3xl font-display text-3xl font-extrabold tracking-tight lg:text-5xl">
            {e.name}
          </h1>
          <div className="flex flex-wrap gap-4 text-sm">
            <span className="flex items-center gap-2">
              <Icon name="calendar" />
              {schedule(e)}
            </span>
            <span className="flex items-center gap-2">
              <Icon name="pin" />
              {locationOf(e)}
            </span>
          </div>
        </div>
      </header>
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(22rem,1fr)]">
        <div className={`${panel} grid gap-6`}>
          <div className="flex items-center gap-3">
            {e.logo ? (
              <img className="size-12 object-contain" src={e.logo} alt="" />
            ) : (
              <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-blue-50 font-bold text-action">
                {e.organizer
                  .split(" ")
                  .slice(0, 2)
                  .map((s) => s[0])}
              </span>
            )}
            <div>
              <p className="text-sm text-muted">Organiza</p>
              <strong>{e.organizer}</strong>
            </div>
          </div>
          {[
            ["Sobre el evento", e.description],
            ["Programa por jornada", e.program],
            ["Disertantes", e.speakers],
            ["Patrocinadores", e.sponsors],
            ["Ubicación", virtual ? "" : [e.address, locationOf(e)].filter(Boolean).join(" · ")],
            ["Preguntas frecuentes", e.faq],
            ["Condiciones de inscripción y cancelación", e.policy],
            [
              "Contacto del organizador",
              [e.contact, e.phone, e.social].filter(Boolean).join(" · "),
            ],
          ].map(
            ([label, text]) =>
              text && (
                <section key={label} className="border-t border-line pt-5">
                  <h2 className="mb-2 font-display text-xl font-extrabold">{label}</h2>
                  {label === "Disertantes" && e.portrait && (
                    <img
                      className="mb-2 size-20 rounded-full object-cover"
                      src={e.portrait}
                      alt=""
                    />
                  )}
                  {label === "Patrocinadores" && e.sponsorLogo && (
                    <img className="mb-2 h-14 object-contain" src={e.sponsorLogo} alt="" />
                  )}
                  <p className="whitespace-pre-line leading-relaxed text-muted">{text}</p>
                  {label === "Ubicación" && (
                    <a
                      target="_blank"
                      rel="noreferrer"
                      className={`${btn} text-action`}
                      href={
                        "https://www.google.com/maps/dir/?api=1&destination=" +
                        encodeURIComponent(text)
                      }
                    >
                      Cómo llegar · Google Maps <Icon name="arrow" />
                    </a>
                  )}
                </section>
              ),
          )}
          {e.pdf && (
            <a href={e.pdf} download="programa.pdf" className={secondary}>
              Descargar programa PDF
            </a>
          )}
          <a href="#/ayuda" className="font-semibold text-action">
            Ayuda de acredit.ar
          </a>
        </div>
        <aside id="seleccion" className={`${panel} order-first lg:sticky lg:top-4 lg:order-last`}>
          {children}
        </aside>
      </div>
      {mobile}
      {share && (
        <Dialog title="Compartir evento" close={() => setShare("")}>
          <div className="grid gap-4">
            <p className="break-all text-sm">{url}</p>
            <button
              className={primary}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(url);
                  setShare("Enlace copiado");
                } catch {
                  setShare("Seleccioná el enlace y copialo manualmente.");
                }
              }}
            >
              Copiar enlace
            </button>
            <button
              className={secondary}
              onClick={() => setShare(`WhatsApp · Vista previa sin envío: ${e.name} — ${url}`)}
            >
              Compartir por WhatsApp
            </button>
            {share !== "Compartir evento" && <Notice>{share}</Notice>}
          </div>
        </Dialog>
      )}
    </div>
  );
}
