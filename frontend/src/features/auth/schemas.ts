import { z } from 'zod'
const name = z.string().trim().min(1, 'Completá este campo.').max(90, 'Usá hasta 90 caracteres.')
const email = z.email('Revisá el correo electrónico.')
const phone = z
  .string()
  .trim()
  .refine(
    (v) => /^\+[1-9][\d ()-]{6,23}$/.test(v) && /^\d{7,15}$/.test(v.replace(/\D/g, '')),
    'Incluí el código de país, por ejemplo +54.',
  )
export const attendee = z.object({
  first: name,
  last: name,
  documentType: name,
  documentNumber: z
    .string()
    .trim()
    .regex(/^(?=(?:[ .-]*[\p{L}\d]){3})[\p{L}\d .-]{3,30}$/u, 'Revisá el documento.'),
  country: name,
  email: email.or(z.literal('')),
  phone: phone.or(z.literal('')),
})
export const countries = [
  'Argentina',
  'Bolivia',
  'Brasil',
  'Chile',
  'Colombia',
  'Paraguay',
  'Perú',
  'Uruguay',
  'Otro',
]
export function authSchema(mode: string) {
  const register = mode === 'registro',
    reset = mode === 'nueva'
  const password = z.string().min(8, 'Usá al menos 8 caracteres.')
  return z
    .object({
      first: register ? name : name.optional(),
      last: register ? name : name.optional(),
      country: register ? name : name.optional(),
      phone: register ? phone : phone.optional(),
      email: reset ? email.optional() : email,
      password: mode === 'recuperar' ? password.optional() : password,
      repeat: register || reset ? password : password.optional(),
      terms: register
        ? z.boolean().refine(Boolean, 'Aceptá los términos para continuar.')
        : z.boolean().optional(),
    })
    .refine((v) => !(register || reset) || v.password === v.repeat, {
      path: ['repeat'],
      message: 'Las contraseñas no coinciden.',
    })
}
