import { useState } from 'react'
import { Dialog, Heading, Notice, Input, Badge } from '@/components/ui'
export default function Design() {
  const [open, toggle] = useState(false)
  return (
    <div className="wrap py-12">
      <Heading label="Entorno de revisión" title="Sistema de diseño">
        Guía interna de estilos y componentes de acredit.ar
      </Heading>
      <section className="panel stack">
        <h2>Paleta</h2>
        <div className="row">
          {['bg-navy', 'bg-action', 'bg-ink', 'bg-muted', 'bg-line', 'bg-surface'].map((token) => (
            <div key={token} className="muted">
              <div className={'mb-1 h-16 w-24 rounded-lg ' + token} />
              {token.slice(3)}
            </div>
          ))}
        </div>
        <h2>Tipografía y escala</h2>
        <p className="headline">Manrope para títulos</p>
        <p>Inter para el contenido de lectura y los controles.</p>
        <h2>Controles</h2>
        <Input label="Nombre" placeholder="Ingresá tu nombre" />
        <div className="row">
          <button className="primary" onClick={() => toggle(true)}>
            Abrir diálogo
          </button>
          <button className="secondary" disabled>
            Deshabilitado
          </button>
        </div>
        <h2>Estados y reglas</h2>
        <div className="row">
          {['Entradas disponibles', 'Últimos lugares', 'Agotado', 'Pendiente'].map((t) => (
            <Badge key={t}>{t}</Badge>
          ))}
        </div>
        <Notice>Revisá los datos antes de continuar.</Notice>
        <Notice error>Revisá los campos obligatorios.</Notice>
        {open && (
          <Dialog title="Información" close={() => toggle(false)}>
            Usá Escape para volver al control anterior.
          </Dialog>
        )}
      </section>
    </div>
  )
}
