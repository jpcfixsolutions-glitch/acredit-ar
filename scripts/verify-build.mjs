import { readdirSync, readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
let total = 0,
  gzip = 0
for (const name of readdirSync('frontend/dist', { recursive: true })) {
  if (name === 'assets') continue
  if (
    !/^(index\.html|marca\.svg|(?:inter|manrope)-LICENSE\.txt|assets[/\\][\w-]+\.(js|css|woff2))$/.test(
      name,
    )
  )
    throw Error('Archivo imprevisto en la compilación pública.')
  if (name.endsWith('.woff2')) continue
  const data = readFileSync('frontend/dist/' + name)
  if (
    /figma.make|references?[/\\]figma|DATABASE_URL|DIRECT_URL|SECRET_KEY|service_role|sb_secret_|postgres(ql)?:\/\/|Congreso Internacional de Tecnología|@example\.invalid|Entorno de revisión|\/ops\/admin|\/escenarios|escáner de demostración/i.test(
      data.toString(),
    ) ||
    /fixtures|prototype|\.map$|(?:Admin|Operations|Scanner|Editor|Cash|records|Design|Checkout|Account|Auth)-|(?:tecnologia|expo|auditorio|convencion)-[\w-]+\.webp$/.test(
      name,
    )
  )
    throw Error('Contenido no permitido en ' + name)
  if (/\.(js|css)$/.test(name)) {
    total += data.length
    gzip += gzipSync(data).length
  }
}
console.log('JS + CSS (bytes / gzip):', total, gzip)
