import { useState } from "react";
import { Field, Photo, Notice, input, panel, primary, secondary, Badge, Dialog } from "./ui";
import { type EventItem, type Tier, capacityError, methods, team, tier, quote } from "./model";
import { Selector, EventPage } from "./Event";
const titles = [
  "Información general",
  "Personalización",
  "Entradas y cupos",
  "Etapas de venta",
  "Asistentes",
  "Métodos de pago",
  "Personal",
  "Comunicaciones",
  "Vista previa",
];
const fieldTypes = {
  text: "Texto corto",
  textarea: "Texto largo",
  number: "Número",
  date: "Fecha",
  select: "Selector",
  multiple: "Selección múltiple",
  checkbox: "Casilla",
  email: "Correo electrónico",
  tel: "Teléfono",
};
function move<T>(list: T[], i: number, d: number) {
  const next = list.slice();
  next.splice(i + d, 0, ...next.splice(i, 1));
  return next;
}
export function validation(e: EventItem) {
  const active = e.categories.filter((t) => t.active && t.visible);
  const stages = e.phases;
  return [
    !e.name.trim() ||
    !e.organizer.trim() ||
    (e.mode !== "Virtual" && (!e.city.trim() || !e.venue.trim()))
      ? "Completá nombre, organizador, ciudad y sede."
      : "",
    !e.date ||
    !e.hour ||
    !e.zone ||
    (e.endDate && e.endDate < e.date.slice(0, 10)) ||
    (e.finish && (!e.endDate || e.endDate === e.date.slice(0, 10)) && e.finish <= e.hour)
      ? "Revisá fecha, horario y zona horaria."
      : "",
    !active.length ||
    e.categories.some(
      (t) =>
        !t.name.trim() ||
        t.price < 0 ||
        t.min < 1 ||
        t.max < t.min ||
        t.quota < 0 ||
        (t.quota && (t.quota < t.used || t.quota > e.capacity)) ||
        (t.end && t.start && t.start > t.end),
    ) ||
    new Set(e.categories.map((t) => t.name.trim().toLowerCase())).size !== e.categories.length
      ? "Revisá nombres únicos, precios, fechas y cupos de categorías visibles."
      : "",
    capacityError(e, e.capacity) ||
      (!(e.limit >= 1 && e.limit <= 50 && e.minutes >= 1)
        ? "Revisá límite por operación y minutos de reserva."
        : ""),
    (e.start && e.end && e.start > e.end) ||
    stages.some(
      (p, i) =>
        !p.name ||
        p.price < 0 ||
        !p.start ||
        !p.end ||
        p.end < p.start ||
        p.limit < 0 ||
        (e.start && p.start < e.start) ||
        (e.end && p.end > e.end) ||
        (p.enabled &&
          stages.some(
            (s, j) =>
              i !== j && s.enabled && s.tier === p.tier && p.start <= s.end && p.end >= s.start,
          )),
    )
      ? "Hay etapas incompletas, superpuestas o fuera del período de venta."
      : "",
    (active.some((t) => t.price > 0) && !e.methods.length) ||
    (e.methods.includes(methods[2]) && !e.staff.includes(team[1]))
      ? "Elegí medios de pago y asigná representante si aceptás efectivo."
      : "",
    !e.contact?.includes("@") ? "Ingresá un correo de contacto." : "",
    e.fields.some(
      (f) => !f.label.trim() || (["select", "multiple"].includes(f.type) && !f.options.trim()),
    )
      ? "Completá los campos y sus opciones."
      : "",
  ];
}
function Control({
  label,
  value,
  update,
  type = "text",
  options,
}: {
  label: string;
  value?: string | number | boolean;
  update: (value: string) => void;
  type?: string;
  options?: string[];
}) {
  const props = { className: input, value: String(value ?? "") };
  return type === "checkbox" ? (
    <label className="flex min-h-11 items-center gap-2 text-sm font-semibold">
      <input
        type="checkbox"
        checked={!!value}
        onChange={(ev) => update(ev.target.checked ? "1" : "")}
      />
      {label}
    </label>
  ) : (
    <Field label={label}>
      {options ? (
        <select {...props} onChange={(ev) => update(ev.target.value)}>
          {options.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      ) : type === "textarea" ? (
        <textarea {...props} rows={4} onChange={(ev) => update(ev.target.value)} />
      ) : (
        <input {...props} type={type} onChange={(ev) => update(ev.target.value)} />
      )}
    </Field>
  );
}
function fieldsFor<T extends object>(item: T, update: (next: T) => void) {
  return (key: keyof T, label: string, type = "text", options?: string[]) => (
    <Control
      key={String(key)}
      label={label}
      type={type}
      options={options}
      value={item[key] as string}
      update={(v) =>
        update({ ...item, [key]: type === "number" ? Number(v) : type === "checkbox" ? !!v : v })
      }
    />
  );
}
function Categories({
  event: e,
  update,
}: {
  event: EventItem;
  update: (categories: Tier[]) => void;
}) {
  const [confirm, set] = useState<Tier>();
  const [expanded, expand] = useState("");
  const list = e.categories;
  const edit = (next: Tier) => update(list.map((t) => (t.id === next.id ? next : t)));
  return (
    <>
      {list.map((t, i) => {
        const field = fieldsFor(t, edit);
        return (
          <details
            key={t.id}
            open={expanded === t.id}
            onToggle={(ev) => {
              if (ev.currentTarget.open) expand(t.id);
            }}
            className="rounded-lg border border-line p-4"
          >
            <summary className="font-bold">
              {t.name || "Nueva categoría"} · {t.currency} {t.price} ·{" "}
              {t.active ? "Activa" : "Inactiva"}
            </summary>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {field("name", "Nombre")}
              {field("price", "Precio · 0 para gratuita", "number")}
              {field("currency", "Moneda", "text", ["ARS", "USD", "BRL"])}
              {field("quota", `Cupo (0 = compartido) · ${t.used} comprometidas`, "number")}
              {field("description", "Descripción")}
              {field("benefits", "Beneficios")}
              {field("requirements", "Requisitos")}
              {field("min", "Cantidad mínima", "number")}
              {field("max", "Cantidad máxima", "number")}
              {field("start", "Apertura", "date")}
              {field("end", "Cierre", "date")}
              {field("visible", "Visibilidad pública", "checkbox")}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button className={secondary} disabled={!i} onClick={() => update(move(list, i, -1))}>
                Subir
              </button>
              <button
                className={secondary}
                disabled={i === list.length - 1}
                onClick={() => update(move(list, i, 1))}
              >
                Bajar
              </button>
              <button
                className={secondary}
                onClick={() => (t.active && t.used ? set(t) : edit({ ...t, active: !t.active }))}
              >
                {t.active ? "Desactivar" : "Activar"}
              </button>
            </div>
          </details>
        );
      })}
      <button
        className={secondary}
        onClick={() => {
          const next = tier();
          expand(next.id);
          update([...list, next]);
        }}
      >
        + Agregar categoría
      </button>
      {confirm && (
        <Dialog title="Desactivar categoría" close={() => set(undefined)}>
          <Notice>
            Las entradas existentes y su historial no se eliminan. Se detendrán las nuevas ventas.
          </Notice>
          <button
            className={`${primary} mt-4`}
            onClick={() => {
              edit({ ...confirm, active: false });
              set(undefined);
            }}
          >
            Confirmar desactivación
          </button>
        </Dialog>
      )}
    </>
  );
}
export function Editor({
  event: e,
  update,
  stage,
  setStage,
  save,
  cancel,
  publish,
}: {
  event: EventItem;
  update: (e: EventItem) => void;
  stage: number;
  setStage: (n: number) => void;
  save: (status?: string) => void;
  cancel: () => void;
  publish: () => void;
}) {
  const [small, setSmall] = useState(false),
    [qty, setQty] = useState<Record<string, number>>({});
  const errors = validation(e);
  const field = fieldsFor(e, update);
  const preview = { ...e, status: "Publicado" };
  const options = e.categories.map((t) => (
    <option key={t.id} value={t.id}>
      {t.name}
    </option>
  ));
  const grid = "grid gap-4 sm:grid-cols-2";
  return (
    <div className="grid min-w-0 gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Badge>{e.status}</Badge>
          <h2 className="mt-2 text-xl font-bold">{e.name || "Nuevo evento"}</h2>
        </div>
        <button className={secondary} onClick={cancel}>
          Cancelar cambios
        </button>
      </div>
      <nav className="flex flex-wrap gap-1" aria-label="Editor de evento">
        {titles.map((t, i) => (
          <button key={t} className={stage === i ? primary : secondary} onClick={() => setStage(i)}>
            {t}
          </button>
        ))}
      </nav>
      <section className={`${panel} grid min-w-0 gap-4`}>
        {stage === 0 && (
          <div className={grid}>
            {field("name", "Nombre del evento")}
            {field("organizer", "Organizador")}
            {field("category", "Categoría")}
            {field("mode", "Modalidad", "text", ["Presencial", "Virtual", "Híbrido"])}
            {field("description", "Descripción", "textarea")}
            {field("slug", "URL personalizada · identificador")}
            <Control
              label="Fecha de inicio"
              type="date"
              value={e.date.slice(0, 10)}
              update={(v) => update({ ...e, date: v ? v + "T18:00:00Z" : "" })}
            />
            {field("endDate", "Fecha de finalización", "date")}
            {field("hour", "Inicio", "time")}
            {field("finish", "Fin", "time")}
            {field("zone", "Zona horaria")}
            {e.mode !== "Virtual" && (
              <>
                {field("country", "País")}
                {field("region", "Provincia o región")}
                {field("city", "Ciudad")}
                {field("venue", "Sede")}
                {field("address", "Dirección")}
              </>
            )}
          </div>
        )}
        {stage === 1 && (
          <>
            <Photo name={e.image} style="h-44 rounded-lg" />
            <div className={grid}>
              {(
                [
                  ["image", "Portada"],
                  ["logo", "Logo del organizador"],
                  ["portrait", "Foto de disertante"],
                  ["sponsorLogo", "Logo de patrocinador"],
                  ["promo", "Imagen destacada"],
                  ["pdf", "Programa PDF"],
                ] as const
              ).map(([k, label]) => (
                <Field key={k} label={label}>
                  <input
                    className={input}
                    type="file"
                    accept={k === "pdf" ? "application/pdf" : "image/*"}
                    onChange={(ev) => {
                      const file = ev.target.files?.[0];
                      if (file) update({ ...e, [k]: URL.createObjectURL(file) });
                    }}
                  />
                </Field>
              ))}
              {field("program", "Programa por jornada", "textarea")}
              {field(
                "speakers",
                "Disertantes · especialidad, organización y participación",
                "textarea",
              )}
              {field("sponsors", "Patrocinadores y niveles", "textarea")}
              {field("faq", "Preguntas y respuestas", "textarea")}
              {field("policy", "Condiciones y cancelación", "textarea")}
              {field("contact", "Correo del organizador", "email")}
              {field("phone", "WhatsApp del organizador")}
              {field("social", "Redes sociales")}
              {field("feature", "Orden en destacados · 0 para ocultar", "number")}
              {field("featureStart", "Destacar desde", "date")}
              {field("featureEnd", "Destacar hasta", "date")}
            </div>
          </>
        )}
        {stage === 2 && (
          <>
            <Notice>
              {e.capacity} lugares · {e.sold} vendidas · {e.reserved} reservadas ·{" "}
              {Math.max(0, e.capacity - e.sold - e.reserved)} disponibles
            </Notice>
            <div className={grid}>
              {field("capacity", "Capacidad total", "number")}
              {field("limit", "Máximo por operación", "number")}
              {field("minutes", "Minutos de reserva", "number")}
            </div>
            {errors[3] && <Notice tone="red">{errors[3]}</Notice>}
            <Categories event={e} update={(categories) => update({ ...e, categories })} />
          </>
        )}
        {stage === 3 && (
          <>
            <div className={grid}>
              {field("status", "Estado", "text", [
                ...new Set([
                  e.status,
                  "Borrador",
                  "Publicado",
                  "Próximamente a la venta",
                  "Preventa",
                  "Venta activa",
                  "Venta pausada",
                  "Entradas agotadas",
                  "Ventas finalizadas",
                  "Finalizado",
                  "Evento cancelado",
                ]),
              ])}
              {field("start", "Apertura de venta", "date")}
              {field("end", "Cierre de venta", "date")}
            </div>
            {e.phases.map((p, i) => {
              const change = (next: typeof p) =>
                update({ ...e, phases: e.phases.map((v, j) => (j === i ? next : v)) });
              const f = fieldsFor(p, change);
              return (
                <div key={i} className={`${grid} border-t border-line pt-4`}>
                  {f("name", "Nombre de la etapa")}
                  <Field label="Categoría">
                    <select
                      className={input}
                      value={p.tier}
                      onChange={(ev) => change({ ...p, tier: ev.target.value })}
                    >
                      {options}
                    </select>
                  </Field>
                  {f("start", "Desde", "date")}
                  {f("end", "Hasta", "date")}
                  {f("price", "Precio", "number")}
                  {f("limit", "Límite · 0 sin límite", "number")}
                  {f("enabled", "Activar por fecha", "checkbox")}
                  <button
                    className={secondary}
                    onClick={() => update({ ...e, phases: e.phases.filter((_, j) => i !== j) })}
                  >
                    Quitar etapa
                  </button>
                </div>
              );
            })}
            {errors[4] && <Notice tone="amber">{errors[4]}</Notice>}
            <button
              className={secondary}
              onClick={() =>
                update({
                  ...e,
                  phases: [
                    ...e.phases,
                    {
                      name: "Preventa",
                      tier: e.categories[0].id,
                      start: "",
                      end: "",
                      enabled: true,
                      price: 0,
                      used: 0,
                      limit: 0,
                    },
                  ],
                })
              }
            >
              + Agregar etapa
            </button>
          </>
        )}
        {stage === 4 && (
          <>
            {field("unique", "Impedir documentos duplicados", "checkbox")}
            {e.fields.map((v, i) => {
              const change = (next: typeof v) =>
                update({ ...e, fields: e.fields.map((x) => (x.id === next.id ? next : x)) });
              const f = fieldsFor(v, change);
              return (
                <div key={v.id} className={`${grid} border-t border-line pt-4`}>
                  {f("label", "Nombre del campo")}
                  {f("help", "Ayuda")}
                  <Field label="Tipo de respuesta">
                    <select
                      className={input}
                      value={v.type}
                      onChange={(ev) => change({ ...v, type: ev.target.value })}
                    >
                      {Object.entries(fieldTypes).map(([k, t]) => (
                        <option key={k} value={k}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Categoría aplicable">
                    <select
                      className={input}
                      value={v.tier}
                      onChange={(ev) => change({ ...v, tier: ev.target.value })}
                    >
                      <option value="">Todas</option>
                      {options}
                    </select>
                  </Field>
                  {["select", "multiple"].includes(v.type) &&
                    f("options", "Opciones separadas por coma")}
                  {f("required", "Obligatorio", "checkbox")}
                  <button
                    className={secondary}
                    disabled={!i}
                    onClick={() => update({ ...e, fields: move(e.fields, i, -1) })}
                  >
                    Subir
                  </button>
                  <button
                    className={secondary}
                    onClick={() => update({ ...e, fields: e.fields.filter((x) => x !== v) })}
                  >
                    Quitar campo
                  </button>
                </div>
              );
            })}
            <button
              className={secondary}
              onClick={() =>
                update({
                  ...e,
                  fields: [
                    ...e.fields,
                    {
                      id: crypto.randomUUID(),
                      label: "",
                      type: "text",
                      help: "",
                      tier: "",
                      options: "",
                      required: false,
                    },
                  ],
                })
              }
            >
              + Agregar campo
            </button>
          </>
        )}
        {(stage === 5 || stage === 6) &&
          (stage === 5 ? methods : team).map((name, i) => {
            const key = stage === 5 ? "methods" : "staff";
            return (
              <Control
                key={name}
                type="checkbox"
                label={
                  (stage === 6
                    ? ["Organizador · ", "Representante · ", "Acreditación · "][i]
                    : "") + name
                }
                value={e[key].includes(name)}
                update={(v) =>
                  update({ ...e, [key]: v ? [...e[key], name] : e[key].filter((t) => t !== name) })
                }
              />
            );
          })}
        {stage === 7 && (
          <>
            {field("contact", "Correo de contacto")}
            {field("message", "Mensaje de confirmación", "textarea")}
            <Notice>
              {e.message || "Tu entrada estará disponible cuando se confirme el pago."}
            </Notice>
          </>
        )}
        {stage === 8 && (
          <>
            <strong>Control previo a la publicación</strong>
            {[
              "Información general",
              "Fecha y horario",
              "Categorías",
              "Capacidad",
              "Etapas de venta",
              "Medios de pago",
              "Contactos",
              "Formulario",
            ].map((label, i) => (
              <div key={label} className="text-sm">
                <Badge>{errors[i] ? "Incompleto" : "Listo"}</Badge> {label} {errors[i]}
              </div>
            ))}
            <button className={secondary} onClick={() => setSmall(!small)}>
              Vista previa {small ? "desktop" : "móvil"}
            </button>
            {e.date && (
              <div className={`${small ? "max-w-sm" : ""} preview mx-auto w-full bg-surface`}>
                <EventPage event={preview}>
                  <Selector
                    event={preview}
                    q={quote(preview, qty)}
                    change={(id, n) => setQty({ ...qty, [id]: n })}
                  />
                </EventPage>
              </div>
            )}
          </>
        )}
        <div className="flex flex-wrap gap-2 border-t border-line pt-4">
          {stage > 0 && (
            <button className={secondary} onClick={() => setStage(stage - 1)}>
              Anterior
            </button>
          )}
          <button className={secondary} onClick={() => save()}>
            Guardar {e.status === "Borrador" ? "borrador" : "cambios"}
          </button>
          {stage < 8 ? (
            <button className={primary} onClick={() => setStage(stage + 1)}>
              Siguiente sección
            </button>
          ) : (
            <button className={primary} disabled={errors.some(Boolean)} onClick={publish}>
              Publicar evento
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
