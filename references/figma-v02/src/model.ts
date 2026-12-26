export type Tier = {
  id: string;
  name: string;
  price: number;
  currency: string;
  description: string;
  benefits?: string;
  requirements?: string;
  min: number;
  max: number;
  quota: number;
  used: number;
  active: boolean;
  visible: boolean;
  start?: string;
  end?: string;
};
export type Phase = {
  name: string;
  tier: string;
  start: string;
  end: string;
  price: number;
  enabled: boolean;
  limit: number;
  used: number;
};
export type Extra = {
  id: string;
  label: string;
  help: string;
  type: string;
  required: boolean;
  options: string;
  tier: string;
};
export type Configuration = {
  categories: Tier[];
  methods: string[];
  staff: string[];
  fields: Extra[];
  phases: Phase[];
  limit: number;
  minutes: number;
  unique: boolean;
  start?: string;
  end?: string;
  mode?: string;
  hour?: string;
  finish?: string;
  endDate?: string;
  zone?: string;
  region?: string;
  country?: string;
  address?: string;
  slug?: string;
  contact?: string;
  phone?: string;
  program?: string;
  policy?: string;
  faq?: string;
  social?: string;
  logo?: string;
  pdf?: string;
  speakers?: string;
  sponsors?: string;
  message?: string;
  feature?: number;
  featureStart?: string;
  featureEnd?: string;
  promo?: string;
  portrait?: string;
  sponsorLogo?: string;
  featureOff?: boolean;
};
export const methods = ["Mercado Pago", "Pago internacional", "Efectivo con representante"];
export const team = ["Martín Álvarez", "Lucía Torres", "Sofía Benítez"];
export const tier = (name = "", price = 0, id = crypto.randomUUID() as string): Tier => ({
  id,
  name,
  price,
  currency: "ARS",
  min: 1,
  max: 6,
  description: "",
  quota: 0,
  used: 0,
  active: true,
  visible: true,
});
export function configuration(price: number, assigned = false): Configuration {
  return {
    categories: [
      {
        ...tier("General", price, "general"),
        description: "Acceso a todas las actividades del programa.",
      },
    ],
    methods: assigned ? methods : methods.slice(0, 2),
    staff: assigned ? team : [],
    fields: [],
    phases: [],
    limit: 6,
    minutes: 15,
    unique: true,
    mode: "Presencial",
    hour: "18:00",
    zone: "ART",
    country: "Argentina",
    contact: "equipo@example.com",
  };
}
export const money = (amount: number, currency = "ARS") =>
  `${currency} ${new Intl.NumberFormat("es-AR").format(amount)}`;
const eventDate = (months: number, day: number) => {
  const d = new Date();
  let y = Math.max(2027, d.getFullYear());
  if (new Date(y, months, day, 23) < d) y++;
  return new Date(y, months, day, 18).toISOString();
};
export const dateLabel = (date: string) =>
  new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long", year: "numeric" }).format(
    new Date(date),
  );
export type EventItem = Configuration & {
  id: string;
  name: string;
  category: string;
  date: string;
  city: string;
  venue: string;
  image: string;
  price: number;
  status: string;
  capacity: number;
  sold: number;
  reserved: number;
  organizer: string;
  description?: string;
};
const original = [
  {
    id: "tecnologia",
    name: "Congreso Internacional de Tecnología 2027",
    category: "Congreso",
    date: eventDate(4, 22),
    city: "Buenos Aires",
    venue: "Centro de Convenciones Buenos Aires",
    image: "tecnologia",
    price: 30000,
    status: "Entradas disponibles",
    capacity: 600,
    sold: 318,
    reserved: 12,
    organizer: "Red Federal de Tecnología",
  },
  {
    id: "convencion",
    name: "Convención Nacional de Profesionales",
    category: "Convención",
    date: eventDate(5, 12),
    city: "Rosario",
    venue: "Metropolitano Rosario",
    image: "convencion",
    price: 24500,
    status: "Últimos lugares",
    capacity: 260,
    sold: 242,
    reserved: 6,
    organizer: "Consejo de Profesionales",
  },
  {
    id: "expo",
    name: "Expo Innovación Córdoba",
    category: "Exposición",
    date: eventDate(6, 3),
    city: "Córdoba",
    venue: "Centro de Convenciones Córdoba",
    image: "expo",
    price: 18000,
    status: "Próximamente a la venta",
    capacity: 450,
    sold: 0,
    reserved: 0,
    organizer: "Red Federal de Tecnología",
  },
  {
    id: "jornada",
    name: "Jornada de Actualización Profesional",
    category: "Seminario",
    date: eventDate(6, 18),
    city: "Buenos Aires",
    venue: "Paseo La Plaza",
    image: "convencion",
    price: 17000,
    status: "Entradas agotadas",
    capacity: 120,
    sold: 120,
    reserved: 0,
    organizer: "Consejo de Profesionales",
  },
  {
    id: "encuentro",
    name: "Encuentro Latinoamericano de Desarrollo",
    category: "Conferencia",
    date: eventDate(7, 8),
    city: "Córdoba",
    venue: "Centro Cultural Córdoba",
    image: "expo",
    price: 21500,
    status: "Ventas finalizadas",
    capacity: 200,
    sold: 145,
    reserved: 0,
    organizer: "Red Federal de Tecnología",
  },
  {
    id: "foro",
    name: "Foro Argentino de Industrias Creativas",
    category: "Conferencia",
    date: eventDate(7, 24),
    city: "Rosario",
    venue: "Centro Cultural Fontanarrosa",
    image: "tecnologia",
    price: 19000,
    status: "Evento cancelado",
    capacity: 150,
    sold: 0,
    reserved: 0,
    organizer: "Foro Creativo",
  },
];
export const countOpen = (e: EventItem) => Math.max(0, e.capacity - e.sold - e.reserved);
export const onSale = (e: EventItem) =>
  [
    "Entradas disponibles",
    "Últimos lugares",
    "Venta activa",
    "Preventa",
    "Evento gratuito",
    "Publicado",
  ].includes(e.status) &&
  countOpen(e) > 0 &&
  within(e.start, e.end);
export type Person = {
  extra?: Record<string, string>;
  mine?: boolean;
  first: string;
  last: string;
  docType: string;
  doc: string;
  country: string;
  email: string;
  phone: string;
};
export const defaultProfile = {
  first: "Juan",
  last: "Pérez",
  docType: "DNI",
  doc: "DEMO184",
  country: "Argentina",
  email: "juan@example.com",
  phone: "+54 11 0000 0184",
};
export const blankPerson = {
  first: "",
  last: "",
  docType: "DNI",
  doc: "",
  country: "Argentina",
  email: "",
  phone: "",
};
export type Order = {
  buyer?: string;
  delivery?: string[];
  states?: string[];
  ids?: string[];
  id: string;
  event: EventItem;
  people: Person[];
  tiers: string[];
  amount: number;
  currency: string;
  method: string;
  status: string;
  date: string;
};
export const approved = "Pago aprobado";
export const paymentStates = [
  approved,
  "Procesando pago",
  "Pago pendiente",
  "Pago rechazado",
  "Pago cancelado",
  "Reserva vencida",
  "Pago pendiente de revisión",
  "Pago aprobado fuera de plazo · En revisión",
  "Reintegro en procesamiento",
  "Operación reembolsada",
];
export const orderDate = () => new Date().toISOString();
export const seedEvents: EventItem[] = original.map((x, i) => {
  const config = configuration(x.price, i < 2);
  config.categories[0].used = x.sold + x.reserved;
  config.categories.push({
    ...tier("Preferencial", [38000, 32000, 24000, 23000, 30000, 26000][i], "preferencial"),
    description: "Acceso general y ubicación en el sector preferencial.",
  });
  if (i === 2) config.staff = [team[0]];
  return {
    ...x,
    ...config,
    program:
      "17:30 · Acreditación e ingreso\n18:00 · Apertura y charla principal\n19:30 · Conversaciones y networking",
    address: ["Av. Figueroa Alcorta 2099", "Junín 501", "Av. Cárcano 400"][i],
    description:
      "Un encuentro para profesionales, organizaciones y equipos de toda la región. La agenda reúne charlas, mesas de conversación y espacios de intercambio.",
    policy:
      "La inscripción es nominal. Consultá las condiciones de cambios y cancelaciones con el organizador.",
    faq: "¿Qué necesito para ingresar? Presentá tu entrada digital y el documento de inscripción.",
  };
});
export function within(start?: string, end?: string) {
  const n = Date.now();
  return (
    (!start || Date.parse(start + "T00:00") <= n) && (!end || Date.parse(end + "T23:59:59") >= n)
  );
}
export function phase(e: EventItem, id: string) {
  return e.phases.find(
    (p) => p.enabled && p.tier === id && within(p.start, p.end) && (!p.limit || p.used < p.limit),
  );
}
export function available(e: EventItem, t: Tier) {
  const p = phase(e, t.id);
  return !onSale(e) || !t.active || !t.visible || !within(t.start, t.end)
    ? 0
    : Math.max(
        0,
        Math.min(
          countOpen(e),
          t.quota ? t.quota - t.used : Infinity,
          p?.limit ? p.limit - p.used : Infinity,
        ),
      );
}
export function quote(e: EventItem, qty: Record<string, number>) {
  const rows = e.categories.map((t) => ({
    ...t,
    price: phase(e, t.id)?.price ?? t.price,
    qty: qty[t.id] || 0,
    available: available(e, t),
  }));
  const selected = rows.filter((t) => t.qty);
  const ids = selected.flatMap((t) => Array<string>(t.qty).fill(t.id)),
    tiers = selected.flatMap((t) => Array<string>(t.qty).fill(t.name));
  const amount = selected.reduce((sum, t) => sum + t.price * t.qty, 0),
    currency = selected[0]?.currency || rows[0]?.currency || "ARS";
  const valid =
    ids.length > 0 &&
    ids.length <= Math.min(e.limit, countOpen(e)) &&
    selected.every(
      (t) => t.currency === currency && t.qty >= t.min && t.qty <= Math.min(t.max, t.available),
    );
  return { rows, ids, tiers, amount, currency, valid, count: ids.length };
}
export type Quote = ReturnType<typeof quote>;
export function capacityError(e: EventItem, n: number) {
  return n < e.sold + e.reserved || !Number.isInteger(n) || n < 1
    ? `No podés configurar ${n} lugares. Hay ${e.sold} entradas vendidas y ${e.reserved} reservas activas. Capacidad mínima: ${Math.max(1, e.sold + e.reserved)}.`
    : "";
}
export const locationOf = (e: EventItem) =>
  e.mode === "Virtual" ? "Virtual" : [e.venue, e.city, e.country].filter(Boolean).join(", ");
export const schedule = (e: EventItem) =>
  `${dateLabel(e.date)}${e.endDate && e.endDate !== e.date.slice(0, 10) ? " al " + dateLabel(e.endDate + "T12:00") : ""} · ${e.hour}${e.finish ? " – " + e.finish : ""} (${e.zone})`;
export const codeOf = (o: Order, i: number) => `${o.id}-${String(i + 1).padStart(2, "0")}`;
export const examples = [
  defaultProfile,
  { ...blankPerson, first: "Pedro", last: "Gómez", doc: "DEMO185" },
  { ...blankPerson, first: "María", last: "López", doc: "DEMO186" },
];
export function ticketStatus(o: Order, i: number, events: EventItem[], scans: { code: string }[]) {
  return events.find((e) => e.id === o.event.id)?.status === "Evento cancelado"
    ? "Evento cancelado"
    : o.states?.[i] ||
        (scans.some((s) => s.code === codeOf(o, i)) ? "Entrada utilizada" : "Entrada válida");
}
