import { useEffect, useRef, useState } from 'react'
import { Capacity, SaleStages, ExtraFields } from './TicketSettings'
import { FormProvider, useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { text } from './editorField'
import { Badge, Field, Input, Notice } from '@/components/ui'
import { representatives, accreditors } from '@/development/catalog'
import { paymentOptions, type Listing } from '../events/model'
import { Cover, Information } from '../events/EventPage'
import Selection from '../checkout/Selection'
import type { Unit } from '../checkout/cart'
import { draft, validate, type Draft } from './editorModel'
const tabs = [
  'Información general',
  'Personalización',
  'Entradas y cupos',
  'Etapas de venta',
  'Asistentes',
  'Métodos de pago',
  'Personal',
  'Comunicaciones',
  'Vista previa',
]
function Preview({ event }: { event: Draft }) {
  const [small, toggle] = useState(false),
    [units, change] = useState<Unit[]>([])
  return (
    <>
      <button className="secondary" onClick={() => toggle(!small)}>
        Vista {small ? 'amplia' : 'móvil'}
      </button>
      <section
        aria-label="Vista previa del evento"
        className={'stack mx-auto w-full ' + (small ? 'max-w-[390px]' : '')}
      >
        <Cover event={event} preview compact={small} />
        <Selection event={{ ...event, status: 'Publicado' }} units={units} change={change} />
        <Information event={event} />
      </section>
    </>
  )
}
export default function Editor({ source, create }: { source: Listing; create: boolean }) {
  const [tab, select] = useState(0),
    [reviewed, review] = useState(false),
    [warning, warn] = useState('')
  const url = useRef<string>('')
  useEffect(
    () => () => {
      if (url.current) URL.revokeObjectURL(url.current)
    },
    [],
  )
  const form = useForm<Draft>({
    defaultValues: draft(source, create),
  })
  const { register, watch, setValue } = form
  const event = watch(),
    errors = validate(event)
  return (
    <div className="stack" onChange={() => review(false)}>
      <div className="between">
        <div>
          <Badge>{event.status}</Badge>
          <h2 className="mt-2">{event.name || 'Nuevo evento'}</h2>
        </div>
        <Link className="secondary" to="/ops/admin/eventos">
          Cancelar cambios
        </Link>
      </div>
      <nav className="row gap-1" aria-label="Editor de evento">
        {tabs.map((name, i) => (
          <button
            key={name}
            className={tab === i ? 'primary' : 'secondary'}
            aria-current={tab === i ? 'step' : undefined}
            onClick={() => {
              select(i)
              review(false)
            }}
          >
            {name}
          </button>
        ))}
      </nav>
      <FormProvider {...form}>
        <section className="panel stack">
          {tab === 0 && (
            <div className="fields">
              {text(register, 'name', 'Nombre del evento')}
              {text(register, 'organizer', 'Organizador')}
              {text(register, 'category', 'Categoría')}
              <Field label="Modalidad">
                <select className="control" {...register('mode')}>
                  <option>Presencial</option>
                  <option>Virtual</option>
                  <option>Híbrido</option>
                </select>
              </Field>
              {text(register, 'description', 'Descripción', 'textarea')}
              {text(register, 'slug', 'URL personalizada · identificador')}
              {text(register, 'date', 'Fecha de inicio', 'date')}
              {text(register, 'end', 'Fecha de finalización', 'date')}
              {text(register, 'hour', 'Inicio', 'time')}
              {text(register, 'finish', 'Fin', 'time')}
              {text(register, 'zone', 'Zona horaria')}
              {event.mode !== 'Virtual' && (
                <>
                  {text(register, 'country', 'País')}
                  {text(register, 'region', 'Provincia o región')}
                  {text(register, 'city', 'Ciudad')}
                  {text(register, 'venue', 'Sede')}
                  {text(register, 'address', 'Dirección')}
                </>
              )}
            </div>
          )}
          {tab === 1 && (
            <>
              {event.image ? (
                <img
                  src={event.image}
                  alt="Portada"
                  width={800}
                  height={176}
                  className="h-44 w-full rounded-lg object-cover"
                />
              ) : (
                <Notice>Seleccioná una portada para previsualizarla.</Notice>
              )}
              <div className="fields">
                {[
                  'Portada',
                  'Logo del organizador',
                  'Foto de disertante',
                  'Logo de patrocinador',
                  'Imagen destacada',
                  'Programa PDF',
                ].map((label, i) => (
                  <Input
                    key={label}
                    label={label}
                    type="file"
                    accept={i === 5 ? 'application/pdf' : 'image/png,image/webp,image/jpeg'}
                    onChange={(ev) => {
                      const file = ev.target.files?.[0]
                      if (!file) return
                      if (
                        file.size > 5 * 1024 * 1024 ||
                        !(i === 5
                          ? file.type === 'application/pdf'
                          : /^image\/(png|jpeg|webp)$/.test(file.type))
                      ) {
                        warn('Revisá el formato y el máximo de 5 MB.')
                        ev.target.value = ''
                        return
                      }
                      warn('Archivo local seleccionado. Solo se previsualiza la portada.')
                      if (i === 0) {
                        if (url.current) URL.revokeObjectURL(url.current)
                        url.current = URL.createObjectURL(file)
                        setValue('image', url.current)
                      }
                    }}
                  />
                ))}
                {text(register, 'program', 'Programa por jornada', 'textarea')}
                {text(register, 'speakers', 'Disertantes', 'textarea')}
                {text(register, 'sponsors', 'Patrocinadores', 'textarea')}
                {text(register, 'faq', 'Preguntas frecuentes', 'textarea')}
                {text(register, 'policy', 'Condiciones y cancelación', 'textarea')}
                {text(register, 'contact', 'Correo del organizador', 'email')}
                {text(register, 'phone', 'WhatsApp del organizador')}
                {text(register, 'social', 'Redes sociales')}
                <label className="option">
                  <input type="checkbox" {...register('featured')} />
                  Destacar evento
                </label>
                {text(register, 'featureStart', 'Destacar desde', 'date')}
                {text(register, 'featureEnd', 'Destacar hasta', 'date')}
              </div>
              {warning && <Notice>{warning}</Notice>}
            </>
          )}
          {tab === 2 && <Capacity />}
          {tab === 3 && <SaleStages status={source.status} />}
          {tab === 4 && <ExtraFields />}
          {tab === 6 && (
            <fieldset className="stack">
              <legend>Personal de acreditación</legend>
              {accreditors.map((name) => (
                <label key={name} className="option">
                  <input type="checkbox" value={name} {...register('accreditors')} />
                  {name}
                </label>
              ))}
            </fieldset>
          )}
          {tab === 6 && <h3>Representantes de efectivo</h3>}
          {(tab === 5 || tab === 6) &&
            (tab === 5 ? paymentOptions : representatives).map((value) => (
              <label key={value} className="option">
                <input
                  type="checkbox"
                  value={value}
                  {...register(tab === 5 ? 'methods' : 'representatives')}
                />
                {value}
              </label>
            ))}
          {tab === 7 && (
            <>
              <Notice>
                Confirmación, comprobante y entradas por correo y WhatsApp. Los envíos no están
                habilitados.
              </Notice>
              {text(register, 'message', 'Mensaje para el comprador', 'textarea')}
            </>
          )}
          {tab === 8 && !errors.length && <Preview event={event} />}
          {(reviewed || tab === 8 || tab === 2 || tab === 3) &&
            errors.map((error) => (
              <Notice error key={error}>
                {error}
              </Notice>
            ))}
          {reviewed && !errors.length && (
            <Notice>Datos completos. Vista local sin guardado ni publicación.</Notice>
          )}
          <div className="row">
            <button className="secondary" onClick={() => review(true)}>
              Revisar cambios
            </button>
            {tab < 8 ? (
              <button className="primary" onClick={() => select(tab + 1)}>
                Siguiente sección
              </button>
            ) : (
              <button className="primary" disabled>
                Publicar evento
              </button>
            )}
          </div>
        </section>
      </FormProvider>
    </div>
  )
}
