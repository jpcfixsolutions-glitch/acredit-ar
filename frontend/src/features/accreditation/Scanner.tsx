import { useEffect, useState } from 'react'
import { ScanLine } from 'lucide-react'
import { Badge, Input, Notice } from '@/components/ui'
import { history, people } from '@/development/records'
import { EventPicker, History } from '../operations/EventPicker'
import type { Listing } from '../events/model'
const results: Record<string, string> = {
  VALIDA: 'Entrada válida',
  USADA: 'Entrada ya utilizada',
  OTRO: 'Evento incorrecto',
  ANULADA: 'Entrada anulada',
  INVALIDA: 'Entrada inválida',
}
export default function Scanner({ events, view }: { events: Listing[]; view: string }) {
  const [event, pick] = useState(events[0]),
    [manual, show] = useState(view === 'manual'),
    [result, setResult] = useState(view === 'duplicada' ? 'USADA' : ''),
    [online, connect] = useState(navigator.onLine)
  useEffect(() => {
    const sync = () => {
      connect(navigator.onLine)
      setResult('')
    }
    window.addEventListener('offline', sync)
    window.addEventListener('online', sync)
    return () => {
      window.removeEventListener('offline', sync)
      window.removeEventListener('online', sync)
    }
  }, [])
  const count = history.filter((h) => h.type === 'Ingreso' && h.event === event.slug).length
  return (
    <div className="grid items-start gap-5 xl:grid-cols-[1.35fr_1fr]">
      <section className="panel stack">
        <EventPicker
          events={events}
          value={event}
          onChange={(e) => {
            pick(e)
            setResult('')
          }}
        />
        <div className="between text-sm">
          <Badge>{online ? 'Conectividad de prueba' : 'Sin conexión'}</Badge>
          <strong>
            {count} {count === 1 ? 'acreditación' : 'acreditaciones'}
          </strong>
        </div>
        <strong className="text-sm">{event.accreditors[0]} · Acceso principal</strong>
        <p className="muted">
          Pendientes {Math.max(0, event.sold - count)} · Asistencia{' '}
          {event.sold ? Math.round((count * 100) / event.sold) : 0} %
        </p>
        {!online && (
          <Notice error>
            No se pueden verificar entradas sin conexión. No autorices el ingreso.
          </Notice>
        )}
        {view !== 'historial' && (
          <>
            <label className="row min-h-10 text-sm">
              <input type="checkbox" />
              Escaneo continuo
            </label>
            <div className="grid min-h-64 place-content-center justify-items-center gap-3 rounded-xl bg-navy px-4 text-center text-white">
              <ScanLine size={70} strokeWidth={1.4} />
              <strong>Escáner de entradas</strong>
              <p className="text-sm">Vista previa sin acceso a la cámara.</p>
            </div>
            <button className="primary" disabled>
              <ScanLine size={18} />
              Escanear QR
            </button>
            <div className="fields">
              <button className="secondary" aria-expanded={manual} onClick={() => show(!manual)}>
                Ingresar código manualmente
              </button>
              <button disabled className="secondary">
                Linterna
              </button>
            </div>
            {manual && (
              <form
                className="stack"
                onSubmit={(ev) => {
                  ev.preventDefault()
                  const key = String(new FormData(ev.currentTarget).get('code'))
                    .trim()
                    .toUpperCase()
                  setResult(Object.hasOwn(results, key) ? key : 'INVALIDA')
                }}
              >
                <Input
                  key={event.slug}
                  autoComplete="off"
                  name="code"
                  label="Código manual"
                  required
                  maxLength={32}
                />
                <button disabled={!online} className="secondary">
                  Consultar vista
                </button>
              </form>
            )}
            {result && online && (
              <div className="section stack" role="status">
                <h2 className={result === 'VALIDA' ? 'text-success' : 'text-danger'}>
                  {results[result]}
                </h2>
                {['VALIDA', 'USADA'].includes(result) && (
                  <p>{people[result === 'VALIDA' ? 0 : 1].first} · General</p>
                )}
                <Notice>Resultado ilustrativo. No autoriza el ingreso.</Notice>
                <button className="secondary" onClick={() => setResult('')}>
                  Cerrar resultado
                </button>
              </div>
            )}
          </>
        )}
      </section>
      <History event={event} />
    </div>
  )
}
