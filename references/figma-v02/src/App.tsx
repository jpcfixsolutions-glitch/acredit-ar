import { useRef, useEffect, useState, lazy, Suspense, type ReactNode } from "react";
import {
  Icon,
  secondary,
  primary,
  wrap,
  btn,
  Brand,
  Title,
  Notice,
  Field,
  Dialog,
  input,
  panel,
  Badge,
  PersonFields,
  countries,
  goto,
} from "./ui";
import {
  type EventItem,
  type Order,
  type Person,
  seedEvents,
  defaultProfile,
  blankPerson,
  approved,
  paymentStates,
  dateLabel,
  orderDate,
  codeOf as ticketCode,
  quote,
  examples,
  money,
  countOpen,
  methods,
  phase,
} from "./model";
import { PublicHome, Footer, Faq } from "./Public";
import { EventPage, Selector, Totals } from "./Event";
const Auth = lazy(() => import("./Auth").then((m) => ({ default: m.Auth })));
import { Attendees } from "./Attendees";
const Demo = lazy(() => import("./Demo").then((m) => ({ default: m.Demo })));
import { ticketsFor, TicketView, TicketList, Delivery } from "./Tickets";
const Operations = lazy(() => import("./Operations").then((m) => ({ default: m.Operations })));
const stateCopy: Record<string, [string, string, string]> = {
  "no-autorizado": [
    "Acceso no autorizado",
    "Tu perfil no tiene permisos para realizar esta acción.",
    "/auth/personal",
  ],
  "sesion-expirada": [
    "Sesión expirada",
    "Ingresá nuevamente para seguir usando tu cuenta.",
    "/auth/login",
  ],
  conexion: ["No pudimos conectarnos", "Revisá tu conexión y volvé a intentar.", "/eventos"],
  mantenimiento: ["Volvemos pronto", "Estamos realizando tareas de mantenimiento.", "/"],
  "enlace-vencido": [
    "El enlace venció",
    "Solicitá un nuevo enlace para cambiar tu contraseña.",
    "/auth/recuperar",
  ],
  "cambio-precio": [
    "El precio cambió",
    "Revisá el nuevo importe antes de continuar. No se realizó ningún cobro.",
    "/eventos",
  ],
  cupo: [
    "La disponibilidad cambió",
    "No se pudo mantener la selección. Volvé a consultar las entradas.",
    "/eventos",
  ],
  "sin-eventos": [
    "No hay eventos publicados",
    "Cuando se publiquen nuevos eventos, aparecerán en el catálogo.",
    "/eventos",
  ],
  cargando: ["Cargando información", "Este estado representa una consulta en curso.", "/eventos"],
};
const portalLinks = [
  ["entradas", "Mis entradas"],
  ["compras", "Mis compras"],
  ["reservas", "Reservas pendientes"],
  ["perfil", "Mi perfil"],
  ["seguridad", "Seguridad"],
  ["ayuda", "Ayuda"],
];
function paymentCopy(status: string) {
  return (
    {
      "Procesando pago":
        "Estamos consultando el resultado. No vuelvas a pagar mientras se procesa la operación.",
      "Pago pendiente":
        "Todavía no se confirmó el pago. Podés consultar el estado sin iniciar una nueva operación.",
      "Pago rechazado": "La operación no se aprobó. No se emitieron entradas.",
      "Pago cancelado": "La operación fue cancelada. No se emitieron entradas.",
      "Reserva vencida":
        "Las entradas ya no están reservadas. Consultá la disponibilidad de nuevo.",
      "Pago pendiente de revisión":
        "El pago necesita una revisión. No se emitirán entradas hasta su confirmación.",
      "Pago aprobado fuera de plazo · En revisión":
        "La autorización llegó después del vencimiento. No hay entradas emitidas y la operación está en revisión.",
      "Reintegro en procesamiento":
        "El reintegro está en curso. No hay entradas vigentes para esta orden.",
      "Operación reembolsada":
        "Se completó el reintegro. Las entradas de esta orden no están vigentes.",
    } as Record<string, string>
  )[status];
}
const demoRoutes = [
  ["A", "Compra exitosa", "/evento/tecnologia"],
  ["B", "Recuperación de contraseña", "/auth/login"],
  ["C", "Reserva vencida", "/evento/tecnologia"],
  ["D", "Pago no aprobado", "/evento/tecnologia"],
  ["E", "Pago en efectivo", "/evento/tecnologia"],
  ["F", "Administración de evento", "/ops/admin/eventos"],
  ["G", "Acreditación con QR", "/auth/personal"],
  ["H", "Entrada duplicada", "/ops/acreditacion"],
  ["I", "Acreditación manual", "/ops/acreditacion"],
];
export default function App() {
  const [route, setRoute] = useState(location.hash.slice(1) || "/"),
    [mobile, setMobile] = useState(false),
    [profile, setProfile] = useState(defaultProfile),
    [signed, setSigned] = useState(false),
    [events, setEvents] = useState(seedEvents),
    [orders, setOrders] = useState<Order[]>([]),
    [scans, setScans] = useState<{ code: string; event: string; name: string; time: string }[]>([]);
  const [picked, setPicked] = useState(seedEvents[0].id),
    [quantities, setQuantities] = useState<Record<string, number>>({}),
    [people, setPeople] = useState<Person[]>([]),
    [pending, setPending] = useState(false),
    [until, setUntil] = useState(0),
    [now, setNow] = useState(Date.now()),
    [method, setMethod] = useState("Mercado Pago"),
    [currency, setCurrency] = useState("ARS"),
    [payCountry, setPayCountry] = useState("Chile"),
    [payment, setPayment] = useState(approved),
    [orderId, setOrderId] = useState(""),
    [warning, setWarning] = useState(""),
    [dialog, setDialog] = useState(""),
    [notice, setNotice] = useState("");
  const main = useRef<HTMLElement>(null);
  const [busy, setBusy] = useState(false),
    [scenario, simulate] = useState(""),
    [fail, setFail] = useState(false),
    [held, hold] = useState<EventItem | null>(null),
    [price, setPrice] = useState<number | null>(null);
  useEffect(() => {
    const change = () => {
      if (!location.hash.startsWith("#/auth/") && location.hash !== "#/estado/enlace-vencido")
        setPending(false);
      setRoute(location.hash.slice(1) || "/");
      setMobile(false);
      setWarning("");
      setNotice("");
      setDialog("");
      window.scrollTo(0, 0);
      requestAnimationFrame(() => main.current?.focus({ preventScroll: true }));
    };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  useEffect(() => {
    if (!until) return;
    const id = setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= until) clearInterval(id);
    }, 1000);
    return () => clearInterval(id);
  }, [until]);
  const [, page = "", part = "", sub = ""] = route.split("/");
  const e = events.find((v) =>
    page === "evento" ? v.id === part || v.slug === part : v.id === picked,
  );
  const selected = events.find((v) => v.id === picked) || seedEvents[0];
  const currentEvent = e || selected;
  const cart = picked === currentEvent.id ? quantities : {};
  const remaining = Math.max(0, Math.ceil((until - now) / 1000));
  const time =
    String(Math.floor(remaining / 60)).padStart(2, "0") +
    ":" +
    String(remaining % 60).padStart(2, "0");
  const q = quote(remaining && held && held.id === currentEvent.id ? held : currentEvent, cart);
  const { count: totalQty, amount: maxTotal, tiers } = q;
  const usedCurrency = method === methods[1] && q.currency === "ARS" ? currency : q.currency;
  const projected =
    usedCurrency !== q.currency ? Math.round((maxTotal / 1200) * 100) / 100 : maxTotal;
  // Inventory is projected for staff only. A buyer must not compete with their own hold.
  function inventory(list: EventItem[], direction: number) {
    if (!held || !remaining) return list;
    return list.map((x) =>
      x.id !== held.id
        ? x
        : {
            ...x,
            reserved: x.reserved + direction * totalQty,
            categories: x.categories.map((t) => ({
              ...t,
              used: t.used + direction * (quantities[t.id] || 0),
            })),
          },
    );
  }
  const processing = orders.find(
    (o) => o.event.id === currentEvent.id && /pendiente|procesando|revisión/i.test(o.status),
  );
  const publicEvents = events.filter((x) => x.status !== "Borrador");
  const order = orders.find((o) => o.id === (page === "cuenta" && sub ? sub : orderId));

  function change(id: string, n: number) {
    const next = { ...cart, [id]: Math.max(0, n) };
    setPicked(currentEvent.id);
    setQuantities(next);
    setUntil(0);
    hold(null);
    setPrice(quote(currentEvent, next).amount);
    setWarning("");
    if (picked !== currentEvent.id) setPeople([]);
  }
  function proceed() {
    if (!q.valid || processing) return;
    setPeople(q.ids.map((_, i) => people[i] || { ...blankPerson }));
    setPrice(q.amount);
    if (signed) goto("/compra/asistentes");
    else {
      setPending(true);
      goto("/auth/login");
    }
  }
  const selector = processing ? (
    <Notice>
      Hay un pago sin resolver. No vuelvas a pagar.{" "}
      <a className="underline" href={`#/cuenta/orden/${processing.id}`}>
        Consultar operación
      </a>
    </Notice>
  ) : (
    <>
      {!!remaining && held?.id === currentEvent.id && (
        <div className="mb-4">
          <Notice>
            Reserva activa · {time}. Modificar las cantidades libera la reserva.{" "}
            <a href="#/compra/pago" className="font-bold underline">
              Volver al pago
            </a>
          </Notice>
        </div>
      )}
      <Selector event={currentEvent} q={q} change={change} next={proceed} />
    </>
  );
  function reserve() {
    if (!e || busy || processing || !totalQty || people.length !== totalQty) return;
    setWarning("");
    if (remaining) {
      goto("/compra/pago");
      return;
    }
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      if (location.hash !== "#/compra/asistentes") return;
      const updated =
        scenario === "cupo"
          ? { ...e, reserved: e.capacity - e.sold - Math.max(0, totalQty - 1) }
          : scenario === "precio"
            ? { ...e, categories: e.categories.map((t) => ({ ...t, price: t.price + 1000 })) }
            : e;
      simulate("");
      if (updated !== e) setEvents((old) => old.map((x) => (x.id === e.id ? updated : x)));
      const fresh = quote(updated, cart);
      if (!fresh.valid || price !== fresh.amount) {
        setWarning(
          !fresh.valid
            ? `La disponibilidad cambió. Quedan ${countOpen(updated)} entradas globales para tu selección de ${totalQty}. Revisá los cupos por categoría.`
            : `El precio cambió de ${money(price || 0, q.currency)} a ${money(fresh.amount, fresh.currency)}. Confirmá la nueva selección para continuar.`,
        );
        return;
      }
      const t = Date.now();
      setNow(t);
      setUntil(t + e.minutes * 60000);
      hold(e);
      setCurrency(q.currency);
      setMethod(e.methods[0]);
      goto("/compra/pago");
    }, 350);
  }
  function putOrder(item: Order) {
    setOrders((old) => [item, ...old.filter((x) => x.id !== item.id)]);
    if (
      item.status === approved &&
      item.method === methods[2] &&
      item.event.id === held?.id &&
      item.people.length === people.length &&
      people.every((p, i) => p.doc === item.people[i].doc)
    ) {
      setUntil(0);
      hold(null);
      setQuantities({});
      setPeople([]);
    }
    if (item.status === approved)
      setEvents((old) =>
        old.map((x) =>
          x.id !== item.event.id
            ? x
            : {
                ...x,
                sold: x.sold + item.people.length,
                categories: x.categories.map((t) => ({
                  ...t,
                  used: t.used + (item.ids?.filter((id) => id === t.id).length || 0),
                })),
                phases: x.phases.map((p) =>
                  phase(x, p.tier) === p
                    ? { ...p, used: p.used + (item.ids?.filter((id) => id === p.tier).length || 0) }
                    : p,
                ),
              },
        ),
      );
  }
  const nextId = "AR-" + String(184 + orders.length).padStart(6, "0");
  function checkoutResult() {
    if (
      !e ||
      !until ||
      processing ||
      !signed ||
      !held ||
      !people.length ||
      (method === methods[2] && q.amount)
    )
      return;
    const state =
      e.status === "Evento cancelado" || countOpen(e) < q.count
        ? paymentStates[6]
        : Date.now() >= until
          ? payment === approved
            ? paymentStates[7]
            : "Reserva vencida"
          : payment;
    putOrder({
      id: nextId,
      event: held,
      people,
      tiers,
      ids: q.ids,
      amount: projected,
      currency: usedCurrency,
      method: q.amount ? method : "Inscripción gratuita",
      status: state,
      date: orderDate(),
      buyer: profile.first + " " + profile.last,
      delivery: ["Entregado", fail ? "Error" : "Pendiente"],
    });
    setOrderId(nextId);
    setFail(false);
    setUntil(0);
    hold(null);
    setDialog("");
    setPeople([]);
    setQuantities({});
    goto("/compra/confirmacion");
  }
  const tickets = ticketsFor(orders, events, scans);
  const delivery = order && (
    <Delivery
      o={order}
      tickets={tickets}
      update={(delivery) =>
        setOrders((old) => old.map((o) => (o.id === order.id ? { ...o, delivery } : o)))
      }
    />
  );
  const path = "/evento/" + currentEvent.id;
  function demo(key: string) {
    setFail(false);
    if (key.startsWith("/")) {
      if (!key.startsWith("/ops")) setSigned(false);
      goto(key);
      return;
    }
    setSigned(true);
    setProfile(defaultProfile);
    if (key === "usuario") {
      goto("/cuenta/entradas");
      return;
    }
    const event = seedEvents[0];
    const base = { ...event };
    const n = Date.now();
    setNow(n);
    setPicked(event.id);
    setPrice(90000);
    setQuantities({ general: 3 });
    setPeople(examples);
    setOrders([]);
    setEvents(seedEvents);
    setScans([]);
    setCurrency("ARS");
    setMethod(methods[key === "internacional" ? 1 : key === "efectivo" ? 2 : 0]);
    setUntil(0);
    hold(null);
    simulate("");
    if (["asistentes", "cupo", "precio"].includes(key)) {
      simulate(key === "asistentes" ? "" : key);
      goto("/compra/asistentes");
      return;
    }
    if (["pago", "internacional", "efectivo", "corta", "vencida"].includes(key)) {
      setUntil(n + (key === "corta" ? 60000 : key === "vencida" ? -100 : 900000));
      hold(base);
      goto("/compra/pago");
      return;
    }
    const id = "AR-000184";
    putOrder({
      id,
      event,
      people: examples,
      ids: Array(3).fill("general"),
      tiers: Array(3).fill(event.categories[0].name),
      amount: 90000,
      currency: "ARS",
      method: methods[0],
      status:
        key === "pendiente" ? "Pago pendiente" : key === "rechazado" ? "Pago rechazado" : approved,
      date: orderDate(),
      delivery: ["Entregado", key === "error" ? "Error" : "Enviado"],
      states: key === "bloqueo" ? ["Entrada bloqueada", "Entrada anulada"] : [],
    });
    setOrderId(id);
    setQuantities({});
    setPeople([]);
    goto(
      key === "compras"
        ? "/cuenta/compras"
        : ["entrada", "bloqueo"].includes(key)
          ? "/cuenta/entrada/" + id + "-01"
          : "/compra/confirmacion",
    );
  }
  const signOut = () => {
    setPeople([]);
    setQuantities({});
    setUntil(0);
    hold(null);
    setSigned(false);
    setPending(false);
    goto("/");
  };
  const linkClass = "inline-flex min-h-11 items-center text-sm font-semibold hover:text-action";

  const summary = (
    <aside className={`${panel} grid h-fit gap-3 lg:sticky lg:top-6`}>
      <h2 className="font-display text-xl font-bold">{currentEvent.name}</h2>
      {q.rows
        .filter((t) => t.qty)
        .map((t) => (
          <p key={t.id} className="text-sm text-muted">
            {t.qty} × {t.name} · {money(t.price, t.currency)}
          </p>
        ))}
      <Totals q={q} />
      <a className={secondary} href={"#" + path}>
        Editar selección
      </a>
    </aside>
  );
  let content: ReactNode;
  if (!page || page === "eventos")
    content = <PublicHome key={page} events={publicEvents} catalog={page === "eventos"} />;
  else if (page === "evento" && e && e.status !== "Borrador")
    content = (
      <EventPage
        event={e}
        mobile={
          !processing && (
            <div className="fixed inset-x-0 bottom-0 z-10 flex items-center justify-between gap-2 border-t border-line bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:hidden">
              <div className="text-sm">
                {totalQty} entradas · Total
                <strong className="block">{money(maxTotal, q.currency)}</strong>
              </div>
              <button className={primary} disabled={!q.valid} onClick={proceed}>
                Continuar
              </button>
            </div>
          )
        }
      >
        {selector}
      </EventPage>
    );
  else if (page === "auth")
    content = (
      <Suspense fallback={<Notice>Cargando acceso…</Notice>}>
        <Auth
          key={part}
          mode={part || "login"}
          pending={
            pending && totalQty
              ? `${currentEvent.name} · ${totalQty} entradas · ${money(maxTotal, q.currency)}`
              : ""
          }
          profile={part === "registro" ? blankPerson : profile}
          complete={(person) => {
            setProfile(person);
            setSigned(true);
            if (pending) {
              setPending(false);
              goto("/compra/asistentes");
            } else goto("/cuenta/entradas");
          }}
          staff={(role) => goto(`/ops/${role}`)}
        />
      </Suspense>
    );
  else if (page === "compra" && e) {
    const current = ["entradas", "asistentes", "pago", "confirmacion"].indexOf(part);
    const activeCheckout = current < 3;
    content = (
      <div className={`${wrap} py-9 sm:py-12`}>
        <Title
          eyebrow="Compra de entradas"
          title={
            [
              "Elegí tus entradas",
              "Datos de asistentes",
              "Elegí cómo pagar",
              "Estado de tu compra",
            ][current] || "Compra"
          }
        />
        <ol aria-label="Etapas de compra" className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {["Entradas", "Asistentes", "Pago", "Confirmación"].map((label, i) => (
            <li
              key={label}
              aria-current={i === current ? "step" : undefined}
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold ${i === current ? "border-action bg-blue-50 text-action" : "border-line bg-white text-muted"}`}
            >
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-blue-100 text-xs text-action">
                {i < current ? <Icon name="check" size={14} /> : i + 1}
              </span>
              {label}
            </li>
          ))}
        </ol>

        {warning && (
          <div className="mb-4">
            <Notice tone="amber">
              {warning}
              <div className="mt-3 flex flex-wrap gap-2">
                <a href={"#" + path} className={secondary}>
                  Volver al evento
                </a>
                {q.valid ? (
                  <button
                    className={primary}
                    onClick={() => {
                      setPrice(q.amount);
                      setWarning("");
                    }}
                  >
                    Aceptar nuevo importe
                  </button>
                ) : (
                  <button className={primary} onClick={() => goto(path)}>
                    Ajustar selección
                  </button>
                )}
              </div>
            </Notice>
          </div>
        )}
        <div className={`grid gap-5 ${activeCheckout ? "lg:grid-cols-[1.7fr_1fr]" : ""}`}>
          <div className={`${panel} grid h-fit gap-4`}>
            {part === "entradas" && selector}
            {part === "asistentes" &&
              (signed && people.length && !processing ? (
                <>
                  <Attendees
                    event={e}
                    profile={profile}
                    q={q}
                    people={people}
                    update={setPeople}
                    submit={reserve}
                    busy={busy}
                  />
                  <details>
                    <summary className="text-sm text-muted">Escenarios de demostración</summary>
                    <select
                      aria-label="Revalidación"
                      className={input}
                      value={scenario}
                      onChange={(ev) => simulate(ev.target.value)}
                    >
                      <option value="">Disponibilidad normal</option>
                      <option value="cupo">Menor disponibilidad</option>
                      <option value="precio">Precio actualizado</option>
                    </select>
                  </details>
                </>
              ) : (
                <a className={primary} href={"#" + path}>
                  Volver al evento
                </a>
              ))}
            {part === "pago" &&
              (!signed || !until || !remaining || !held ? (
                <>
                  <Notice tone="amber">
                    Reserva vencida o no iniciada. Todavía no hay entradas emitidas.
                  </Notice>
                  <button className={primary} onClick={() => goto(path)}>
                    Volver a consultar disponibilidad
                  </button>
                </>
              ) : (
                <>
                  <Notice tone={remaining < 120 ? "amber" : "blue"}>
                    <span className="flex flex-wrap items-center justify-between gap-2">
                      <strong>
                        {remaining < 120
                          ? "Tu reserva está por vencer"
                          : "Reserva temporal confirmada en la demo"}
                      </strong>
                      <strong aria-label="Tiempo restante" className="text-lg tabular-nums">
                        {time}
                      </strong>
                    </span>
                    Duración de prueba: {held.minutes} minutos, un parámetro configurable. No se
                    realizó un cobro.
                  </Notice>
                  {!q.amount ? (
                    <button
                      className={primary}
                      onClick={() => {
                        setPayment(approved);
                        setDialog("payment");
                      }}
                    >
                      Confirmar inscripción gratuita
                    </button>
                  ) : (
                    <>
                      <fieldset className="grid gap-2">
                        <legend className="mb-2 font-bold">Método de pago</legend>
                        {held.methods.map((m) => (
                          <label
                            className={`flex min-h-12 items-center gap-3 rounded-lg border p-3 text-sm font-semibold ${method === m ? "border-action bg-blue-50" : "border-line"}`}
                            key={m}
                          >
                            <input
                              type="radio"
                              name="metodo"
                              checked={method === m}
                              onChange={() => setMethod(m)}
                            />
                            {m}
                          </label>
                        ))}
                      </fieldset>{" "}
                      {method === "Pago internacional" && (
                        <div className="grid gap-3 sm:grid-cols-2">
                          <Field label="País de pago">
                            <select
                              className={input}
                              value={payCountry}
                              onChange={(ev) => setPayCountry(ev.target.value)}
                            >
                              {countries
                                .filter((x) => x !== "Argentina")
                                .map((x) => (
                                  <option key={x}>{x}</option>
                                ))}
                            </select>
                          </Field>
                          <Field label="Moneda">
                            <select
                              className={input}
                              value={currency}
                              onChange={(ev) => setCurrency(ev.target.value)}
                            >
                              {q.currency === "ARS" ? (
                                <>
                                  <option>ARS</option>
                                  <option>USD</option>
                                </>
                              ) : (
                                <option>{q.currency}</option>
                              )}
                            </select>
                          </Field>
                          <p className="text-sm text-muted sm:col-span-2">
                            Tarjetas compatibles en la pasarela de prueba. Conversión ilustrativa:
                            USD 1 = ARS 1.200.
                          </p>
                        </div>
                      )}
                      <strong>Total final: {money(projected, usedCurrency)}</strong>
                      {method === methods[2] ? (
                        <>
                          <Notice tone="amber">
                            El contacto con un representante no confirma tu entrada. La emisión se
                            realizará una vez registrado el pago y verificado el cupo disponible.
                          </Notice>
                          <p>Lucía Torres · +54 11 0000 0184 · 9 a 18 h · Recepción de la sede</p>
                          <button className={secondary} onClick={() => setDialog("cash")}>
                            Contactar por WhatsApp
                          </button>
                        </>
                      ) : (
                        <>
                          <p className="text-sm text-muted">
                            Continuás en un entorno externo simulado con tarjetas de crédito, débito
                            y otros medios habilitados. No se guardan datos de tarjeta.
                          </p>
                          <button
                            className={primary}
                            onClick={() => {
                              setPayment(approved);
                              setFail(false);
                              setDialog("payment");
                            }}
                          >
                            <Icon name="shield" />
                            Ir a la pasarela de prueba
                          </button>
                        </>
                      )}
                    </>
                  )}
                  <button
                    className={secondary}
                    onClick={() => {
                      setUntil(Date.now() - 1000);
                      setNow(Date.now());
                    }}
                  >
                    Simular vencimiento
                  </button>
                </>
              ))}{" "}
            {part === "confirmacion" &&
              (order ? (
                <>
                  <Badge>{order.status}</Badge>
                  <h2 className="font-display text-2xl font-extrabold">
                    {order.status === approved ? "Tu compra está confirmada" : order.status}
                  </h2>
                  <p className="text-sm text-muted">
                    Orden {order.id} · {order.event.name} · {dateLabel(order.event.date)} ·{" "}
                    {order.people.length} entradas · {order.method} ·{" "}
                    {money(order.amount, order.currency)}
                  </p>
                  {order.status === approved ? (
                    <>
                      <ul className="grid gap-2 text-sm">
                        {order.people.map((p, i) => (
                          <li key={i}>
                            {p.first} {p.last} · {order.tiers[i]}
                          </li>
                        ))}
                      </ul>
                      {delivery}
                      <div className="flex flex-wrap gap-2">
                        <a className={primary} href="#/cuenta/entradas">
                          Ver mis entradas
                        </a>
                        <a className={secondary} href={`#/cuenta/orden/${order.id}`}>
                          Ver comprobante y entradas
                        </a>
                      </div>
                    </>
                  ) : (
                    <>
                      <Notice tone="amber">
                        {paymentCopy(order.status)} No hay entradas disponibles para esta orden.
                      </Notice>
                      <div className="flex flex-wrap gap-2">
                        <a className={secondary} href={`#/cuenta/orden/${order.id}`}>
                          Consultar estado de la orden
                        </a>
                        {/rechazado|cancelado|vencida/.test(order.status) && (
                          <a className={primary} href={"#" + path}>
                            Volver a consultar disponibilidad
                          </a>
                        )}
                      </div>
                    </>
                  )}
                </>
              ) : (
                <Notice>Todavía no hay una operación en esta sesión.</Notice>
              ))}{" "}
          </div>
          {activeCheckout && totalQty > 0 && part !== "entradas" && summary}
        </div>
      </div>
    );
  } else if (page === "cuenta") {
    const digital = tickets.find(({ o, i }) => ticketCode(o, i) === sub);
    const ticketView = digital && <TicketView key={sub} ticket={digital} />;
    const labels: Record<string, string> = {
      orden: "Detalle de orden",
      entrada: "Entrada digital",
      ...Object.fromEntries(portalLinks),
    };
    content = !signed ? (
      <div className={`${wrap} py-12`}>
        <Title eyebrow="Mi cuenta" title="Ingresá para continuar" />
        <a className={primary} href="#/auth/login">
          Iniciar sesión
        </a>
      </div>
    ) : (
      <div className={`${wrap} py-9`}>
        <Title eyebrow={`Mi cuenta · ${profile.first}`} title={labels[part] || "Mis entradas"} />
        <div className="grid gap-5 md:grid-cols-[205px_minmax(0,1fr)] print:block">
          <aside
            className={`${panel} h-fit p-3 print:hidden ${part === "entrada" ? "hidden md:block" : ""}`}
          >
            <nav aria-label="Mi cuenta" className="flex flex-wrap gap-1 md:grid">
              {portalLinks.map(([h, t]) => (
                <a
                  key={h}
                  href={`#/cuenta/${h}`}
                  aria-current={part === h ? "page" : undefined}
                  className={`${btn} justify-start ${part === h ? "bg-blue-50 text-action" : "hover:bg-surface"}`}
                >
                  {t}
                </a>
              ))}
              <button className={`${btn} justify-start text-muted`} onClick={signOut}>
                Cerrar sesión
              </button>
            </nav>
          </aside>
          <div className="min-w-0">
            {(part === "entradas" || !part) &&
              (tickets.length ? (
                <TicketList tickets={tickets} />
              ) : (
                <div className={panel}>
                  Todavía no tenés entradas.{" "}
                  <a href="#/eventos" className={primary}>
                    Explorar eventos
                  </a>
                </div>
              ))}
            {part === "entrada" &&
              ((ticketView && (
                <>
                  <a
                    href="#/cuenta/entradas"
                    className="mb-3 block text-sm font-bold text-action print:hidden"
                  >
                    ‹ Mis entradas
                  </a>
                  {ticketView}
                </>
              )) || <Notice tone="red">La entrada no está disponible.</Notice>)}
            {part === "compras" && (
              <div className={`${panel} grid gap-3`}>
                {orders.length ? (
                  orders.map((o) => (
                    <a
                      key={o.id}
                      href={`#/cuenta/orden/${o.id}`}
                      className="grid gap-2 rounded-lg border border-line p-4 hover:bg-blue-50"
                    >
                      <Badge>{o.status}</Badge>
                      <strong>
                        {o.id} · {o.event.name}
                      </strong>
                      <span className="text-sm text-muted">
                        {dateLabel(o.date)} · {o.people.length} entradas ·{" "}
                        {money(o.amount, o.currency)} · {o.method}
                      </span>
                    </a>
                  ))
                ) : (
                  <Notice>No hay compras en esta sesión.</Notice>
                )}
              </div>
            )}
            {part === "orden" &&
              (order ? (
                <article className={`${panel} grid gap-3`}>
                  <Badge>{order.status}</Badge>
                  <h2 className="font-display text-xl font-extrabold">
                    {order.id} · {order.event.name}
                  </h2>
                  <p className="text-sm text-muted">
                    {dateLabel(order.date)} · {order.method} · {money(order.amount, order.currency)}
                  </p>
                  <h3 className="font-bold">Asistentes</h3>
                  {order.people.map((p, i) => (
                    <div
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line px-3 py-2 text-sm"
                      key={i}
                    >
                      {p.first} {p.last} · {order.tiers[i]}
                      {order.status === approved && (
                        <a className={secondary} href={`#/cuenta/entrada/${ticketCode(order, i)}`}>
                          Ver entrada
                        </a>
                      )}
                    </div>
                  ))}
                  {order.status === approved ? (
                    delivery
                  ) : (
                    <>
                      <Notice tone="amber">{paymentCopy(order.status)}</Notice>
                      <button
                        className={secondary}
                        onClick={() =>
                          setNotice(
                            `Última consulta: ${new Date().toLocaleTimeString("es-AR")}. Sin cambios en la operación de prueba.`,
                          )
                        }
                      >
                        Actualizar estado
                      </button>
                      {notice && <Notice>{notice}</Notice>}
                    </>
                  )}
                </article>
              ) : (
                <Notice>No encontramos esa orden.</Notice>
              ))}{" "}
            {part === "reservas" && (
              <div className={panel}>
                {remaining > 0 ? (
                  <>
                    <p className="mb-3 text-sm font-bold">Reserva de prueba · {time} restantes</p>
                    <a className={primary} href="#/compra/pago">
                      Continuar con el pago
                    </a>
                  </>
                ) : (
                  <Notice>No tenés reservas pendientes.</Notice>
                )}
              </div>
            )}
            {part === "perfil" && (
              <form
                className={`${panel} grid gap-4`}
                onSubmit={(ev) => {
                  ev.preventDefault();
                  setNotice("Se guardó tu perfil para esta sesión.");
                }}
              >
                <PersonFields value={profile} onChange={setProfile} profile />
                <button className={primary}>Guardar cambios</button>
                {notice && <Notice>{notice}</Notice>}
              </form>
            )}
            {part === "seguridad" && (
              <section className={`${panel} grid gap-3`}>
                <a className={secondary} href="#/auth/nueva">
                  Cambiar contraseña
                </a>
                <a className={secondary} href="#/auth/registro">
                  Probar verificación de correo y WhatsApp
                </a>
                <label className="flex min-h-11 items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    onChange={(ev) =>
                      setNotice(
                        ev.target.checked
                          ? "Preferencia activada en esta sesión."
                          : "Preferencia desactivada en esta sesión.",
                      )
                    }
                  />{" "}
                  Recibir novedades de eventos
                </label>
                <button className={secondary} onClick={signOut}>
                  Cerrar esta sesión
                </button>
                {notice && <Notice>{notice}</Notice>}
              </section>
            )}
            {part === "ayuda" && <Faq />}
          </div>
        </div>
      </div>
    );
  } else if (page === "ops")
    content = (
      <Suspense fallback={<Notice>Cargando panel…</Notice>}>
        <Operations
          key={part || "admin"}
          role={part || "admin"}
          view={sub || "dashboard"}
          events={inventory(events, 1)}
          updateEvents={(change) =>
            setEvents((prev) =>
              inventory(typeof change === "function" ? change(inventory(prev, 1)) : change, -1),
            )
          }
          orders={orders}
          addOrder={putOrder}
          scans={scans}
          setScans={setScans}
        />
      </Suspense>
    );
  else if (page === "demo")
    content = (
      <div className={`${wrap} py-10`}>
        <Title
          eyebrow="Prototipos interactivos"
          title="Recorridos de demostración"
          description="Sin credenciales reales. Los escenarios de compra cargan un caso nuevo y reemplazan las operaciones locales."
        />
        <Suspense fallback={<Notice>Cargando recorridos…</Notice>}>
          <Demo load={demo} />
        </Suspense>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {demoRoutes.map(([a, t, h]) => (
            <a
              key={a}
              href={`#${h}`}
              className={`${panel} flex items-center gap-3 font-bold hover:border-action`}
            >
              <span className="grid size-9 place-items-center rounded-lg bg-blue-50 text-action">
                {a}
              </span>
              {t}
              <Icon name="arrow" size={17} />
            </a>
          ))}
        </div>
        <h2 className="mt-8 mb-3 font-display text-xl font-extrabold">Estados alternativos</h2>
        <div className="flex flex-wrap gap-2">
          {Object.entries(stateCopy).map(([key, [label]]) => (
            <a key={key} href={`#/estado/${key}`} className={secondary}>
              {label}
            </a>
          ))}
        </div>
      </div>
    );
  else if (page === "sistema")
    content = (
      <div className={`${wrap} py-10`}>
        <Title
          eyebrow="Marca · Fundamentos · Handoff"
          title="Sistema de diseño"
          description="Tokens y componentes compartidos entre el portal público y las herramientas operativas."
        />
        <div className="grid gap-4 md:grid-cols-2">
          <section className={panel}>
            <h2 className="mb-3 font-display text-xl font-extrabold">Paleta</h2>
            <div className="grid gap-2">
              {[
                ["Marino", "#0B1930"],
                ["Acción", "#2355DD"],
                ["Celeste", "#75C5F0"],
                ["Superficie", "#F5F7FB"],
                ["Borde", "#DFE5EF"],
              ].map(([t, c]) => (
                <div key={c} className="flex items-center gap-3 text-sm">
                  <span style={{ background: c }} className="size-8 rounded border border-line" />
                  {t} · {c}
                </div>
              ))}
            </div>
          </section>
          <section className={`${panel} grid gap-3`}>
            <h2 className="font-display text-xl font-extrabold">Tipografía y escala</h2>
            <p className="font-display text-3xl font-extrabold">Manrope para títulos</p>
            <p className="text-sm text-muted">
              Inter para lectura, controles y datos. Espaciado basado en 4 y 8 px. Anchos de
              referencia: 360, 390, 768, 1024 y 1440 px.
            </p>
            <Brand />
          </section>
          <section className={`${panel} grid gap-3`}>
            <h2 className="font-display text-xl font-extrabold">Controles</h2>
            <div className="flex flex-wrap gap-2">
              <button className={primary} onClick={() => setDialog("sample")}>
                Primario
              </button>
              <button
                className={secondary}
                onClick={() => setNotice("Acción secundaria de prueba.")}
              >
                Secundario
              </button>
              <button
                className={`${btn} bg-rose-800 text-white`}
                onClick={() => setDialog("sample")}
              >
                Destructivo
              </button>
              <button disabled className={primary}>
                Deshabilitado
              </button>
            </div>
            <Field label="Campo de ejemplo">
              <input className={input} placeholder="Ingresá un valor" />
            </Field>
            {notice && <Notice>{notice}</Notice>}
          </section>
          <section className={`${panel} grid gap-3`}>
            <h2 className="font-display text-xl font-extrabold">Estados y reglas</h2>
            <div className="flex flex-wrap gap-2">
              {[
                "Entradas disponibles",
                "Últimos lugares",
                "Pago rechazado",
                "Entrada utilizada",
              ].map((t) => (
                <Badge key={t}>{t}</Badge>
              ))}
            </div>
            <Notice tone="amber">
              No se emiten entradas mientras el pago se encuentra pendiente o en revisión.
            </Notice>
            <a href="#/demo" className={secondary}>
              Explorar pantallas y estados
            </a>
          </section>
        </div>
      </div>
    );
  else if (["acerca", "ayuda", "terminos", "privacidad"].includes(page)) {
    const copy: Record<string, [string, string]> = {
      acerca: [
        "Qué es acredit.ar",
        "Servicios de acreditaciones para eventos. Conectamos a organizadores y asistentes en una experiencia de compra e ingreso clara.",
      ],
      ayuda: ["Ayuda y contacto", "Encontrá respuestas sobre entradas, compras y acreditaciones."],
      terminos: [
        "Términos y condiciones",
        "Esta demostración no constituye una oferta comercial. No se realizan cobros ni se emiten entradas reales.",
      ],
      privacidad: [
        "Política de privacidad",
        "Usá datos ficticios. La información se mantiene en la sesión del prototipo y no se comparte con terceros.",
      ],
    };
    content = (
      <div className={`${wrap} py-12`}>
        <Title
          eyebrow="Información institucional"
          title={copy[page][0]}
          description={copy[page][1]}
        />
        {page === "ayuda" && (
          <>
            <Faq />
            <div className={`${panel} mt-5 flex items-center gap-3 text-sm`}>
              <Icon name="mail" /> Contacto de ejemplo: ayuda@acreditar.example
            </div>
          </>
        )}
        {page === "acerca" && (
          <a className={primary} href="#/eventos">
            Explorar eventos
          </a>
        )}
      </div>
    );
  } else {
    const [t, d, h] = stateCopy[part] || [
      "Página no encontrada",
      "No encontramos la página que buscás.",
      "/",
    ];
    content = (
      <div className={`${wrap} py-14`}>
        <div className={`${panel} mx-auto max-w-xl`}>
          <Title
            eyebrow={page === "estado" ? "Estado de la plataforma" : "Error 404"}
            title={t}
            description={d}
          />
          <a className={primary} href={`#${["cambio-precio", "cupo"].includes(part) ? path : h}`}>
            {part === "enlace-vencido" ? "Solicitar un enlace nuevo" : "Continuar"}
          </a>
        </div>
      </div>
    );
  }

  const checkout = page === "compra" || (page === "auth" && pending);
  return (
    <div className="flex min-h-screen flex-col">
      <a
        className="sr-only z-50 focus:not-sr-only focus:absolute focus:bg-white focus:p-4"
        href="#contenido"
        onClick={(ev) => {
          ev.preventDefault();
          main.current?.focus();
        }}
      >
        Saltar al contenido
      </a>
      {page === "ops" ? null : checkout ? (
        <header className="border-b border-line bg-white print:hidden">
          <div className={`${wrap} flex flex-wrap items-center justify-between gap-3 py-4`}>
            <a href="#/">
              <Brand />
            </a>
            <a className={linkClass} href={"#" + path}>
              Volver al evento
            </a>
            {signed && (
              <a className={linkClass} href="#/cuenta/entradas">
                {profile.first}
              </a>
            )}
            <button className={secondary} onClick={() => setDialog("help")}>
              Ayuda
            </button>
          </div>
        </header>
      ) : (
        <header className="z-20 border-b border-line bg-white print:hidden">
          <div className={`${wrap} flex min-h-[73px] items-center justify-between gap-3`}>
            <a
              aria-label="acredit.ar, inicio"
              href="#/"
              className="inline-flex min-h-11 items-center"
            >
              <Brand />
            </a>
            <nav aria-label="Navegación principal" className="hidden items-center gap-7 lg:flex">
              {[
                ["", "Inicio"],
                ["eventos", "Eventos"],
                ["acerca", "Qué es acredit.ar"],
                ["ayuda", "Ayuda"],
              ].map(([h, t]) => (
                <a
                  href={`#/${h}`}
                  key={h}
                  aria-current={page === h ? "page" : undefined}
                  className={`${linkClass} ${page === h ? "text-action" : "text-muted"}`}
                >
                  {t}
                </a>
              ))}
            </nav>
            <div className="hidden items-center gap-2 lg:flex">
              {signed ? (
                <a className={secondary} href="#/cuenta/entradas">
                  <Icon name="user" size={17} /> Mi cuenta
                </a>
              ) : (
                <>
                  <a className={`${btn} text-ink hover:bg-blue-50`} href="#/auth/login">
                    Iniciar sesión
                  </a>
                  <a className={primary} href="#/auth/registro">
                    Registrarse
                  </a>
                </>
              )}
            </div>
            <button
              className={`${secondary} lg:hidden`}
              aria-label={mobile ? "Cerrar menú" : "Abrir menú"}
              aria-expanded={mobile}
              aria-controls="nav-movil"
              onClick={() => setMobile(!mobile)}
            >
              <Icon name={mobile ? "x" : "menu"} />
            </button>
          </div>
          {mobile && (
            <nav
              id="nav-movil"
              aria-label="Navegación móvil"
              className={`${wrap} grid gap-1 border-t border-line py-3 lg:hidden`}
            >
              {[
                ["", "Inicio"],
                ["eventos", "Eventos"],
                ["acerca", "Qué es acredit.ar"],
                ["ayuda", "Ayuda"],
                ...(signed
                  ? [["cuenta/entradas", "Mi cuenta"]]
                  : [
                      ["auth/login", "Iniciar sesión"],
                      ["auth/registro", "Registrarse"],
                    ]),
              ].map(([h, t]) => (
                <a className={linkClass} href={`#/${h}`} key={h} onClick={() => setMobile(false)}>
                  {t}
                </a>
              ))}
            </nav>
          )}
        </header>
      )}
      <main id="contenido" ref={main} tabIndex={-1} className="flex-1 outline-none">
        {content}
      </main>
      {page !== "ops" && !checkout && (
        <div className="print:hidden">
          <Footer />
        </div>
      )}{" "}
      {dialog && (
        <Dialog
          title={
            dialog === "help"
              ? "Ayuda"
              : dialog === "payment"
                ? "Pasarela externa de prueba"
                : dialog === "cash"
                  ? "Representante autorizado"
                  : "Confirmar acción"
          }
          close={() => setDialog("")}
        >
          {dialog === "help" ? (
            <Faq />
          ) : dialog === "payment" ? (
            <div className="grid gap-4">
              <Notice>
                No ingreses datos de tarjetas. Seleccioná el resultado que querés simular para{" "}
                {money(projected, usedCurrency)}.
              </Notice>
              <Field label="Resultado de prueba">
                <select
                  className={input}
                  value={payment}
                  onChange={(ev) => setPayment(ev.target.value)}
                >
                  {paymentStates.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </Field>
              <label className="text-sm">
                <input
                  type="checkbox"
                  checked={fail}
                  onChange={(ev) => setFail(ev.target.checked)}
                />{" "}
                Simular error de WhatsApp
              </label>
              <button className={primary} onClick={checkoutResult}>
                Volver a acredit.ar
              </button>
            </div>
          ) : dialog === "cash" ? (
            <div className="grid gap-3">
              <Notice>
                Mensaje para Lucía Torres (sin envío): Quiero coordinar {totalQty} entradas para{" "}
                {currentEvent.name}: {tiers.join(", ")}. La emisión depende del efectivo recibido y
                el cupo disponible.
              </Notice>
              <a className={primary} href="#/demo">
                Volver al centro de demostración
              </a>
            </div>
          ) : (
            <button
              className={primary}
              onClick={() => {
                setDialog("");
                setNotice("Acción confirmada en la demo.");
              }}
            >
              Confirmar en la demo
            </button>
          )}
        </Dialog>
      )}{" "}
    </div>
  );
}
