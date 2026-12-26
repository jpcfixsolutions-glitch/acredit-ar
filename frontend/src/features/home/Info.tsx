import { Link, useParams } from 'react-router'
import { Heading, Message, Notice } from '@/components/ui'
const questions = [
  [
    '¿Necesito una cuenta para comprar?',
    'Podés explorar el catálogo sin iniciar sesión. Para continuar con tu selección necesitás una cuenta.',
  ],
  [
    '¿Puedo comprar entradas para otras personas?',
    'Sí. Completá los datos de cada asistente por separado. No hace falta que tengan cuenta.',
  ],
  [
    '¿Cómo recibo mis entradas?',
    'Cuando se habilite la compra, vas a poder consultarlas en Mis entradas. También están previstos el correo y WhatsApp.',
  ],
  [
    '¿Cómo coordino un pago en efectivo?',
    'Si el evento admite efectivo, elegí un representante autorizado en la sección de pago.',
  ],
]
export function Faq() {
  return (
    <div className="divide-y divide-line rounded-xl border border-line bg-white">
      {questions.map(([q, a]) => (
        <details key={q} className="group px-5">
          <summary className="between min-h-13 list-none py-3 text-sm font-semibold">
            {q}
            <span aria-hidden="true" className="text-muted group-open:rotate-180">
              ⌄
            </span>
          </summary>
          <p className="muted pb-4">{a}</p>
        </details>
      ))}
    </div>
  )
}
const pages: Record<string, [string, string]> = {
  acerca: [
    'Qué es acredit.ar',
    'Servicios de acreditaciones para eventos. Conectamos a organizadores y asistentes para facilitar la inscripción y el ingreso.',
  ],
  ayuda: ['Ayuda y contacto', 'Encontrá respuestas sobre entradas, compras y acreditaciones.'],
  terminos: [
    'Términos y condiciones',
    'La venta de entradas todavía no está habilitada. Las condiciones comerciales estarán disponibles antes de la apertura.',
  ],
  privacidad: [
    'Política de privacidad',
    'No ingreses datos personales reales. La política de tratamiento de datos estará disponible antes de habilitar las cuentas.',
  ],
}
const states: Record<string, [string, string, string]> = {
  'no-autorizado': [
    'Acceso no autorizado',
    'Tu cuenta no tiene permiso para esta acción.',
    '/auth/personal',
  ],
  'sesion-expirada': ['Sesión vencida', 'Ingresá nuevamente para continuar.', '/auth/login'],
  conexion: ['Sin conexión', 'Revisá tu conexión y volvé a intentarlo.', '/eventos'],
  mantenimiento: ['Volvemos pronto', 'Estamos realizando tareas de mantenimiento.', '/'],
  'enlace-vencido': [
    'El enlace venció',
    'Solicitá otro enlace para restablecer la contraseña.',
    '/auth/recuperar',
  ],
  'cambio-precio': ['El precio cambió', 'Revisá el importe antes de continuar.', '/eventos'],
  cupo: ['La disponibilidad cambió', 'Volvé a consultar las entradas disponibles.', '/eventos'],
  'sin-eventos': [
    'No hay eventos publicados',
    'Volvé a consultar la agenda más adelante.',
    '/eventos',
  ],
  cargando: ['Cargando información…', 'Esperá un momento.', '/'],
}
export default function Info() {
  const { page = '', state = '' } = useParams()
  if (Object.hasOwn(states, state)) {
    const [title, body, to] = states[state]
    return (
      <Message title={title} to={to} action="Continuar">
        {body}
      </Message>
    )
  }
  if (!Object.hasOwn(pages, page))
    return <Message title="404 · Página no encontrada">Revisá el enlace o volvé al inicio.</Message>
  const [title, description] = pages[page]
  return (
    <div className="wrap py-12">
      <Heading title={title} label="Información institucional">
        {description}
      </Heading>
      {page === 'ayuda' ? (
        <div className="stack">
          <Faq />
          <Notice>
            Para consultas sobre un evento, revisá el contacto del organizador en su ficha. La
            atención general todavía no está habilitada.
          </Notice>
        </div>
      ) : (
        <Link className="primary" to="/eventos">
          Explorar eventos
        </Link>
      )}
    </div>
  )
}
