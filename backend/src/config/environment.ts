import { z } from 'zod'
const origin = z.string().refine((value) => {
  const url = URL.parse(value)
  return url !== null && ['http:', 'https:'].includes(url.protocol) && url.origin === value
})
const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  FRONTEND_URL: z
    .string()
    .transform((v) => v.split(',').map((item) => item.trim()))
    .pipe(z.array(origin)),
})
export function environment(source: NodeJS.ProcessEnv) {
  const result = schema.safeParse({
    NODE_ENV: source.NODE_ENV,
    PORT: source.PORT,
    FRONTEND_URL:
      source.FRONTEND_URL ??
      (source.NODE_ENV === 'production'
        ? undefined
        : 'http://127.0.0.1:5173,http://localhost:5173'),
  })
  if (!result.success)
    throw new Error('Configuración inválida. Revisá NODE_ENV, PORT y FRONTEND_URL.')
  return result.data
}
