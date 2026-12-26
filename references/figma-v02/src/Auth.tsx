import { useState, type FormEvent } from "react";
import { PersonFields, Notice, Field, Icon, input, primary, secondary, panel, Title } from "./ui";
import { type Person, defaultProfile } from "./model";
export function Auth({
  mode,
  pending,
  profile,
  complete,
  staff,
}: {
  mode: string;
  pending: string;
  profile: Person;
  complete: (p: Person) => void;
  staff: (p: string) => void;
}) {
  const [show, setShow] = useState(false),
    [err, setErr] = useState(""),
    [sent, setSent] = useState(false),
    [person, setPerson] = useState(profile),
    [stage, setStage] = useState(""),
    [role, setRole] = useState("admin");
  const titles: Record<string, string> = {
    login: "Iniciar sesión",
    registro: "Creá tu cuenta",
    recuperar: "Recuperá tu contraseña",
    nueva: "Elegí una nueva contraseña",
    personal: "Acceso del personal",
  };
  const otp = stage === "correo" || stage === "whatsapp" || stage === "2FA";
  if (stage === "verificado")
    return (
      <div className="mx-auto grid max-w-lg gap-4 p-8">
        <Notice>Correo y número de WhatsApp verificados en la demostración.</Notice>
        <button className={primary} onClick={() => complete(person)}>
          Continuar
        </button>
      </div>
    );
  const working =
    mode === "login" || mode === "registro" || mode === "personal" || mode === "nueva";
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr("");
    const data = new FormData(e.currentTarget);
    const pass = String(data.get("clave") || "");
    if (otp) {
      if (data.get("otp") !== "123456") {
        setErr(
          data.get("otp") === "000000"
            ? "El código venció. Solicitá uno nuevo."
            : "El código no coincide. Revisalo e intentá de nuevo.",
        );
        return;
      }
      if (stage === "correo") {
        setStage("whatsapp");
        return;
      }
      if (stage === "2FA") {
        staff(role);
        return;
      }
      setStage("verificado");
      return;
    }
    if (mode === "recuperar") {
      setSent(true);
      return;
    }
    if ((mode === "registro" || mode === "nueva") && pass !== data.get("repetir")) {
      setErr("Las contraseñas no coinciden.");
      return;
    }
    if (mode === "login" && pass.length < 8) {
      setErr(
        "El correo o la contraseña no coinciden. Para la demo usá una contraseña de al menos 8 caracteres.",
      );
      return;
    }
    if (mode === "nueva") {
      setSent(true);
      return;
    }
    if (mode === "registro") {
      setStage("correo");
      return;
    }
    if (mode === "personal") {
      setStage("2FA");
      return;
    }
    complete({ ...person, email: String(data.get("email") || person.email) });
  }
  return (
    <div className="mx-auto max-w-[620px] px-5 py-10 sm:py-14">
      <Title
        eyebrow="Mi cuenta"
        title={
          otp
            ? stage === "correo"
              ? "Verificá tu correo"
              : stage === "whatsapp"
                ? "Verificá tu WhatsApp"
                : "Verificación de dos pasos"
            : titles[mode] || titles.login
        }
        description={
          pending
            ? pending + " · Tu selección se conserva al ingresar."
            : "Demostración: usá únicamente datos ficticios."
        }
      />
      <form onSubmit={submit} className={`${panel} grid gap-4`}>
        {stage === "whatsapp" && (
          <Field label="Cambiar número de WhatsApp">
            <input
              className={input}
              required
              value={person.phone}
              type="tel"
              onChange={(ev) => setPerson({ ...person, phone: ev.target.value })}
            />
          </Field>
        )}
        {err && <Notice tone="red">{err}</Notice>}
        {otp ? (
          <>
            <Notice>
              {stage === "whatsapp" ? "Correo verificado. " : ""}No se envían mensajes reales. Usá
              123456; 000000 muestra el estado de código vencido.
            </Notice>
            <Field label="Código de seis dígitos">
              <input
                key={stage}
                name="otp"
                required
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                className={input}
              />
            </Field>
            <button
              type="button"
              className={secondary}
              onClick={() => setErr("Se generó un nuevo código de prueba: 123456.")}
            >
              Reenviar código
            </button>
          </>
        ) : sent ? (
          <>
            <Notice>
              {mode === "recuperar"
                ? "La solicitud simulada está lista. No se envió un correo real."
                : "La contraseña se actualizó en la demostración."}
            </Notice>
            <a className={primary} href={mode === "recuperar" ? "#/auth/nueva" : "#/auth/login"}>
              {mode === "recuperar" ? "Abrir enlace de prueba" : "Volver a iniciar sesión"}
            </a>
            {mode === "recuperar" && (
              <a href="#/estado/enlace-vencido" className={secondary}>
                Ver enlace vencido
              </a>
            )}
          </>
        ) : (
          <>
            {mode === "registro" ? (
              <PersonFields value={person} onChange={setPerson} registration profile />
            ) : (
              mode !== "nueva" && (
                <Field label="Correo electrónico">
                  <input
                    className={input}
                    type="email"
                    name="email"
                    defaultValue={mode === "login" ? "juan@example.com" : ""}
                    required
                  />
                </Field>
              )
            )}
            {mode === "personal" && (
              <Field label="Perfil de demostración">
                <select value={role} onChange={(e) => setRole(e.target.value)} className={input}>
                  <option value="admin">Administración</option>
                  <option value="organizador">Organizador</option>
                  <option value="efectivo">Representante</option>
                  <option value="acreditacion">Acreditación</option>
                </select>
              </Field>
            )}
            {working && (
              <Field label={mode === "nueva" ? "Nueva contraseña" : "Contraseña"}>
                <span className="flex gap-2">
                  <input
                    className={input}
                    name="clave"
                    type={show ? "text" : "password"}
                    minLength={mode === "login" ? undefined : 8}
                    required
                    autoComplete={
                      mode === "nueva" || mode === "registro" ? "new-password" : "current-password"
                    }
                  />
                  <button
                    type="button"
                    className={secondary}
                    aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"}
                    aria-pressed={show}
                    onClick={() => setShow(!show)}
                  >
                    <Icon name="eye" />
                  </button>
                </span>
              </Field>
            )}
            {(mode === "registro" || mode === "nueva") && (
              <Field label="Repetí la contraseña">
                <input
                  className={input}
                  name="repetir"
                  type={show ? "text" : "password"}
                  minLength={8}
                  required
                />
              </Field>
            )}
            {mode === "registro" && (
              <>
                <label className="flex min-h-11 items-center gap-2 text-sm">
                  <input type="checkbox" required /> Acepto los términos y condiciones.
                </label>
                <label className="flex min-h-11 items-center gap-2 text-sm">
                  <input type="checkbox" />
                  Quiero recibir promociones (opcional).
                </label>
                <p className="text-sm text-muted">
                  El correo y WhatsApp se utilizarían para comunicaciones de tu compra.
                </p>
              </>
            )}
          </>
        )}
        {!sent && (
          <button className={primary}>
            {otp
              ? "Verificar código"
              : mode === "recuperar"
                ? "Solicitar recuperación"
                : mode === "nueva"
                  ? "Guardar contraseña"
                  : mode === "registro"
                    ? "Crear cuenta"
                    : "Ingresar"}
          </button>
        )}
        {mode === "login" && (
          <>
            <button type="button" className={secondary} onClick={() => complete(defaultProfile)}>
              Continuar con Google · Simulación
            </button>
            <button type="button" className={secondary} onClick={() => complete(defaultProfile)}>
              Ingresar como Juan Pérez · Demo
            </button>
          </>
        )}
        {mode === "login" && (
          <div className="flex flex-wrap justify-between gap-2 text-sm font-semibold text-action">
            <a className="inline-flex min-h-11 items-center" href="#/auth/recuperar">
              Olvidé mi contraseña
            </a>
            <a className="inline-flex min-h-11 items-center" href="#/auth/registro">
              Crear cuenta
            </a>
          </div>
        )}
        {mode === "registro" && !otp && (
          <a className={secondary} href="#/auth/login">
            Ya tengo una cuenta
          </a>
        )}
      </form>
    </div>
  );
}
