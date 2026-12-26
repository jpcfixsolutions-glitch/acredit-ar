# Entorno y recorridos locales

En Windows PowerShell o una terminal Linux, usá Node.js 26 LTS y pnpm 12.23.0. Si falta pnpm, instalalo con `npm install --global pnpm@12.23.0`. Desde la raíz ejecutá `pnpm install --frozen-lockfile` y `pnpm dev`. Los dos procesos escuchan en la interfaz local. Para cerrarlos usá Ctrl+C. No hacen falta Docker, base de datos ni claves. Los comandos completos están en el [README](../../README.md).

## Revisión guiada

Todas las rutas de esta tabla se abren en [el servidor de desarrollo](http://127.0.0.1:5173). Usá datos ficticios, incluso para las contraseñas. Las rutas operativas no se enlazan desde la navegación comercial.

| Área               | Recorrido                                                                                                                                                                                                                                                                      |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Inicio             | Buscá «Internacional de tecnología», abrí el evento, agregá dos Generales y una Preferencial. Verificá ARS 98.000.                                                                                                                                                             |
| Acceso             | En `/auth/login` ingresá un correo ficticio bien formado y al menos ocho caracteres de prueba. La selección sigue en memoria. En `/auth/registro` usá un teléfono internacional y seis dígitos inventados en cada pantalla de verificación.                                    |
| Otras vistas       | `/auth/recuperar`, `/auth/nueva`, `/auth/verificar`, `/auth/telefono`, `/auth/personal`, `/auth/segundo`. No se comprueban credenciales.                                                                                                                                       |
| Compra             | Completá Juan, Pedro y María en ese orden. Eliminá a Juan con la papelera y confirmá. Quedan Pedro General y María Preferencial por ARS 68.000. Editá la selección y volvé.                                                                                                    |
| Vistas precargadas | `/compra/entradas?vista=activa`, `/compra/asistentes?vista=activa`, `/compra/pago?vista=corta` (10 segundos), `/compra/pago/internacional?vista=activa`, `/compra/pago/efectivo?vista=activa`. Al abrir estos enlaces en una pestaña nueva se usa una orden ficticia separada. |
| Resultados         | `/compra/confirmacion/aprobado?vista=activa`. Reemplazá aprobado por procesando, pendiente, cancelado, rechazado, revision, tardio, reintegro, reembolsado, vencida, efectivo, cupo o precio.                                                                                  |
| Cuenta             | `/cuenta`, `/cuenta/entradas`, `/cuenta/entrada/muestra-0`, `/cuenta/compras`, `/cuenta/orden/REF-A`, `/cuenta/reservas`, `/cuenta/perfil`, `/cuenta/seguridad` y `/cuenta/ayuda`.                                                                                             |
| Operación          | `/ops/admin`, `/ops/admin/eventos`, `/ops/admin/editor`, `/ops/admin/editor/nuevo` y `/ops/organizador`. Probá las secciones desde el menú lateral y el menú móvil. Revisar cambios valida la vista. Salir la descarta.                                                        |
| Efectivo           | `/ops/efectivo`. Buscá Pedro, sumá entradas, completá asistentes, ingresá el importe exacto y revisá el resumen. Historial en `/ops/efectivo/historial`.                                                                                                                       |
| Control            | `/ops/acreditacion`, `/ops/acreditacion/manual`, `/ops/acreditacion/duplicada` e historial. Usá VALIDA, USADA, OTRO, ANULADA o cualquier otro texto para ver los resultados. Son etiquetas de pruebas sin validez.                                                             |
| Sistema            | `/sistema` reúne tokens y controles. Para estados usá `/estado/` seguido de no-autorizado, sesion-expirada, conexion, mantenimiento, enlace-vencido, cambio-precio, cupo, sin-eventos o cargando. Una ruta desconocida muestra 404.                                            |

## Paquete sin integraciones

Ejecutá `pnpm build` y `pnpm --filter frontend preview --host 127.0.0.1`. El catálogo queda vacío, la cuenta, el checkout y el acceso muestran indisponibilidad y las rutas operativas devuelven la vista 404. Usá `pnpm --filter backend start` para el servidor compilado, con el puerto 3000 libre. El alojamiento futuro de la SPA necesitará una reescritura de rutas del cliente al HTML y una excepción para la API.
