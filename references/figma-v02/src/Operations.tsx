import { useState, type Dispatch, type FormEvent, type SetStateAction } from "react";
import {
  Badge,
  Dialog,
  Field,
  Icon,
  Notice,
  Photo,
  btn,
  input,
  panel,
  primary,
  saveText,
  secondary,
  Brand,
  goto,
} from "./ui";
import {
  countOpen,
  dateLabel,
  money,
  onSale,
  orderDate,
  type EventItem,
  type Order,
  configuration,
  capacityError,
  team,
  methods,
} from "./model";

import { Editor, validation } from "./Editor";
import { Cash, CheckIn } from "./Staff";
function Occupancy({ e }: { e: EventItem }) {
  return (
    <div className="mt-3">
      <div className="flex h-2 overflow-hidden rounded-full bg-slate-200">
        <span className="bg-action" style={{ width: (e.sold / e.capacity) * 100 + "%" }} />
        <span className="bg-amber-400" style={{ width: (e.reserved / e.capacity) * 100 + "%" }} />
      </div>
      <p className="mt-1 text-xs text-muted">
        {Math.round(((e.sold + e.reserved) / e.capacity) * 100)} % comprometido
      </p>
    </div>
  );
}
type Scan = { code: string; event: string; name: string; time: string };
type Props = {
  role: string;
  view: string;
  events: EventItem[];
  updateEvents: Dispatch<SetStateAction<EventItem[]>>;
  orders: Order[];
  addOrder: (o: Order) => void;
  scans: Scan[];
  setScans: Dispatch<SetStateAction<Scan[]>>;
};
const navOrganizer = [
  [
    "Eventos asignados",
    ["Dashboard", "dashboard", "grid"],
    ["Eventos", "eventos", "calendar"],
    ["Cupos", "inventario", "ticket"],
    ["Asistentes", "ordenes", "users"],
    ["Pagos", "pagos", "shield"],
    ["Acreditaciones", "acreditaciones", "scan"],
    ["Informes", "reportes", "grid"],
  ],
];
const navAdmin = [
  [
    "Operación",
    ["Dashboard", "dashboard", "grid"],
    ["Eventos", "eventos", "calendar"],
    ["Inventario y entradas", "inventario", "layers"],
    ["Órdenes de compra", "ordenes", "ticket"],
    ["Pagos", "pagos", "shield"],
    ["Cobros en efectivo", "cobros", "cash"],
  ],
  [
    "Equipo",
    ["Organizaciones", "organizaciones", "users"],
    ["Usuarios", "usuarios", "user"],
    ["Representantes", "representantes", "users"],
    ["Acreditadores", "acreditadores", "scan"],
  ],
  [
    "Control",
    ["Notificaciones", "notificaciones", "mail"],
    ["Reportes", "reportes", "chart"],
    ["Auditoría", "auditoria", "shield"],
    ["Configuración", "configuracion", "tune"],
  ],
];
const viewNames: Record<string, string> = {
  editor: "Editor de eventos",
  dashboard: "Resumen operativo",
  eventos: "Gestión de eventos",
  inventario: "Inventario y cupos",
  ordenes: "Órdenes de compra",
  pagos: "Pagos y conciliación",
  cobros: "Cobros en efectivo",
  organizaciones: "Organizaciones",
  usuarios: "Usuarios y permisos",
  representantes: "Representantes",
  acreditadores: "Personal de acreditación",
  notificaciones: "Notificaciones",
  reportes: "Reportes",
  auditoria: "Auditoría",
  configuracion: "Configuración",
  acreditaciones: "Acreditaciones",
};
type Log = { action: string; resource: string; date: string };
const userRows = [
  ["Inés Molina", "SUPER_ADMIN", "Administración general"],
  ["Martín Álvarez", "ORGANIZER", "Red Federal de Tecnología"],
  ["Lucía Torres", "CASH_REPRESENTATIVE", "Congreso de Tecnología"],
  ["Sofía Benítez", "CHECKIN_STAFF", "Ingreso principal"],
  ["Juan Pérez", "CUSTOMER", "Cuenta de prueba"],
];

function csv(data: (string | number)[][]) {
  return data
    .map((row) => row.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(","))
    .join("\n");
}
function Metric({
  label,
  value,
  icon,
  caption,
}: {
  label: string;
  value: string | number;
  icon: string;
  caption: string;
}) {
  return (
    <div className={`${panel} min-w-0 p-4 sm:p-5`}>
      <span className="mb-3 grid size-10 place-items-center rounded-lg bg-blue-50 text-action">
        <Icon name={icon} size={18} />
      </span>
      <p className="text-sm font-semibold text-muted">{label}</p>
      <p className="my-1 break-words font-display text-2xl font-extrabold tracking-tight">
        {value}
      </p>
      <p className="text-sm text-muted">{caption}</p>
    </div>
  );
}

export function Operations({
  role,
  view,
  events,
  updateEvents,
  orders,
  addOrder,
  scans,
  setScans,
}: Props) {
  const admin = role === "admin",
    organizer = role === "organizador",
    cash = role === "efectivo",
    checkin = role === "acreditacion";
  const assigned = admin
    ? events
    : events.filter(
        (e) =>
          e.staff.includes(team[organizer ? 0 : cash ? 1 : 2]) &&
          (!cash || e.methods.includes(methods[2])),
      );
  const [collapsed, collapse] = useState(false),
    [profile, showProfile] = useState(false);
  const [filter, setFilter] = useState(""),
    [period, setPeriod] = useState("30"),
    [search, setSearch] = useState(""),
    [eventStatus, setEventStatus] = useState(""),
    [page, setPage] = useState(0),
    [orderFilter, setOrderFilter] = useState(""),
    [details, setDetails] = useState<Order | null>(null),
    [log, setLog] = useState<Log[]>([]),
    [capacity, setCapacity] = useState(""),
    [notice, setNotice] = useState(""),
    [error, setError] = useState(""),
    [draft, setDraft] = useState<EventItem | null>(admin && view === "editor" ? assigned[0] : null),
    [stage, setStage] = useState(0),
    [confirm, setConfirm] = useState(""),
    [menu, setMenu] = useState(false),
    [userDetail, setUserDetail] = useState<string[]>([]),
    [inactive, setInactive] = useState<string[]>([]),
    [settings, setSettings] = useState<Record<string, string>>({});
  const filtered = assigned.filter((e) => !filter || e.id === filter);
  const selected = assigned.find((e) => e.id === filter) || assigned[0];
  const periodStart = Date.now() - Number(period) * 86400000;
  const scopedOrders = orders.filter(
    (o) => filtered.some((e) => e.id === o.event.id) && new Date(o.date).getTime() >= periodStart,
  );
  const scopedScans = scans.filter(
    (s) => filtered.some((e) => e.id === s.event) && new Date(s.time).getTime() >= periodStart,
  );
  const sold = filtered.reduce((a, b) => a + b.sold, 0),
    reserved = filtered.reduce((a, b) => a + b.reserved, 0),
    open = filtered.reduce((a, b) => a + countOpen(b), 0);
  const base = `#/ops/${role}`;
  const [queryError, setQueryError] = useState(false);
  function config(k: string, v: string) {
    setSettings((prev) => ({ ...prev, [k]: v }));
  }
  function audit(action: string, resource: string) {
    setLog((old) => [{ action, resource, date: orderDate() }, ...old]);
  }
  function prompt(message: string, fail = false) {
    setError(fail ? message : "");
    setNotice(fail ? "" : message);
  }
  function changeView() {
    setFilter("");
    setNotice("");
    setError("");
    setSearch("");
    setPage(0);
    setMenu(false);
    setDraft(null);
  }
  function newEvent() {
    setDraft({
      ...configuration(30000),
      id: `evento-${Date.now()}`,
      name: "",
      category: "Congreso",
      date: new Date(Date.now() + 86400000 * 30).toISOString(),
      city: "",
      venue: "",
      image: "expo",
      price: 30000,
      status: "Borrador",
      capacity: 200,
      sold: 0,
      reserved: 0,
      organizer: "Red Federal de Tecnología",
      description: "",
    });
    setStage(0);
    prompt("");
  }
  function edit(ev: EventItem) {
    setDraft({ ...ev });
    setStage(0);
    prompt("");
  }
  function discard() {
    if (window.confirm("¿Descartar cambios sin guardar?")) {
      setDraft(null);
      prompt("");
    }
  }
  function persist(status?: string) {
    if (!draft) return;
    const entry = { ...draft, status: status || draft.status, price: draft.categories[0].price };
    const error =
      capacityError(entry, entry.capacity) ||
      (entry.status !== "Borrador" && validation(entry).find(Boolean));
    if (error || !entry.name.trim() || !entry.date) {
      prompt(error || "Completá nombre y fecha para guardar.", true);
      return;
    }
    if (
      entry.slug &&
      (!/^[a-z0-9-]+$/.test(entry.slug) ||
        events.some((x) => x.id !== entry.id && (x.slug === entry.slug || x.id === entry.slug)))
    ) {
      prompt("Usá un identificador único con letras minúsculas, números y guiones.", true);
      return;
    }
    updateEvents((old) =>
      old.some((e) => e.id === entry.id)
        ? old.map((e) => (e.id === entry.id ? entry : e))
        : [entry, ...old],
    );
    audit(status ? "Publicó un evento" : "Guardó un evento", entry.name);
    setDraft(null);
    prompt("Evento guardado en esta sesión.");
  }
  const editor = draft && (
    <Editor
      event={draft}
      update={setDraft}
      stage={stage}
      setStage={setStage}
      save={persist}
      cancel={discard}
      publish={() => setConfirm("publicar")}
    />
  );
  function action(e: EventItem, k: string) {
    if (k === "Duplicar configuración") {
      edit({
        ...e,
        id: "evento-" + Date.now(),
        name: e.name + " · Copia",
        slug: "",
        sold: 0,
        reserved: 0,
        feature: 0,
        status: "Borrador",
        categories: e.categories.map((t) => ({ ...t, used: 0 })),
        phases: e.phases.map((p) => ({ ...p, used: 0 })),
      });
    } else if (k === "Vista previa" || k === "Personal") {
      edit(e);
      setStage(k === "Personal" ? 6 : 8);
    } else if (k === "Copiar enlace") {
      const url = location.href.split("#")[0] + "#/evento/" + (e.slug || e.id);
      navigator.clipboard
        ?.writeText(url)
        .then(() => prompt("Enlace copiado."))
        .catch(() => prompt(url));
    } else if (["Asistentes", "Ventas"].includes(k)) {
      setFilter(e.id);
      setPage(0);
      setSearch("");
      goto("/ops/admin/" + (k === "Ventas" ? "pagos" : "ordenes"));
    } else if (k) {
      updateEvents((old) =>
        old.map((x) =>
          x.id === e.id
            ? { ...x, status: k === "Pausar ventas" ? "Venta pausada" : "Venta activa" }
            : x,
        ),
      );
      audit(k, e.name);
    }
  }
  function updateCapacity(ev: FormEvent) {
    ev.preventDefault();
    if (!admin || !selected) return;
    const n = Number(capacity);
    if (n < selected.sold + selected.reserved || n < 1) {
      prompt(capacityError(selected, n), true);
      return;
    }
    updateEvents((old) => old.map((x) => (x.id === selected.id ? { ...x, capacity: n } : x)));
    audit("Actualizó la capacidad", selected.name);
    setCapacity("");
    prompt("Capacidad actualizada.");
  }
  function exportReport() {
    saveText(
      "acreditar-reporte.csv",
      csv([
        ["Evento", "Capacidad", "Vendidas", "Reservadas", "Disponibles"],
        ...filtered.map((e) => [e.name, e.capacity, e.sold, e.reserved, countOpen(e)]),
        [],
        ["Orden", "Evento", "Moneda", "Importe", "Medio", "Estado"],
        ...scopedOrders.map((o) => [o.id, o.event.name, o.currency, o.amount, o.method, o.status]),
      ]),
      "text/csv",
    );
    audit("Exportó un reporte", filter || "Eventos visibles");
  }
  const orderedPayments = (
    view === "cobros"
      ? scopedOrders.filter((o) => o.method === "Efectivo con representante")
      : scopedOrders
  ).filter(
    (o) =>
      (!orderFilter || o.status === orderFilter) &&
      (!search ||
        `${o.event.name} ${o.id} ${o.people.map((p) => p.first + " " + p.last).join(" ")}`
          .toLowerCase()
          .includes(search.toLowerCase())),
  );
  const listed = filtered.filter(
    (e) =>
      (!eventStatus || e.status === eventStatus) &&
      (!search || `${e.name} ${e.organizer}`.toLowerCase().includes(search.toLowerCase())),
  );
  const approvedOrders = scopedOrders.filter((o) => o.status === "Pago aprobado");
  const revenue = ["ARS", "USD", "BRL"].map(
    (c) =>
      [
        c,
        approvedOrders.filter((o) => o.currency === c).reduce((a, o) => a + o.amount, 0),
      ] as const,
  );
  const saleBuckets = Array.from({ length: 6 }, (_, i) => {
    const min = periodStart + (i * (Date.now() - periodStart)) / 6,
      max = periodStart + ((i + 1) * (Date.now() - periodStart)) / 6;
    return {
      label: new Date(min).toLocaleDateString("es-AR", { day: "numeric", month: "short" }),
      count: approvedOrders
        .filter((o) => {
          const t = Date.parse(o.date);
          return t >= min && (i === 5 || t < max);
        })
        .reduce((sum, o) => sum + o.people.length, 0),
    };
  });
  const scale = Math.max(1, ...saleBuckets.map((b) => b.count));
  const dashboard = (
    <>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {(
          [
            ["Eventos con venta", filtered.filter(onSale).length, "calendar", "Cupo disponible"],
            ["Entradas vendidas", sold, "ticket", "Acumulado de los eventos"],
            ["Reservas activas", reserved, "clock", "Cupos comprometidos"],
            ["Cupos disponibles", open, "users", "Cupos sin comprometer"],
            [
              "Recaudación bruta",
              money(revenue[0][1]),
              "shield",
              `${money(revenue[1][1], "USD")} · ${money(revenue[2][1], "BRL")}`,
            ],
            [
              "Pagos pendientes",
              scopedOrders.filter(
                (o) => o.status.includes("pendiente") || o.status.includes("Procesando"),
              ).length,
              "clock",
              "En el período",
            ],
            [
              "Reembolsos",
              scopedOrders.filter((o) => /reintegr|reembols/i.test(o.status)).length,
              "ticket",
              "En el período",
            ],
            [
              "Asistentes acreditados",
              scopedScans.length,
              "scan",
              "Ingresos de prueba en el período",
            ],
          ] as const
        ).map(([label, value, icon, caption]) => (
          <Metric key={label} {...{ label, value, icon, caption }} />
        ))}
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <section className={panel}>
          <h2 className="font-display text-lg font-extrabold">Evolución de ventas</h2>
          <p className="mt-1 text-sm text-muted">
            Entradas confirmadas en esta sesión por intervalo.
          </p>
          <div className="mt-4 grid grid-cols-3 gap-2 min-[550px]:grid-cols-6">
            {saleBuckets.map((b, i) => (
              <div key={i} className="grid text-center text-xs font-semibold text-muted">
                <strong className="text-sm text-ink">{b.count}</strong>
                <div className="mx-auto my-1 flex h-20 w-6 items-end rounded-sm bg-blue-50">
                  <div
                    className="w-full rounded-sm bg-action"
                    style={{ height: `${(b.count / scale) * 100}%` }}
                  />
                </div>
                {b.label}
              </div>
            ))}
          </div>
        </section>
        <section className={`${panel} grid content-start gap-3`}>
          <h2 className="font-display text-lg font-extrabold">Medios de pago</h2>
          {["Mercado Pago", "Pago internacional", "Efectivo con representante"].map((m) => {
            const num = approvedOrders.filter((o) => o.method === m).length;
            return (
              <div key={m}>
                <div className="flex justify-between gap-2 text-sm">
                  <span>{m}</span>
                  <strong>{num}</strong>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-blue-50">
                  <div
                    className="h-full bg-action"
                    style={{
                      width: `${approvedOrders.length ? (num / approvedOrders.length) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </section>
      </div>
      <section className={`${panel} mt-4 grid gap-3`}>
        <h2 className="text-lg font-bold">Ocupación y ventas por categoría</h2>
        {filtered.map((e) => (
          <div key={e.id}>
            <strong>{e.name}</strong>
            <Occupancy e={e} />
            <div className="flex flex-wrap gap-3 text-sm text-muted">
              {e.categories.map((t) => (
                <span key={t.id}>
                  {t.name}:{" "}
                  {
                    approvedOrders
                      .filter((o) => o.event.id === e.id)
                      .flatMap((o) => o.ids)
                      .filter((id) => id === t.id).length
                  }{" "}
                  ventas de sesión
                </span>
              ))}
            </div>
          </div>
        ))}
        <p className="text-sm">
          Período anterior:{" "}
          {
            orders.filter(
              (o) =>
                filtered.some((e) => e.id === o.event.id) &&
                Date.parse(o.date) < periodStart &&
                Date.parse(o.date) >= periodStart - Number(period) * 86400000 &&
                o.status === "Pago aprobado",
            ).length
          }{" "}
          operaciones aprobadas · Actual: {approvedOrders.length}
        </p>
        <strong>
          Neto registrado sin comisiones: {revenue.map(([c, n]) => money(n, c)).join(" · ")}
        </strong>
      </section>
    </>
  );
  const directory =
    view === "organizaciones"
      ? [...new Set(assigned.map((x) => x.organizer))].map((k) => [
          k,
          "Organización",
          `${assigned.filter((e) => e.organizer === k).length} eventos`,
        ])
      : userRows.filter((x) =>
          view === "representantes"
            ? x[1] === "CASH_REPRESENTATIVE"
            : view === "acreditadores"
              ? x[1] === "CHECKIN_STAFF"
              : true,
        );
  const roleName = admin
    ? "Administración"
    : organizer
      ? "Organizador"
      : cash
        ? "Representante"
        : "Acreditación";
  const name = admin ? "Inés Molina" : team[organizer ? 0 : cash ? 1 : 2];
  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-screen-2xl flex-wrap items-center justify-between gap-3 px-4 py-3 lg:px-8">
          <a href="#/demo">
            <Brand />
          </a>
          <div className="hidden text-sm lg:block">
            {selected?.organizer || roleName}
            {filter && " · " + selected?.name}
          </div>
          <div className="flex flex-wrap gap-2">
            {admin && (
              <a
                className={secondary}
                aria-label="Notificaciones"
                href="#/ops/admin/notificaciones"
              >
                <Icon name="mail" />
              </a>
            )}
            <button className={secondary} onClick={() => showProfile(true)}>
              {name} <Icon name="down" size={15} />
            </button>
          </div>
        </div>
      </header>
      {profile && (
        <Dialog title={name + " · " + roleName} close={() => showProfile(false)}>
          <div className="grid gap-3">
            <a href="#/" className={secondary}>
              Ver sitio público
            </a>
            <a href="#/demo" className={secondary}>
              Cambiar perfil de demostración
            </a>
            <a href="#/auth/personal" className={primary}>
              Cerrar sesión operativa
            </a>
          </div>
        </Dialog>
      )}
      <div
        className={`mx-auto grid w-full max-w-[1480px] gap-4 px-4 py-6 ${collapsed ? "compact lg:grid-cols-[80px_minmax(0,1fr)]" : "lg:grid-cols-[276px_minmax(0,1fr)]"} lg:gap-6 lg:px-8`}
      >
        {" "}
        <aside className={`${panel} h-fit p-3`}>
          <div className="flex items-center justify-between gap-2">
            <button
              className={`${secondary} px-3 max-lg:hidden`}
              aria-label="Contraer o expandir menú"
              onClick={() => collapse(!collapsed)}
            >
              <Icon name="menu" />
            </button>
            <div className="rail-label px-2 py-2">
              <p className="text-xs font-extrabold tracking-widest text-action uppercase">
                Espacio operativo
              </p>
              <h2 className="mt-1 font-display text-lg font-extrabold">
                {admin
                  ? "Administración"
                  : organizer
                    ? "Organizador"
                    : cash
                      ? "Representante"
                      : "Acreditación"}
              </h2>
            </div>
            <button
              className={`${secondary} lg:hidden`}
              aria-controls="nav-operativa"
              aria-expanded={menu}
              aria-label="Menú operativo"
              onClick={() => setMenu(!menu)}
            >
              <Icon name="menu" />
            </button>
          </div>
          <nav
            id="nav-operativa"
            aria-label="Navegación operativa"
            className={`${menu ? "grid" : "hidden lg:grid"} gap-2`}
          >
            {" "}
            {(admin || organizer
              ? admin
                ? navAdmin
                : navOrganizer
              : [
                  [
                    cash ? "Cobro y emisión" : "Ingreso",
                    ["Inicio", "dashboard", cash ? "ticket" : "scan"],
                    ["Historial", "historial", "clock"],
                  ],
                ]
            ).map((group) => (
              <div className="border-t border-line pt-2" key={String(group[0])}>
                <p className="rail-label px-2 text-xs font-bold tracking-wider text-muted uppercase">
                  {group[0]}
                </p>
                {group.slice(1).map((item) => {
                  const [label, key, icon] = item as string[];
                  return (
                    <a
                      href={`${base}/${key}`}
                      key={key}
                      aria-label={label}
                      title={label}
                      onClick={(ev) => {
                        if (draft && !window.confirm("¿Salir sin guardar?")) {
                          ev.preventDefault();
                          return;
                        }
                        changeView();
                      }}
                      aria-current={view === key ? "page" : undefined}
                      className={`${btn} w-full justify-start px-2 ${view === key ? "bg-blue-50 text-action" : "text-muted hover:bg-surface"}`}
                    >
                      <Icon name={icon} size={17} />
                      <span className="rail-label">{label}</span>
                    </a>
                  );
                })}
              </div>
            ))}{" "}
            <a
              href="#/demo"
              className={`${btn} rail-label justify-start border-t border-line px-2 text-action`}
            >
              Recorridos de prueba <Icon name="arrow" size={15} />
            </a>
            <a href="#/auth/personal" className={`${btn} rail-label justify-start px-2 text-muted`}>
              Cambiar perfil
            </a>
          </nav>
        </aside>{" "}
        <div className="min-w-0">
          <div className="mb-5">
            <p className="text-xs font-bold tracking-[.15em] text-action uppercase">
              Entorno de demostración
            </p>
            <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              {cash
                ? "Cobros presenciales"
                : checkin
                  ? "Control de ingreso"
                  : viewNames[view] || "Resumen operativo"}
            </h1>
            <p className="mt-2 text-sm text-muted">
              {admin
                ? "Administrá eventos, ventas y accesos desde un solo lugar."
                : organizer
                  ? "Consultá únicamente los eventos de tu organización."
                  : "Operaciones y validaciones simuladas, sin conexiones reales."}
            </p>
          </div>
          {(admin || organizer) &&
            !draft &&
            ["dashboard", "pagos", "ordenes", "cobros", "reportes", "acreditaciones"].includes(
              view,
            ) && (
              <div
                className={`${panel} mb-4 grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_auto] xl:items-end`}
              >
                <Field label="Evento">
                  <select
                    className={input}
                    value={filter}
                    onChange={(ev) => {
                      setFilter(ev.target.value);
                      setPage(0);
                      setCapacity("");
                    }}
                  >
                    <option value="">Todos los eventos visibles</option>
                    {assigned.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.name}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Período de operaciones">
                  <select
                    className={input}
                    value={period}
                    onChange={(ev) => setPeriod(ev.target.value)}
                  >
                    <option value="7">Últimos 7 días</option>
                    <option value="30">Últimos 30 días</option>
                    <option value="90">Últimos 90 días</option>
                  </select>
                </Field>
                <button
                  className={secondary}
                  onClick={() =>
                    prompt(
                      `Información de prueba actualizada a las ${new Date().toLocaleTimeString("es-AR")}.`,
                    )
                  }
                >
                  Actualizar
                </button>
              </div>
            )}
          {(error || notice) && (
            <div className="mb-4">
              <Notice tone={error ? "red" : "blue"}>{error || notice}</Notice>
            </div>
          )}
          {cash && (
            <Cash key={view} events={assigned} view={view} orders={orders} addOrder={addOrder} />
          )}
          {checkin && (
            <CheckIn
              key={view}
              events={assigned}
              view={view}
              orders={orders}
              scans={scans}
              setScans={setScans}
            />
          )}
          {(admin || organizer) && (
            <>
              {view === "dashboard" && dashboard}
              {["eventos", "editor"].includes(view) &&
                (draft && admin ? (
                  editor
                ) : (
                  <div className={`${panel} grid gap-4`}>
                    <div className="flex flex-wrap items-end gap-3">
                      <div className="min-w-0 flex-1">
                        <Field label="Buscar eventos">
                          <input
                            className={input}
                            value={search}
                            onChange={(ev) => {
                              setSearch(ev.target.value);
                              setPage(0);
                            }}
                            placeholder="Nombre u organización"
                          />
                        </Field>
                      </div>
                      <Field label="Estado">
                        <select
                          className={input}
                          value={eventStatus}
                          onChange={(ev) => {
                            setEventStatus(ev.target.value);
                            setPage(0);
                          }}
                        >
                          <option value="">Todos</option>
                          {[...new Set(assigned.map((e) => e.status))].map((t) => (
                            <option key={t}>{t}</option>
                          ))}
                        </select>
                      </Field>
                      {admin && (
                        <button className={primary} onClick={newEvent}>
                          <Icon name="plus" /> Crear evento
                        </button>
                      )}
                    </div>
                    {listed.length ? (
                      listed.slice(page * 5, page * 5 + 5).map((e) => (
                        <div
                          key={e.id}
                          className="grid gap-3 rounded-lg border border-line p-4 xl:grid-cols-[1.7fr_1fr_auto] xl:items-center"
                        >
                          <div>
                            <Photo name={e.image} style="mb-2 h-16 max-w-40 rounded-lg" />
                            <Badge>{e.status}</Badge>
                            <h3 className="mt-1 font-bold">{e.name}</h3>
                            <p className="text-sm text-muted">
                              {e.organizer} · {dateLabel(e.date)}
                            </p>
                            <Occupancy e={e} />
                          </div>
                          <dl className="grid grid-cols-2 gap-2 text-sm">
                            <div>
                              <dt className="text-muted">Capacidad</dt>
                              <dd className="font-bold">{e.capacity}</dd>
                            </div>
                            <div>
                              <dt className="text-muted">Vendidas</dt>
                              <dd className="font-bold">{e.sold}</dd>
                            </div>
                            <div>
                              <dt className="text-muted">Reservas</dt>
                              <dd className="font-bold">{e.reserved}</dd>
                            </div>
                            <div>
                              <dt className="text-muted">Disponibles</dt>
                              <dd className="font-bold">{countOpen(e)}</dd>
                            </div>
                          </dl>
                          {admin ? (
                            <div className="grid gap-2">
                              <button className={secondary} onClick={() => edit(e)}>
                                Editar
                              </button>
                              <select
                                aria-label={"Acciones de " + e.name}
                                className={`${input} max-w-44`}
                                value=""
                                onChange={(ev) => action(e, ev.target.value)}
                              >
                                <option value="">Acciones</option>
                                {[
                                  "Vista previa",
                                  "Copiar enlace",
                                  "Duplicar configuración",
                                  "Personal",
                                  "Asistentes",
                                  "Ventas",
                                  ...(onSale(e)
                                    ? ["Pausar ventas"]
                                    : e.status === "Venta pausada"
                                      ? ["Reanudar ventas"]
                                      : []),
                                ].map((t) => (
                                  <option key={t}>{t}</option>
                                ))}
                              </select>
                            </div>
                          ) : (
                            <a href={`#/evento/${e.id}`} className={secondary}>
                              Ver evento
                            </a>
                          )}
                        </div>
                      ))
                    ) : (
                      <Notice>No hay eventos que coincidan con estos filtros.</Notice>
                    )}
                    {listed.length > 5 && (
                      <div className="flex flex-wrap items-center gap-3 text-sm">
                        <button
                          className={secondary}
                          disabled={page === 0}
                          onClick={() => setPage(page - 1)}
                        >
                          Anterior
                        </button>
                        Página {page + 1} de {Math.ceil(listed.length / 5)}
                        <button
                          className={secondary}
                          disabled={(page + 1) * 5 >= listed.length}
                          onClick={() => setPage(page + 1)}
                        >
                          Siguiente
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              {view === "inventario" && selected && (
                <section className={`${panel} grid gap-4`}>
                  <Field label="Evento a consultar">
                    <select
                      className={input}
                      value={selected.id}
                      onChange={(ev) => {
                        setFilter(ev.target.value);
                        setCapacity("");
                        prompt("");
                      }}
                    >
                      {assigned.map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <h2 className="font-display text-xl font-extrabold">
                    Capacidad total: {selected.capacity}
                  </h2>
                  <div className="flex h-4 overflow-hidden rounded-full bg-slate-200">
                    {[selected.sold, selected.reserved, countOpen(selected)].map((n, i) => (
                      <span
                        key={i}
                        className={["bg-action", "bg-amber-400", "bg-slate-200"][i]}
                        style={{ width: `${(n / Math.max(1, selected.capacity)) * 100}%` }}
                      />
                    ))}
                  </div>
                  <dl className="grid gap-3 sm:grid-cols-3">
                    {[
                      ["Vendidas", selected.sold],
                      ["Reservadas", selected.reserved],
                      ["Disponibles", countOpen(selected)],
                    ].map(([t, n]) => (
                      <div key={t} className="rounded-lg border border-line px-3 py-2 text-sm">
                        <dt>{t}</dt>
                        <dd className="text-xl font-bold">{n}</dd>
                      </div>
                    ))}
                  </dl>
                  {selected.categories.map((t) => (
                    <p className="text-sm" key={t.id}>
                      {t.name}: {t.used} comprometidas · {t.quota || "Cupo compartido"}
                    </p>
                  ))}
                  {admin && (
                    <form
                      className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end"
                      onSubmit={updateCapacity}
                    >
                      <Field label="Nueva capacidad">
                        <input
                          className={input}
                          type="number"
                          min="1"
                          required
                          value={capacity}
                          placeholder={String(selected.capacity)}
                          onChange={(ev) => setCapacity(ev.target.value)}
                        />
                      </Field>
                      <button className={primary}>Actualizar capacidad</button>
                    </form>
                  )}
                </section>
              )}
              {["ordenes", "pagos", "cobros"].includes(view) && (
                <section className={`${panel} grid gap-4`}>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Buscar operación">
                      <input
                        className={input}
                        value={search}
                        onChange={(ev) => {
                          setSearch(ev.target.value);
                          setPage(0);
                        }}
                        placeholder="Orden, evento o asistente"
                      />
                    </Field>
                    <Field label="Estado de pago">
                      <select
                        className={input}
                        value={orderFilter}
                        onChange={(ev) => {
                          setOrderFilter(ev.target.value);
                          setPage(0);
                        }}
                      >
                        <option value="">Todos</option>
                        {[...new Set(scopedOrders.map((o) => o.status))].map((x) => (
                          <option key={x}>{x}</option>
                        ))}
                      </select>
                    </Field>
                  </div>
                  {orderedPayments.length ? (
                    orderedPayments.slice(page * 6, page * 6 + 6).map((o) => (
                      <div
                        key={o.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line p-4"
                      >
                        <div>
                          <Badge>{o.status}</Badge>
                          <h3 className="mt-2 font-bold">
                            {o.id} · {o.event.name}
                          </h3>
                          <p className="text-sm text-muted">
                            {o.people.length} entradas · {money(o.amount, o.currency)} · {o.method}
                          </p>
                        </div>
                        <button
                          className={secondary}
                          onClick={() => {
                            setDetails(o);
                            setQueryError(false);
                          }}
                        >
                          Ver detalle
                        </button>
                      </div>
                    ))
                  ) : (
                    <Notice>
                      No hay operaciones para estos filtros. Podés crear una desde la compra o el
                      panel de efectivo.
                    </Notice>
                  )}
                  {orderedPayments.length > 6 && (
                    <div className="flex items-center gap-2 text-sm">
                      <button
                        className={secondary}
                        disabled={page === 0}
                        onClick={() => setPage(page - 1)}
                      >
                        Anterior
                      </button>
                      Página {page + 1}
                      <button
                        className={secondary}
                        disabled={(page + 1) * 6 >= orderedPayments.length}
                        onClick={() => setPage(page + 1)}
                      >
                        Siguiente
                      </button>
                    </div>
                  )}
                </section>
              )}
              {["organizaciones", "usuarios", "representantes", "acreditadores"].includes(view) &&
                (admin ? (
                  <section className={`${panel} grid gap-3`}>
                    <Field label="Buscar">
                      <input
                        className={input}
                        value={search}
                        onChange={(ev) => setSearch(ev.target.value)}
                        placeholder="Nombre o rol"
                      />
                    </Field>
                    {directory
                      .filter((x) => x.join(" ").toLowerCase().includes(search.toLowerCase()))
                      .map((x) => (
                        <div
                          key={x[0]}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line p-4"
                        >
                          <div>
                            <strong>{x[0]}</strong>
                            <p className="text-sm text-muted">
                              {x[1]} · {x[2]}
                            </p>
                          </div>
                          <Badge>{inactive.includes(x[0]) ? "Cuenta suspendida" : "Activo"}</Badge>
                          <button className={secondary} onClick={() => setUserDetail(x)}>
                            Ver detalle
                          </button>
                        </div>
                      ))}
                  </section>
                ) : (
                  <Notice tone="red">Tu perfil no tiene acceso al directorio general.</Notice>
                ))}
              {view === "reportes" && (
                <>
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm text-muted">
                      Exportación de los eventos y operaciones visibles según los filtros.
                    </p>
                    <button className={primary} onClick={exportReport}>
                      Descargar CSV
                    </button>
                  </div>
                  {dashboard}
                </>
              )}
              {view === "auditoria" &&
                (admin ? (
                  <section className={`${panel} grid gap-3`}>
                    {log.length ? (
                      log.map((l, i) => (
                        <div key={i} className="rounded-lg border border-line p-3">
                          <strong className="text-sm">
                            {l.action} · {l.resource}
                          </strong>
                          <p className="text-sm text-muted">
                            Inés Molina · {new Date(l.date).toLocaleString("es-AR")}
                          </p>
                        </div>
                      ))
                    ) : (
                      <Notice>Las acciones operativas de esta sesión aparecerán acá.</Notice>
                    )}
                  </section>
                ) : (
                  <Notice tone="red">Auditoría disponible solo para administración.</Notice>
                ))}
              {view === "notificaciones" &&
                (admin ? (
                  <section className={`${panel} grid gap-3`}>
                    <Notice>No se conectaron servicios de correo ni WhatsApp.</Notice>
                    {scopedOrders.map((o) => (
                      <div key={o.id} className="rounded-lg border border-line p-3 text-sm">
                        <strong>
                          {o.id} · {o.event.name}
                        </strong>
                        <p className="mt-1 text-muted">
                          {o.status === "Pago aprobado"
                            ? `Correo: ${o.delivery?.[0] || "Pendiente"} · WhatsApp: ${o.delivery?.[1] || "Pendiente"}`
                            : "Sin envío: pago no confirmado"}
                        </p>
                      </div>
                    ))}
                  </section>
                ) : (
                  <Notice tone="red">Tu perfil no administra notificaciones globales.</Notice>
                ))}
              {view === "configuracion" &&
                (admin ? (
                  <form
                    className={`${panel} grid gap-3`}
                    onSubmit={(ev) => {
                      ev.preventDefault();
                      audit("Guardó preferencias", "Configuración");
                      prompt("Preferencias de demostración guardadas.");
                    }}
                  >
                    <label>
                      <input
                        type="checkbox"
                        checked={!events[0].featureOff}
                        onChange={(ev) =>
                          updateEvents((old) =>
                            old.map((x) => ({ ...x, featureOff: !ev.target.checked })),
                          )
                        }
                      />{" "}
                      Mostrar sección de destacados
                    </label>
                    <Field label="Nombre público">
                      <input
                        className={input}
                        required
                        value={settings.nombre || "acredit.ar"}
                        onChange={(ev) => config("nombre", ev.target.value)}
                      />
                    </Field>
                    <Field label="Moneda de referencia">
                      <select
                        className={input}
                        value={settings.moneda || "ARS"}
                        onChange={(ev) => config("moneda", ev.target.value)}
                      >
                        <option>ARS</option>
                        <option>USD</option>
                      </select>
                    </Field>
                    <button className={primary}>Guardar preferencias</button>
                  </form>
                ) : (
                  <Notice tone="red">Tu perfil no administra preferencias globales.</Notice>
                ))}
              {view === "acreditaciones" && (
                <section className={`${panel} grid gap-3`}>
                  {scopedScans.length ? (
                    scopedScans.map((s) => (
                      <p className="rounded-lg border border-line p-3 text-sm" key={s.code}>
                        {s.name} · {s.code} · {new Date(s.time).toLocaleString("es-AR")}
                      </p>
                    ))
                  ) : (
                    <Notice>No se registraron ingresos para esta selección.</Notice>
                  )}
                </section>
              )}
            </>
          )}
          {!admin && !organizer && !cash && !checkin && (
            <Notice tone="red">Perfil no disponible en la demostración.</Notice>
          )}
        </div>
        {confirm && (
          <Dialog title="Confirmar operación" close={() => setConfirm("")}>
            <div className="grid gap-4">
              <Notice tone="amber">
                {confirm === "publicar"
                  ? "El evento aparecerá en el catálogo público de esta sesión."
                  : "La cuenta quedará suspendida en esta sesión de demostración."}
              </Notice>
              <button
                className={primary}
                onClick={() => {
                  if (confirm === "publicar") persist("Publicado");
                  else {
                    setInactive((a) => [...a, userDetail[0]]);
                    audit("Suspendió una cuenta", userDetail[0]);
                    setUserDetail([]);
                  }
                  setConfirm("");
                }}
              >
                Confirmar
              </button>
            </div>
          </Dialog>
        )}
        {details && (
          <Dialog title={`Operación ${details.id}`} close={() => setDetails(null)}>
            <div className="grid gap-3">
              <Badge>{details.status}</Badge>
              <p className="font-bold">
                {details.event.name} · {money(details.amount, details.currency)}
              </p>
              <p className="text-sm text-muted">
                {details.method} · {new Date(details.date).toLocaleString("es-AR")}
              </p>
              {details.people.map((p, i) => (
                <p key={i} className="rounded-lg border border-line p-2 text-sm">
                  {p.first} {p.last} · {details.tiers[i]}
                </p>
              ))}
              {admin && (
                <button
                  className={secondary}
                  onClick={() => {
                    audit("Consultó conciliación", details.id);
                    setQueryError(true);
                  }}
                >
                  Consultar conciliación
                </button>
              )}
              {queryError && (
                <Notice>Consulta de prueba registrada. No hubo cambios en el pago.</Notice>
              )}
            </div>
          </Dialog>
        )}
        {userDetail.length > 0 && !confirm && (
          <Dialog title={userDetail[0]} close={() => setUserDetail([])}>
            <div className="grid gap-3">
              <Badge>{inactive.includes(userDetail[0]) ? "Cuenta suspendida" : "Activo"}</Badge>
              <p className="text-sm">
                {userDetail[1]} · {userDetail[2]}
              </p>
              {userDetail[1] !== "Organización" &&
                userDetail[1] !== "SUPER_ADMIN" &&
                !inactive.includes(userDetail[0]) && (
                  <button
                    className={`${btn} bg-rose-800 text-white`}
                    onClick={() => setConfirm("suspender")}
                  >
                    Suspender cuenta
                  </button>
                )}
            </div>
          </Dialog>
        )}
      </div>
    </>
  );
}
