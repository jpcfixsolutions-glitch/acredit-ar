# Laboratorio descartable de la auditoría 2A

Solo en Windows x64 con Node y herramientas de prueba en un directorio temporal **nuevo**. No hay que abrir el archivo de entorno del proyecto, instalar un servicio, usar Docker ni suministrar credenciales. Los scripts no reciben cadenas de conexión. No ejecutar contra una base existente. Revisar el paquete nativo antes de autorizar su uso en otro equipo.

Desde la raíz del proyecto, en una consola PowerShell sin variables de conexión ni credenciales de registro, preparar dependencias aisladas y lanzar el ensayo. El directorio debe ser hijo directo de Temp. El script valida la ruta y el nombre.

```powershell
$lab = Join-Path ([IO.Path]::GetTempPath()) ('acreditar-audit-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $lab -ErrorAction Stop | Out-Null
Push-Location -LiteralPath $lab
try {
  New-Item -ItemType File -Path 'empty.npmrc','global.npmrc' | Out-Null
  npm install --registry=https://registry.npmjs.org --ignore-scripts --no-audit --no-fund --omit=optional --no-save --userconfig=empty.npmrc --globalconfig=global.npmrc --cache=./cache @embedded-postgres/windows-x64@17.12.0-beta.19 pg@8.23.1
  if ($LASTEXITCODE -ne 0) { throw 'Error de preparación' }
} finally {
  Pop-Location
}
node docs/testing/local-2a/run.mjs $lab
```

Cada corrida usa un clúster nuevo, usuario y secreto aleatorios, SCRAM, puerto dinámico en loopback y verificación de directorio, usuario, puerto, host y base antes de DDL. Instala btree_gist y la PK ficticia auth.users solo allí. Los identificadores simulados son aleatorios. El plazo de lock del ensayo es de cuatro segundos. Se detiene con pg_ctl al finalizar. Verificar stopped, ausencia de postmaster.pid y que la ruta siga siendo la carpeta recién creada sin enlaces antes de retirar exclusivamente ese directorio. Si se interrumpe el proceso, comprobar el estado antes de limpiar.

[Antes](before.json) y [después](after.json) registran resultados, versión y hash del borrador leído. El modo opcional prior lee únicamente una copia histórica disponible bajo prior/database/schema-proposal.sql dentro de ese directorio temporal y termina luego de las 18 sondas compartidas. No se distribuye una segunda propuesta activa. Si no se dispone de la copia con el hash inicial, solo puede repetirse la versión actual. El tiempo, los planes y el orden de los ganadores varían.

[run.mjs](run.mjs) crea y detiene el clúster. [checks.mjs](checks.mjs) usa transacciones, rechazos esperados, carreras y planes sin servicios externos. [reconciliation.sql](reconciliation.sql) contiene nueve lecturas ejecutadas bajo REPEATABLE READ READ ONLY. No incorporar estos scripts al arranque ni a las migraciones. El rol de laboratorio es privilegiado salvo en la sonda explícita de RLS. La ejecución no valida Auth, Drizzle ni el backend.
