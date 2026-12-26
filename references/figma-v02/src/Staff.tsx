import { useState, useEffect, type FormEvent, type Dispatch, type SetStateAction } from "react";
import {
  Badge,
  Dialog,
  Field,
  Icon,
  Notice,
  input,
  panel,
  primary,
  secondary,
  saveText,
} from "./ui";
import {
  type Person,
  blankPerson,
  defaultProfile,
  type Order,
  type EventItem,
  orderDate,
  money,
  countOpen,
  quote,
  ticketStatus,
} from "./model";
import { Attendees } from "./Attendees";
import { Selector } from "./Event";
type Scan = { code: string; event: string; name: string; time: string };
export function Cash({
  events,
  view,
  orders,
  addOrder,
}: {
  events: EventItem[];
  view: string;
  orders: Order[];
  addOrder: (o: Order) => void;
}) {
  const [eventId, setEventId] = useState(events[0]?.id || ""),
    [buyer, setBuyer] = useState(""),
    [found, setFound] = useState(false),
    [qty, setQty] = useState<Record<string, number>>({}),
    [people, setPeople] = useState<Person[]>([]),
    [paid, setPaid] = useState(""),
    [received, setReceived] = useState(false),
    [scenario, setScenario] = useState("Normal"),
    [result, setResult] = useState(""),
    [last, setLast] = useState<Order | null>(null),
    [confirm, setConfirm] = useState(false);
  const event = events.find((e) => e.id === eventId);
  if (!event) return <Notice>No tenés eventos asignados.</Notice>;
  const q = quote(event, qty),
    total = q.amount;
  const cashOrders = orders.filter(
    (o) => o.method === "Efectivo con representante" && events.some((e) => e.id === o.event.id),
  );
  function verify(): string {
    if (scenario !== "Normal") return scenario;
    if (
      !event ||
      !q.valid ||
      people.length !== q.count ||
      (event.unique &&
        new Set(people.map((p) => [p.docType, p.country, p.doc.trim().toUpperCase()].join())).size <
          people.length)
    )
      return "Revisá el cupo, las cantidades y los documentos repetidos.";
    if (!found) return "Buscá primero al comprador registrado.";
    if (!people.every((p) => p.first.trim() && p.last.trim() && p.doc.trim()))
      return "Completá los datos nominales de cada asistente.";
    if (Number(paid) !== total) return `El importe recibido debe ser ${money(total, q.currency)}.`;
    if (!received) return "Confirmá que recibiste el efectivo.";
    if (
      cashOrders.some(
        (o) =>
          o.event.id === event.id &&
          o.amount === total &&
          o.people.map((p) => p.doc).join() === people.map((p) => p.doc).join(),
      )
    )
      return "Ya registraste una operación con estos asistentes e importe.";
    return "";
  }
  function submit(ev: FormEvent) {
    ev.preventDefault();
    const issue = verify();
    setResult(issue);
    setLast(null);
    if (!issue) setConfirm(true);
  }
  function emit() {
    const issue = verify();
    setConfirm(false);
    if (issue || !event) {
      setResult(issue || "El evento ya no está disponible.");
      return;
    }
    const o: Order = {
      id: `AR-${String(184 + orders.length).padStart(6, "0")}`,
      event,
      people,
      tiers: q.tiers,
      ids: q.ids,
      buyer: "Juan Pérez",
      amount: total,
      currency: q.currency,
      method: "Efectivo con representante",
      status: "Pago aprobado",
      date: orderDate(),
    };
    addOrder(o);
    setLast(o);
    setResult("");
    setReceived(false);
    setPaid("");
  }
  if (view === "historial")
    return (
      <section className={`${panel} grid gap-4`}>
        <h2 className="font-display text-xl font-extrabold">Operaciones registradas</h2>
        {[...new Set(cashOrders.map((o) => o.currency))].map((c) => (
          <strong key={c}>
            Lucía Torres ·{" "}
            {money(
              cashOrders.filter((o) => o.currency === c).reduce((n, o) => n + o.amount, 0),
              c,
            )}
          </strong>
        ))}
        {cashOrders.length ? (
          cashOrders.map((o) => (
            <div key={o.id} className="rounded-lg border border-line p-3 text-sm">
              <Badge>{o.status}</Badge>
              <p className="mt-2 font-bold">
                {o.id} · {money(o.amount, o.currency)}
              </p>
              <p className="text-muted">
                {o.event.name} · {o.people.length} entradas ·{" "}
                {new Date(o.date).toLocaleString("es-AR")} · Juan Pérez · Lucía Torres
              </p>
            </div>
          ))
        ) : (
          <Notice>Todavía no se registraron cobros en esta sesión.</Notice>
        )}
      </section>
    );
  return (
    <form className={`${panel} grid gap-4`} onSubmit={submit}>
      {result && <Notice tone="red">{result}</Notice>}
      {last && (
        <Notice>
          <strong>Entradas emitidas en la demo.</strong> Orden {last.id} · {last.people.length}{" "}
          entradas · {money(last.amount, last.currency)}. Podés consultarlas en Mi cuenta al iniciar
          una sesión de prueba.
          <button
            type="button"
            className={secondary}
            onClick={() =>
              saveText(
                last.id + ".txt",
                `acredit.ar · Comprobante ficticio sin validez fiscal · ${last.id} · ${money(last.amount, last.currency)}`,
              )
            }
          >
            Comprobante
          </button>
        </Notice>
      )}
      <Field label="Evento asignado">
        <select
          className={input}
          value={eventId}
          onChange={(ev) => {
            setEventId(ev.target.value);
            setQty({});
            setPeople([]);
            setPaid("");
            setReceived(false);
            setResult("");
            setLast(null);
          }}
        >
          {events.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name}
            </option>
          ))}
        </select>
      </Field>
      {event && (
        <Notice>
          {countOpen(event)} cupos sin comprometer · {event.status}
        </Notice>
      )}
      <Field label="Buscar comprador registrado">
        <input
          className={input}
          value={buyer}
          placeholder="Juan Pérez o juan@example.com"
          onChange={(ev) => {
            setBuyer(ev.target.value);
            setFound(false);
          }}
        />
      </Field>
      <button
        className={secondary}
        type="button"
        onClick={() => {
          const q = buyer.trim().toLowerCase();
          const valid =
            q !== "" && ["juan pérez", "juan perez", "juan@example.com"].some((t) => t.includes(q));
          setFound(valid);
          setResult(
            valid ? "" : "No encontramos a ese comprador registrado. Probá con Juan Pérez.",
          );
        }}
      >
        Buscar comprador
      </button>
      {found && <Notice>Comprador registrado: Juan Pérez · juan@example.com</Notice>}

      <Selector
        event={event}
        q={q}
        change={(id, n) => {
          const next = { ...qty, [id]: n };
          setQty(next);
          setReceived(false);
          setPeople(quote(event, next).ids.map((_, i) => people[i] || { ...blankPerson }));
        }}
      />
      {people.length > 0 && (
        <Attendees
          q={q}
          event={event}
          people={people}
          update={setPeople}
          profile={defaultProfile}
        />
      )}
      <Field label={`Importe recibido · Total ${money(total, q.currency)}`}>
        <input
          className={input}
          min="0"
          type="number"
          value={paid}
          required
          onChange={(ev) => setPaid(ev.target.value)}
        />
      </Field>
      <label className="flex min-h-11 items-center gap-2 text-sm font-semibold">
        <input
          type="checkbox"
          checked={received}
          onChange={(ev) => setReceived(ev.target.checked)}
        />{" "}
        Confirmo que recibí el efectivo.
      </label>
      <Field label="Escenario de demostración">
        <select className={input} value={scenario} onChange={(ev) => setScenario(ev.target.value)}>
          {[
            "Normal",
            "Reserva vencida. Consultá el cupo otra vez.",
            "Operación duplicada. Revisá el historial.",
            "No tenés permisos para emitir en este evento.",
          ].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </Field>
      <button disabled={!q.valid || !found || !received} className={primary}>
        Solicitar emisión de entradas
      </button>
      {confirm && (
        <Dialog title="Confirmar cobro en efectivo" close={() => setConfirm(false)}>
          <div className="grid gap-3">
            <Notice tone="amber">
              Confirmás haber recibido en efectivo {money(total, q.currency)} y emitir{" "}
              {people.length} entradas de prueba. Confirmá solo si registraste el efectivo recibido.
            </Notice>
            <button type="button" className={primary} onClick={emit}>
              Confirmar y emitir
            </button>
          </div>
        </Dialog>
      )}
    </form>
  );
}

const simulated: Record<string, [string, string]> = {
  usada: ["Entrada ya utilizada", "Ingreso anterior a las 18:10 · Acceso principal."],
  otro: ["Entrada de otro evento", "Seleccioná el evento correcto y volvé a validar."],
  anulada: ["Entrada anulada", "La entrada no está vigente. Derivá a la mesa de ayuda."],
  bloqueada: ["Entrada bloqueada", "No autorices el acceso. Derivá a la mesa de ayuda."],
  desconocida: ["Código inexistente", "Revisá el código antes de volver a intentar."],
  permisos: ["Cámara sin permisos", "Habilitá la cámara o ingresá el código manualmente."],
  error: ["Error de cámara", "Volvé al escáner o usá el ingreso manual."],
  desconectado: ["Sin conexión", "No se puede validar ni autorizar el ingreso sin conexión."],
};
export function CheckIn({
  events,
  view,
  orders,
  scans,
  setScans,
}: {
  events: EventItem[];
  view: string;
  orders: Order[];
  scans: Scan[];
  setScans: Dispatch<SetStateAction<Scan[]>>;
}) {
  const [eventId, setEventId] = useState(events[0]?.id || ""),
    [manual, setManual] = useState(view === "manual"),
    [code, setCode] = useState(""),
    [scenario, setScenario] = useState("valida"),
    [outcome, setOutcome] = useState<{ title: string; copy: string; valid?: boolean } | null>(
      view === "duplicada"
        ? { title: "Entrada ya utilizada", copy: "Juan Pérez · Acceso principal · 18:10" }
        : null,
    ),
    [flash, setFlash] = useState(false),
    [working, setWorking] = useState(false);
  const event = events.find((x) => x.id === eventId);
  const [continuous, setContinuous] = useState(false),
    [delay, setDelay] = useState(3);
  useEffect(() => {
    if (!outcome?.valid || !continuous) return;
    const id = setTimeout(() => {
      setOutcome(null);
      setManual(false);
      setCode("");
    }, delay * 1000);
    return () => clearTimeout(id);
  }, [continuous, delay, outcome]);
  const history = scans.filter((x) => x.event === eventId);
  function validate(raw: string) {
    const key = raw
        .replace(/[-\s]/g, "")
        .toUpperCase()
        .replace(/^DEMO(\d{2})$/, "DEMO-$1")
        .replace(/^AR(\d{6})(\d{2})$/, "AR-$1-$2"),
      validDemo = key === "DEMO-01" || key === "DEMO-02";
    const prior = scans.find((s) => s.code === key && (validDemo ? s.event === eventId : true));
    const ticket = orders
      .flatMap((o) =>
        o.people.map((p, i) => ({
          order: o,
          p,
          i,
          tier: o.tiers[i],
          code: `${o.id}-${String(i + 1).padStart(2, "0")}`,
        })),
      )
      .find((x) => x.code === key);
    if (ticket && ticket.order.event.id !== eventId) {
      setOutcome({ title: "Entrada de otro evento", copy: simulated.otro[1] });
      return;
    }
    if (prior) {
      setOutcome({
        title: "Entrada ya utilizada",
        copy: `${prior.name} · Ingreso anterior ${new Date(prior.time).toLocaleString("es-AR")} · Acceso principal.`,
      });
      return;
    }
    if (
      !event ||
      event.status === "Evento cancelado" ||
      (ticket && ticketStatus(ticket.order, ticket.i, events, scans) !== "Entrada válida") ||
      !(validDemo || ticket?.order.status === "Pago aprobado")
    ) {
      setOutcome({
        title: "Acceso denegado",
        copy: "El código no existe o el pago todavía no está confirmado.",
      });
      return;
    }
    const name = ticket
      ? `${ticket.p.first} ${ticket.p.last}`
      : key === "DEMO-02"
        ? "Pedro Gómez"
        : "Juan Pérez";
    const time = orderDate();
    setScans((old) => [{ code: key, event: eventId, name, time }, ...old]);
    setOutcome({
      title: "Ingreso autorizado",
      valid: true,
      copy: `${name} · ${ticket?.tier || "General"} · ${event.name} · ${new Date(time).toLocaleTimeString("es-AR")}`,
    });
  }
  function scan() {
    if (scenario !== "valida") {
      const [title, copy] = simulated[scenario];
      setOutcome({
        title: scenario === "usada" ? title : "Acceso denegado",
        copy: title + " · " + copy,
      });
      return;
    }
    setWorking(true);
    setTimeout(() => {
      validate("DEMO-01");
      setWorking(false);
    }, 350);
  }
  return (
    <div className="grid gap-4 xl:grid-cols-[1.35fr_1fr]">
      <section className={`${panel} grid content-start gap-4`}>
        <Field label="Evento asignado">
          <select
            className={input}
            disabled={working}
            value={eventId}
            onChange={(ev) => {
              setEventId(ev.target.value);
              setOutcome(null);
              setCode("");
            }}
          >
            {events.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </select>
        </Field>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge>{scenario === "desconectado" ? "Sin conexión" : "Conectividad de prueba"}</Badge>
          <strong className="text-sm">
            {history.length} {history.length === 1 ? "acreditación" : "acreditaciones"}
          </strong>
        </div>
        <p className="text-sm font-semibold">Sofía Benítez · Acceso principal</p>
        <p className="text-sm">
          Pendientes: {Math.max(0, (event?.sold || 0) - history.length)} · Asistencia:{" "}
          {Math.round((history.length / Math.max(1, event?.sold || 0)) * 100)} %
        </p>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={continuous}
            onChange={(ev) => setContinuous(ev.target.checked)}
          />{" "}
          Escaneo continuo
        </label>
        {continuous && (
          <Field label="Volver tras un ingreso autorizado">
            <select className={input} value={delay} onChange={(ev) => setDelay(+ev.target.value)}>
              {[2, 3, 5].map((n) => (
                <option value={n} key={n}>
                  {n} segundos
                </option>
              ))}
            </select>
          </Field>
        )}
        {view !== "historial" &&
          (outcome ? (
            <div
              className={`grid gap-3 rounded-xl border p-5 ${outcome.valid ? "border-emerald-300 bg-emerald-50 text-emerald-950" : outcome.title === "Entrada ya utilizada" ? "border-amber-300 bg-amber-50 text-amber-950" : "border-rose-300 bg-rose-50 text-rose-950"}`}
              role="status"
            >
              <Icon name={outcome.valid ? "check" : "shield"} size={34} />
              <h2 className="font-display text-2xl font-extrabold">{outcome.title}</h2>
              <p className="text-sm">{outcome.copy}</p>
              {outcome.valid && continuous && (
                <small>Sonido y vibración simulados · Regreso en {delay} s</small>
              )}
              <button
                className={primary}
                onClick={() => {
                  setOutcome(null);
                  setCode("");
                  setManual(false);
                }}
              >
                Volver al escáner
              </button>
            </div>
          ) : manual ? (
            <form
              className="grid gap-3"
              onSubmit={(ev) => {
                ev.preventDefault();
                if (scenario === "desconectado")
                  setOutcome({ title: simulated.desconectado[0], copy: simulated.desconectado[1] });
                else {
                  setWorking(true);
                  setTimeout(() => {
                    validate(code);
                    setWorking(false);
                  }, 300);
                }
              }}
            >
              <Field label="Código alfanumérico">
                <input
                  autoCapitalize="characters"
                  autoComplete="off"
                  autoFocus
                  className={input}
                  required
                  placeholder="DEMO-01"
                  value={code}
                  onChange={(ev) => setCode(ev.target.value)}
                />
              </Field>
              <Notice>
                Probá DEMO-01, DEMO-02 o el código de una entrada confirmada de esta sesión.
              </Notice>
              <button disabled={working} className={primary}>
                {working ? "Validando…" : "Validar código"}
              </button>
              <button type="button" className={secondary} onClick={() => setManual(false)}>
                Volver al escáner
              </button>
            </form>
          ) : (
            <>
              <div
                className={`grid min-h-64 place-items-center rounded-xl p-4 text-center text-white ${flash ? "bg-[#27466e]" : "bg-navy"}`}
              >
                <div className="grid justify-items-center gap-2">
                  <Icon name="scan" size={72} />
                  <strong>{working ? "Validando entrada…" : "Escáner de demostración"}</strong>
                  <p className="text-sm text-slate-200">
                    No se activa la cámara ni la linterna del dispositivo.
                  </p>
                </div>
              </div>
              <Field label="Escenario de escaneo">
                <select
                  className={input}
                  value={scenario}
                  onChange={(ev) => setScenario(ev.target.value)}
                >
                  <option value="valida">Escanear DEMO-01</option>
                  {Object.entries(simulated).map(([k, [label]]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </Field>
              <button className={`${primary} min-h-13`} disabled={working} onClick={scan}>
                <Icon name="scan" /> {working ? "Validando…" : "Simular escaneo QR"}
              </button>
              <div className="grid gap-2 sm:grid-cols-2">
                <button className={secondary} disabled={working} onClick={() => setManual(true)}>
                  Ingresar código manualmente
                </button>
                <button className={secondary} aria-pressed={flash} onClick={() => setFlash(!flash)}>
                  Linterna simulada
                </button>
              </div>
            </>
          ))}
      </section>
      <section className={`${panel} grid content-start gap-3`}>
        <h2 className="font-display text-xl font-extrabold">Ingresos recientes</h2>
        {history.length ? (
          history.slice(0, 10).map((s) => (
            <div key={s.code} className="rounded-lg border border-line p-3 text-sm">
              <Badge>Ingreso acreditado</Badge>
              <p className="mt-2 font-bold">
                {s.name} · {s.code}
              </p>
              <p className="text-muted">
                {new Date(s.time).toLocaleTimeString("es-AR")} · Acceso principal
              </p>
            </div>
          ))
        ) : (
          <Notice>No hay ingresos confirmados para este evento.</Notice>
        )}
      </section>
    </div>
  );
}
