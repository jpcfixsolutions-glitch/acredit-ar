import { useEffect, useRef, useState, type ReactNode } from "react";
import { type Person } from "./model";
const glyphs: Record<string, string> = {
  cash: "M2 5h20v14H2zM15 12a3 3 0 1 0-6 0 3 3 0 0 0 6 0ZM5 12h.2M19 12h-.2",
  layers: "M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5",
  chart: "M4 3v17h17M9 16v-5m5 5V5m5 11V9",
  tune: "M3 6h6m4 0h8M3 18h12m4 0h2M3 12h2m4 0h12M9 4v4m6 8v4M5 10v4",
  ticket:
    "M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 1 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 1 0 0-4Z M15 6v2m0 3v2m0 3v2",
  arrow: "M4 12h15m-6-6 6 6-6 6",
  down: "m6 9 6 6 6-6",
  right: "m9 18 6-6-6-6",
  calendar: "M8 3v4m8-4v4M4 10h16M5 5h14a1 1 0 0 1 1 1v14H4V6a1 1 0 0 1 1-1Z",
  pin: "M20 10c0 5-8 10-8 10S4 15 4 10a8 8 0 0 1 16 0ZM12 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z",
  search: "M15.5 15.5 21 21M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z",
  grid: "M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h6v6h-6z",
  menu: "M4 6h16M4 12h16M4 18h16",
  shield: "M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Zm-4-10 3 3 5-6",
  mail: "M3 5h18v14H3Zm0 1 9 7 9-7",
  check: "m5 12 4 4L19 6",
  star: "m12 3 2.6 5.8 6.4.8-4.7 4.4 1.2 6.3-5.5-3.2-5.5 3.2 1.2-6.3L3 9.6l6.4-.8Z",
  clock: "M12 7v5l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  users:
    "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-4M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm3-4a4 4 0 0 1 0 8",
  eye: "M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6Zm13 0a3 3 0 1 0-6 0 3 3 0 0 0 6 0Z",
  scan: "M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5M5 12h14",
  x: "m5 5 14 14m0-14L5 19",
  plus: "M12 5v14M5 12h14",
  user: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m12-14a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
};
export function Icon({ name, size = 20 }: { name: string; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
    >
      <path d={glyphs[name] || glyphs.grid} />
    </svg>
  );
}
export const btn =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-55";
export const primary = `${btn} bg-action text-white hover:bg-blue-800`;
export const secondary = `${btn} border border-line bg-white text-ink hover:bg-blue-50`;
export const input =
  "min-h-11 w-full min-w-0 rounded-lg border border-line bg-white px-3 text-sm text-ink placeholder:text-muted";
export const panel = "rounded-xl border border-line bg-white p-5 sm:p-7";
export const wrap = "mx-auto w-full max-w-[1328px] px-5 sm:px-8 lg:px-12";
export function Badge({ children }: { children: ReactNode }) {
  const t = String(children);
  const color = /agotad|cancelad|rechazad|inválid|bloquead|anulad|denegad|vencid/i.test(t)
    ? "bg-rose-100 text-rose-800"
    : /disponibles|aprobado$|válida|publicado|activa|acreditad/i.test(t)
      ? "bg-emerald-100 text-emerald-900"
      : /últimos|pendiente|revisión|utilizada|pausada|borrador/i.test(t)
        ? "bg-amber-100 text-amber-900"
        : "bg-blue-100 text-blue-900";
  return (
    <span
      className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${color}`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}
export function Brand({ dark = false }: { dark?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${dark ? "text-white" : "text-navy"}`}>
      <span className="font-display text-3xl leading-none font-extrabold tracking-[-0.065em]">
        acredit<span className={dark ? "text-sky-300" : "text-action"}>.ar</span>
      </span>
    </span>
  );
}
export function Photo({ name, style = "" }: { name: string; style?: string }) {
  const [broken, setBroken] = useState(false);
  return (
    <div className={`relative overflow-hidden bg-[#102750] ${style}`}>
      {broken ? (
        <div className="absolute inset-0 grid place-items-center text-sky-200">
          <Icon name="ticket" size={42} />
        </div>
      ) : (
        <img
          src={name.startsWith("blob:") ? name : `/images/${name}.webp`}
          alt=""
          onError={() => setBroken(true)}
          className="h-full w-full object-cover"
        />
      )}
    </div>
  );
}
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid min-w-0 gap-1.5 text-sm font-semibold">
      {label}
      {children}
    </label>
  );
}
export function Notice({
  children,
  tone = "blue",
}: {
  children: ReactNode;
  tone?: "blue" | "red" | "amber";
}) {
  return (
    <div
      role="status"
      className={`rounded-lg border px-4 py-3 text-sm leading-relaxed ${tone === "red" ? "border-rose-200 bg-rose-50 text-rose-900" : tone === "amber" ? "border-amber-200 bg-amber-50 text-amber-950" : "border-blue-200 bg-blue-50 text-blue-950"}`}
    >
      {children}
    </div>
  );
}
export function Dialog({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      className="fixed inset-0 m-auto max-h-[88dvh] w-[min(92vw,560px)] rounded-2xl border border-line bg-white p-6 text-ink shadow-xl backdrop:bg-navy/65"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-display text-xl font-extrabold">{title}</h2>
        <button type="button" aria-label="Cerrar" className={secondary} onClick={close}>
          <Icon name="x" />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function saveText(name: string, text: string, type = "text/plain") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function goto(path: string) {
  const target = "#" + path;
  if (location.hash !== target) location.hash = target;
  else window.scrollTo(0, 0);
}
export function Title({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="mb-6">
      <p className="text-xs font-extrabold tracking-[.16em] text-action uppercase">{eyebrow}</p>
      <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
        {title}
      </h1>
      {description && (
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">{description}</p>
      )}
    </div>
  );
}
export function Qty({
  value,
  max,
  change,
  label,
}: {
  value: number;
  max: number;
  change: (v: number) => void;
  label: string;
}) {
  return (
    <div className="inline-flex items-center gap-2">
      <button
        type="button"
        className={secondary}
        aria-label={`Quitar ${label}`}
        disabled={!value}
        onClick={() => change(value - 1)}
      >
        −
      </button>
      <span aria-live="polite" className="min-w-5 text-center font-bold tabular-nums">
        {value}
      </span>
      <button
        type="button"
        className={secondary}
        aria-label={`Agregar ${label}`}
        disabled={value >= max}
        onClick={() => change(value + 1)}
      >
        +
      </button>
    </div>
  );
}
export function QR() {
  return (
    <svg
      role="img"
      aria-label="Código QR ilustrativo, no escaneable"
      className="mx-auto w-56 p-3 max-w-full bg-white"
      viewBox="-2 -2 31 31"
      shapeRendering="crispEdges"
    >
      <rect x="-2" y="-2" width="31" height="31" fill="white" />
      {[
        [0, 0],
        [20, 0],
        [0, 20],
      ].map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <rect x={x} y={y} width="7" height="7" fill="#101d35" />
          <rect x={x + 1} y={y + 1} width="5" height="5" fill="white" />
          <rect x={x + 2} y={y + 2} width="3" height="3" fill="#101d35" />
        </g>
      ))}
      {Array.from({ length: 729 }, (_, i) => {
        const x = i % 27,
          y = Math.floor(i / 27);
        return (x < 8 && y < 8) ||
          (x > 18 && y < 8) ||
          (x < 8 && y > 18) ||
          (x * x + 7 * y + x * y) % 11 > 4 ? null : (
          <rect key={i} x={x} y={y} width="1" height="1" fill="#101d35" />
        );
      })}
    </svg>
  );
}
export const countries = [
  "Argentina",
  "Bolivia",
  "Brasil",
  "Chile",
  "Colombia",
  "España",
  "Estados Unidos",
  "México",
  "Paraguay",
  "Perú",
  "Uruguay",
  "Otro",
];
export function PersonFields({
  value,
  onChange,
  profile = false,
  registration = false,
}: {
  value: Person;
  onChange: (p: Person) => void;
  profile?: boolean;
  registration?: boolean;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {(
        [
          ["first", "Nombre", "text", true],
          ["last", "Apellido", "text", true],
          ["docType", "Tipo de documento", "select", true],
          ["doc", "Número de documento", "text", !profile],
          ["country", "País", "select", true],
          ["email", "Correo electrónico", "email", profile],
          ["phone", "WhatsApp con código internacional", "tel", profile],
        ] as const
      )
        .filter(([k]) => !registration || !k.startsWith("doc"))
        .map(([k, t, type, required]) => (
          <Field key={k} label={t + (required ? "" : " (opcional)")}>
            {type === "select" ? (
              <select
                className={input}
                value={value[k]}
                onChange={(e) => onChange({ ...value, [k]: e.target.value })}
              >
                {(k === "country"
                  ? countries
                  : ["DNI", "Pasaporte", "Cédula de identidad", "Otro"]
                ).map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            ) : (
              <input
                className={input}
                required={required}
                type={type}
                value={value[k]}
                placeholder={k === "phone" ? "+54 11…" : undefined}
                pattern={k === "phone" ? "\\+[0-9\\s().\\-]{7,22}" : undefined}
                onChange={(e) => onChange({ ...value, [k]: e.target.value })}
              />
            )}
          </Field>
        ))}
    </div>
  );
}
