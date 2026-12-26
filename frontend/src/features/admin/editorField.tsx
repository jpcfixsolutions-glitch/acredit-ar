import type { UseFormRegister } from 'react-hook-form'
import type { Draft } from './editorModel'
import { Input, Field } from '@/components/ui'
export function text(
  register: UseFormRegister<Draft>,
  key: { [K in keyof Draft]-?: Draft[K] extends string | number ? K : never }[keyof Draft],
  label: string,
  type = 'text',
) {
  if (type === 'textarea')
    return (
      <Field label={label}>
        <textarea className="control" {...register(key)} />
      </Field>
    )
  return (
    <Input label={label} type={type} {...register(key, { valueAsNumber: type === 'number' })} />
  )
}
