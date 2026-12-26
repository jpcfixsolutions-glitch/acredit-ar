import { useState, type FormEvent } from "react";
import { blankPerson, type Person, type EventItem, type Quote, examples } from "./model";
import { PersonFields, Field, input, primary, secondary, Notice } from "./ui";
export function Attendees({
  event,
  q,
  people,
  update,
  profile,
  submit,
  busy = false,
}: {
  event: EventItem;
  q: Quote;
  people: Person[];
  update: (p: Person[]) => void;
  profile?: Person;
  submit?: (ev: FormEvent) => void;
  busy?: boolean;
}) {
  const [opened, open] = useState(0);
  const change = (i: number, p: Person) => update(people.map((v, j) => (j === i ? p : v)));
  const fields = (i: number) => event.fields.filter((f) => !f.tier || f.tier === q.ids[i]);
  const key = (p: Person) => [p.country, p.docType, p.doc.trim().toUpperCase()].join(":");
  const duplicates = people.map(
    (p, i) => !!(event.unique && p.doc && people.some((v, j) => i !== j && key(v) === key(p))),
  );
  const done = people.map(
    (p, i) =>
      p.first.trim() &&
      p.last.trim() &&
      p.doc.trim() &&
      !duplicates[i] &&
      fields(i).every((f) => !f.required || p.extra?.[f.id]?.trim()),
  );
  const body = (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong>
          {done.filter(Boolean).length} de {q.count} asistentes completos
        </strong>
        {profile && (
          <button
            type="button"
            className={secondary}
            onClick={() =>
              update(
                people.map(
                  (p, i) =>
                    examples[i] || { ...p, first: "Alex", last: `Vega ${i}`, doc: `TEST-${i}` },
                ),
              )
            }
          >
            Completar con datos de prueba
          </button>
        )}
      </div>
      <progress
        aria-label="Asistentes completos"
        className="w-full accent-action"
        max={q.count || 1}
        value={done.filter(Boolean).length}
      />
      {people.map((p, i) => (
        <section key={i} className="rounded-lg border border-line">
          <button
            type="button"
            aria-expanded={opened === i}
            className="flex w-full flex-wrap items-center justify-between gap-2 p-4 text-left text-sm font-semibold"
            onClick={() => open(opened === i ? -1 : i)}
          >
            <span>
              {i + 1}. {p.first || "Asistente"} {p.last} · {q.tiers[i]}
            </span>
            <span
              className={
                duplicates[i] ? "text-rose-800" : done[i] ? "text-emerald-800" : "text-muted"
              }
            >
              {duplicates[i] ? "Documento duplicado" : done[i] ? "Completo" : "Incompleto"}{" "}
              {opened === i ? "−" : "+"}
            </span>
          </button>
          <div
            hidden={opened !== i}
            onInvalidCapture={() => open(i)}
            className="border-t border-line p-4"
          >
            <div className="grid gap-4">
              {profile && (
                <label className="flex min-h-11 items-center gap-2 text-sm font-semibold">
                  <input
                    type="checkbox"
                    checked={!!p.mine}
                    onChange={(ev) =>
                      change(i, ev.target.checked ? { ...profile, mine: true } : { ...blankPerson })
                    }
                  />
                  Esta entrada es para mí
                </label>
              )}
              <PersonFields value={p} onChange={(next) => change(i, next)} />
              {duplicates[i] && (
                <Notice tone="red">
                  Este documento ya figura en otra entrada. Ingresá un documento diferente.
                </Notice>
              )}
              {fields(i).map((f) => {
                const value = p.extra?.[f.id] || "";
                const set = (v: string) => change(i, { ...p, extra: { ...p.extra, [f.id]: v } });
                const props = { className: input, required: f.required };
                return (
                  <Field key={f.id} label={f.label + (f.required ? " *" : " (opcional)")}>
                    {f.type === "textarea" ? (
                      <textarea {...props} value={value} onChange={(ev) => set(ev.target.value)} />
                    ) : ["select", "multiple"].includes(f.type) ? (
                      <select
                        {...props}
                        multiple={f.type === "multiple"}
                        value={f.type === "multiple" ? value.split(",") : value}
                        onChange={(ev) =>
                          set([...ev.target.selectedOptions].map((o) => o.value).join(","))
                        }
                      >
                        {f.type === "select" && <option value="">Elegí una opción</option>}
                        {f.options.split(",").map((v) => (
                          <option key={v}>{v.trim()}</option>
                        ))}
                      </select>
                    ) : f.type === "checkbox" ? (
                      <input
                        type="checkbox"
                        required={f.required}
                        checked={!!value}
                        onChange={(ev) => set(ev.target.checked ? "Sí" : "")}
                      />
                    ) : (
                      <input
                        {...props}
                        type={f.type}
                        value={value}
                        onChange={(ev) => set(ev.target.value)}
                      />
                    )}
                    <small>{f.help}</small>
                  </Field>
                );
              })}
              {i < people.length - 1 && (
                <button type="button" className={secondary} onClick={() => open(i + 1)}>
                  Siguiente asistente
                </button>
              )}
            </div>
          </div>
        </section>
      ))}
      {duplicates.some(Boolean) && (
        <Notice tone="red">No se permiten documentos repetidos en este evento.</Notice>
      )}
    </>
  );
  return submit ? (
    <form
      className="grid gap-4"
      onSubmit={(ev) => {
        ev.preventDefault();
        if (done.every(Boolean)) submit(ev);
        else open(done.findIndex((v) => !v));
      }}
    >
      {body}
      <button className={primary} disabled={busy || duplicates.some(Boolean)}>
        {busy ? "Consultando disponibilidad…" : "Consultar cupo y continuar"}
      </button>
    </form>
  ) : (
    body
  );
}
