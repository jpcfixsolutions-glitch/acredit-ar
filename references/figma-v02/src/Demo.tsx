import { primary, secondary, panel, Icon } from "./ui";
const groups = [
  [
    "Visitante",
    ["Inicio", "/"],
    ["Detalle de evento", "/evento/tecnologia"],
    ["Registro", "/auth/registro"],
    ["Iniciar sesión", "/auth/login"],
  ],
  [
    "Comprador",
    ["Ingresar como Juan Pérez", "usuario"],
    ["Asistentes", "asistentes"],
    ["Reserva activa", "pago"],
    ["Próxima a vencer", "corta"],
    ["Reserva vencida", "vencida"],
    ["Precio actualizado", "precio"],
    ["Cupo modificado", "cupo"],
    ["Pago nacional", "pago"],
    ["Pago internacional", "internacional"],
    ["Pago en efectivo", "efectivo"],
    ["Pago pendiente", "pendiente"],
    ["Pago rechazado", "rechazado"],
    ["Compra exitosa", "exitosa"],
    ["Error de WhatsApp", "error"],
    ["Entrada digital", "entrada"],
    ["Entradas bloqueadas y anuladas", "bloqueo"],
    ["Mis compras", "compras"],
  ],
  [
    "Administrador",
    ["Dashboard", "/ops/admin"],
    ["Editor de eventos", "/ops/admin/editor"],
    ["Inventario", "/ops/admin/inventario"],
    ["Reportes", "/ops/admin/reportes"],
  ],
  ["Organizador", ["Mis eventos", "/ops/organizador"]],
  ["Representante", ["Cobro presencial", "/ops/efectivo"]],
  [
    "Acreditador",
    ["Escáner", "/ops/acreditacion"],
    ["Entrada duplicada", "/ops/acreditacion/duplicada"],
    ["Código manual", "/ops/acreditacion/manual"],
  ],
] as [string, ...[string, string][]][];
export function Demo({ load }: { load: (key: string) => void }) {
  return (
    <>
      <div className="mb-6 flex flex-wrap gap-2">
        <button className={primary} onClick={() => location.reload()}>
          Reiniciar demostración
        </button>
        <a href="#/sistema" className={secondary}>
          Sistema de diseño
        </a>
      </div>
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {groups.map(([name, ...items]) => (
          <section key={name} className={panel}>
            <h2 className="mb-3 text-xl font-bold">{name}</h2>
            {items.map(([label, key]) => (
              <button
                className="flex min-h-11 w-full items-center justify-between gap-2 border-t border-line text-left text-sm font-semibold hover:text-action"
                key={label}
                onClick={() => load(key)}
              >
                {label}
                <Icon name="arrow" size={16} />
              </button>
            ))}
          </section>
        ))}
      </div>
      <h2 className="mb-4 text-xl font-bold">Recorridos completos A–I</h2>
    </>
  );
}
