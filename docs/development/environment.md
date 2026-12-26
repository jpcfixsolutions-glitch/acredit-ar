# Configuración de entorno

No se necesitan credenciales para las fases 0 y 1. El archivo privado de la raíz se conserva sin leerlo ni copiarlo. Vite valida VITE_API_URL en la configuración de frontend y desactiva la exposición automática mediante `envPrefix: []`. En esta etapa la URL no se inyecta en el navegador. Las integraciones futuras deberán declarar explícitamente cada valor público. El proceso de desarrollo del backend admite un archivo opcional `backend/.env`. El servidor compilado recibe variables del proceso. Las plantillas no contienen claves.

| Nombre                        | Finalidad                                                                                                       |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------- |
| NODE_ENV                      | Entorno del servidor                                                                                            |
| PORT                          | Puerto local validado                                                                                           |
| FRONTEND_URL                  | Lista de orígenes HTTP(S) exactos, separados por comas. Obligatoria para iniciar el servidor en modo producción |
| VITE_API_URL                  | Base pública de API validada, sin credenciales ni parámetros. No genera peticiones al iniciar                   |
| VITE_SUPABASE_URL             | URL pública futura de Supabase                                                                                  |
| VITE_SUPABASE_PUBLISHABLE_KEY | Clave publicable futura                                                                                         |
| SUPABASE_URL                  | URL de proyecto para integraciones del servidor                                                                 |
| SUPABASE_SECRET_KEY           | Clave privada futura, solo servidor                                                                             |
| DATABASE_URL                  | Conexión PostgreSQL de aplicación futura                                                                        |
| DIRECT_URL                    | Conexión administrativa directa futura para migraciones autorizadas                                             |

Si se migra una configuración anterior, NEXT_PUBLIC_SUPABASE_URL corresponde a VITE_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY a VITE_SUPABASE_PUBLISHABLE_KEY. Para NEXT_PUBLIC_SUPABASE_ANON_KEY revisá el tipo de clave y la transición a publicables antes de copiar nada. No renombres variables privadas de forma masiva. Todo lo que Vite exponga al cliente se considera público. Consultá la [guía de claves de Supabase](https://supabase.com/docs/guides/api/api-keys).

La constante LOCAL_REVIEW la define la configuración según el comando de Vite. No es una variable de usuario ni habilita perfiles en producción. Los patrones de Git ignoran `.env`, variantes locales y material de claves. Solo las plantillas se versionan.
