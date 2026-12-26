import { text } from './editorField'
import { useFieldArray, useFormContext } from 'react-hook-form'
import { Input, Field, Notice } from '@/components/ui'
import { available, parseCents } from '../events/model'
import type { Draft } from './editorModel'

export function Capacity() {
  const { control, register, watch, setValue } = useFormContext<Draft>()
  const event = watch()
  const tiers = useFieldArray({ control, name: 'tiers', keyName: 'key' })

  return (
    <>
      <Notice>
        {event.sold} vendidas · {event.reserved} reservadas · {available(event) || 0} disponibles
      </Notice>
      <div className="fields">
        {text(register, 'capacity', 'Capacidad total', 'number')}
        {text(register, 'limit', 'Máximo por operación', 'number')}
        {text(register, 'minutes', 'Minutos de reserva', 'number')}
      </div>
      {tiers.fields.map((t, i) => (
        <div key={t.key} className="section fields">
          <Input label="Nombre de categoría" {...register(`tiers.${i}.name`)} />
          <Input label="Descripción" {...register(`tiers.${i}.description`)} />
          <Input
            label="Precio ARS"
            type="number"
            step=".01"
            defaultValue={
              Number.isSafeInteger(event.tiers[i].cents) ? event.tiers[i].cents / 100 : ''
            }
            min={0}
            onChange={(ev) =>
              setValue(`tiers.${i}.cents`, parseCents(ev.target.value) ?? Number.NaN)
            }
          />
          <Input
            label="Cupo"
            min={Math.max(1, t.committed)}
            type="number"
            {...register(`tiers.${i}.quota`, { valueAsNumber: true })}
          />
          <Input
            label="Máximo por compra"
            type="number"
            {...register(`tiers.${i}.max`, { valueAsNumber: true })}
          />
          <button
            className="secondary self-end"
            disabled={tiers.fields.length === 1 || t.committed > 0}
            title={t.committed > 0 ? 'Hay entradas vendidas o reservadas' : undefined}
            onClick={() => tiers.remove(i)}
          >
            Quitar categoría
          </button>
        </div>
      ))}
      <button
        className="secondary"
        onClick={() =>
          tiers.append({
            id: crypto.randomUUID(),
            name: '',
            description: '',
            max: 1,
            committed: 0,
            quota: 1,
            cents: 0,
          })
        }
      >
        + Agregar categoría
      </button>
    </>
  )
}
export function SaleStages({ status }: { status: string }) {
  const { control, register, watch, setValue } = useFormContext<Draft>()
  const event = watch()
  const stages = useFieldArray({ control, name: 'stages' })
  const categories = event.tiers.map((t) => (
    <option key={t.id} value={t.id}>
      {t.name}
    </option>
  ))

  return (
    <>
      <div className="fields">
        <Field label="Estado">
          <select className="control" {...register('status')}>
            {[
              ...new Set([
                status,
                'Borrador',
                'Publicado',
                'Preventa',
                'Venta pausada',
                'Ventas finalizadas',
                'Evento cancelado',
              ]),
            ].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </Field>
        {text(register, 'startSale', 'Apertura de venta', 'date')}
        {text(register, 'endSale', 'Cierre de venta', 'date')}
      </div>
      {stages.fields.map((s, i) => (
        <div className="section fields" key={s.id}>
          <Input label="Nombre de la etapa" {...register(`stages.${i}.name`)} />
          <Field label="Categoría">
            <select className="control" {...register(`stages.${i}.tier`)}>
              {categories}
            </select>
          </Field>
          <Input label="Desde" type="date" {...register(`stages.${i}.start`)} />
          <Input label="Hasta" type="date" {...register(`stages.${i}.end`)} />
          <Input
            label="Precio ARS"
            type="number"
            step=".01"
            defaultValue={
              Number.isSafeInteger(event.stages[i].cents) ? event.stages[i].cents / 100 : ''
            }
            min={0}
            onChange={(ev) =>
              setValue(`stages.${i}.cents`, parseCents(ev.target.value) ?? Number.NaN)
            }
          />
          <Input
            label="Límite · 0 sin límite"
            type="number"
            {...register(`stages.${i}.limit`, { valueAsNumber: true })}
          />
          <label className="option">
            <input type="checkbox" {...register(`stages.${i}.enabled`)} />
            Activar por fecha
          </label>
          <button className="secondary" onClick={() => stages.remove(i)}>
            Quitar etapa
          </button>
        </div>
      ))}
      <button
        className="secondary"
        onClick={() =>
          stages.append({
            name: 'Preventa',
            tier: event.tiers[0].id,
            start: '',
            end: '',
            limit: 0,
            enabled: true,
            cents: 0,
          })
        }
      >
        + Agregar etapa
      </button>
    </>
  )
}
export function ExtraFields() {
  const { control, register, watch } = useFormContext<Draft>()
  const event = watch()
  const fields = useFieldArray({ control, name: 'fields' })
  const categories = event.tiers.map((t) => (
    <option key={t.id} value={t.id}>
      {t.name}
    </option>
  ))

  return (
    <>
      <label className="option">
        <input type="checkbox" {...register('unique')} />
        Impedir documentos duplicados
      </label>
      {fields.fields.map((f, i) => (
        <div className="section fields" key={f.id}>
          <Input label="Nombre del campo" {...register(`fields.${i}.label`)} />
          <Input label="Ayuda" {...register(`fields.${i}.help`)} />
          <Field label="Tipo de respuesta">
            <select className="control" {...register(`fields.${i}.type`)}>
              {[
                'Texto corto',
                'Texto largo',
                'Número',
                'Fecha',
                'Selector',
                'Selección múltiple',
                'Casilla',
                'Correo electrónico',
                'Teléfono',
              ].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </Field>
          <Field label="Categoría aplicable">
            <select className="control" {...register(`fields.${i}.tier`)}>
              <option value="">Todas</option>
              {categories}
            </select>
          </Field>
          {event.fields[i].type.startsWith('Selec') && (
            <Input label="Opciones separadas por coma" {...register(`fields.${i}.options`)} />
          )}
          <label className="option">
            <input type="checkbox" {...register(`fields.${i}.required`)} />
            Obligatorio
          </label>
          <button className="secondary" disabled={!i} onClick={() => fields.move(i, i - 1)}>
            Subir
          </button>
          <button className="secondary" onClick={() => fields.remove(i)}>
            Quitar campo
          </button>
        </div>
      ))}
      <button
        className="secondary"
        onClick={() =>
          fields.append({
            label: '',
            help: '',
            type: 'Texto corto',
            tier: '',
            required: false,
            options: '',
          })
        }
      >
        + Agregar campo
      </button>
    </>
  )
}
