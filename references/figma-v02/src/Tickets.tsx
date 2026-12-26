import { useState } from "react";
import {
  type Order,
  ticketStatus,
  codeOf,
  locationOf,
  money,
  schedule,
  type EventItem,
} from "./model";
import { Badge, Brand, QR, Notice, Dialog, Photo, secondary, primary, saveText, panel } from "./ui";
export type Ticket = { o: Order; i: number; state: string };
export function ticketsFor(orders: Order[], events: EventItem[], scans: { code: string }[]) {
  return orders
    .filter((o) => o.status === "Pago aprobado")
    .flatMap((o) => o.people.map((_, i) => ({ o, i, state: ticketStatus(o, i, events, scans) })));
}
export function TicketList({ tickets }: { tickets: Ticket[] }) {
  const [filter, set] = useState("Próximas");
  const list = tickets.filter((t) => {
    const past = Date.parse(t.o.event.date) < Date.now();
    return (
      filter === "Todas" ||
      (filter === "Usadas"
        ? t.state === "Entrada utilizada"
        : filter === "Canceladas"
          ? /cancelad|anulada|bloqueada/i.test(t.state)
          : filter === "Anteriores"
            ? past
            : !past && t.state === "Entrada válida")
    );
  });
  return (
    <section className="grid gap-4">
      <div className="flex flex-wrap gap-2">
        {["Próximas", "Anteriores", "Usadas", "Canceladas", "Todas"].map((k) => (
          <button key={k} className={filter === k ? primary : secondary} onClick={() => set(k)}>
            {k}
          </button>
        ))}
      </div>
      {!list.length && <Notice>No hay entradas en esta categoría.</Notice>}
      {list.map(({ o, i, state }) => (
        <div key={codeOf(o, i)} className={`${panel} flex flex-wrap items-center gap-4`}>
          <Photo name={o.event.image} style="hidden size-24 rounded-lg sm:block" />
          <div className="min-w-0 flex-1 basis-52">
            <Badge>{state}</Badge>
            <h2 className="mt-2 font-bold">{o.event.name}</h2>
            <p className="text-sm text-muted">{schedule(o.event)}</p>
            <strong className="text-sm">
              {o.people[i].first} {o.people[i].last} · {o.tiers[i]}
            </strong>
          </div>
          <a className={primary} href={`#/cuenta/entrada/${codeOf(o, i)}`}>
            {state === "Entrada válida" ? "Ver entrada y QR" : "Ver entrada"}
          </a>
        </div>
      ))}
    </section>
  );
}
export function TicketView({
  ticket: { o, i, state },
  printOnly = false,
}: {
  ticket: Ticket;
  printOnly?: boolean;
}) {
  const [action, set] = useState("");
  const valid = state === "Entrada válida";
  const code = codeOf(o, i);
  return (
    <article className="mx-auto max-w-md break-inside-avoid overflow-hidden rounded-xl border border-line bg-white print:break-after-page">
      <header className="relative isolate grid gap-2 bg-navy p-6 text-white">
        <div className="absolute inset-0 -z-10 opacity-30">
          <Photo name={o.event.image} style="h-full" />
        </div>
        <Brand dark />
        <h2 className="mt-4 font-display text-2xl font-extrabold">{o.event.name}</h2>
        <p className="text-sm">
          {schedule(o.event)}
          <br />
          {locationOf(o.event)}
        </p>
      </header>
      <div className="grid gap-2 border-b border-dashed border-line p-5">
        <Badge>{state}</Badge>
        <strong>
          {o.people[i].first} {o.people[i].last} · {o.tiers[i]}
        </strong>
        <span className="text-sm text-muted">
          Orden {o.id} · {i + 1} de {o.people.length}
        </span>
      </div>
      <div className="grid justify-items-center gap-3 p-5 text-center">
        {valid ? (
          <>
            <button disabled={printOnly} aria-label="Ampliar QR" onClick={() => set("Ampliar QR")}>
              <QR />
            </button>
            <strong className="font-mono text-lg tracking-wider">{code}</strong>
            <p className="text-sm text-muted">Presentá el código al ingresar. QR ilustrativo.</p>
          </>
        ) : (
          <Notice tone="amber">Esta entrada no habilita el ingreso.</Notice>
        )}
        {!printOnly && (
          <div className="flex flex-wrap justify-center gap-2 print:hidden">
            {valid && (
              <>
                <button className={secondary} onClick={() => window.print()}>
                  Guardar PDF
                </button>
                <button className={secondary} onClick={() => set("Compartir entrada")}>
                  Compartir
                </button>
              </>
            )}
            {o.people.map((_, j) => (
              <a
                className={j === i ? primary : secondary}
                key={j}
                href={`#/cuenta/entrada/${codeOf(o, j)}`}
              >
                Entrada {j + 1}
              </a>
            ))}
          </div>
        )}
      </div>
      {action && (
        <Dialog title={action} close={() => set("")}>
          {action === "Ampliar QR" ? (
            <div className="text-center [&_svg]:w-full">
              <QR />
              {code}
            </div>
          ) : action === "Compartir entrada" ? (
            <>
              <Notice tone="amber">
                Solo compartí esta entrada con la persona autorizada. Quien tenga el código podría
                usarlo.
              </Notice>
              <button className={`${primary} mt-4`} onClick={() => set("Compartida en la demo")}>
                Autorizar y simular envío
              </button>
            </>
          ) : (
            <Notice>No se envió ningún mensaje real.</Notice>
          )}
        </Dialog>
      )}
    </article>
  );
}
export function Delivery({
  o,
  tickets,
  update,
}: {
  o: Order;
  tickets: Ticket[];
  update: (delivery: string[]) => void;
}) {
  const delivery = o.delivery || ["Entregado", "Pendiente"];
  return (
    <>
      <div className="grid gap-3 print:hidden">
        <strong>Entradas emitidas · {o.people.length}</strong>
        {delivery.map((state, i) => (
          <div
            key={i}
            className="flex flex-wrap items-center justify-between gap-2 border-t border-line py-2 text-sm"
          >
            <span>
              {i ? "WhatsApp" : "Correo electrónico"} · {state}
            </span>
            {["Error", "Pendiente"].includes(state) && (
              <button
                className={secondary}
                onClick={() => update(delivery.map((s, j) => (i === j ? "Enviado" : s)))}
              >
                Simular reenvío
              </button>
            )}
          </div>
        ))}
        <div className="flex flex-wrap gap-2">
          <button className={secondary} onClick={() => window.print()}>
            Guardar todas como PDF
          </button>
          <button
            className={secondary}
            onClick={() =>
              saveText(
                `${o.id}.txt`,
                `acredit.ar · Comprobante de prueba sin validez fiscal\n${o.id} · ${o.event.name}\n${schedule(o.event)}\n${o.people.length} entradas · ${money(o.amount, o.currency)} · ${o.method}`,
              )
            }
          >
            Descargar comprobante
          </button>
        </div>
      </div>
      <div className="hidden print:block">
        {tickets
          .filter((t) => t.o.id === o.id)
          .map((t) => (
            <TicketView key={t.i} ticket={t} printOnly />
          ))}
      </div>
    </>
  );
}
