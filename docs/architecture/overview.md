# Arquitectura y límites

El sistema se organiza como un monorepo con dos ejecutables independientes y contratos compartidos. Solo el proceso HTTP y la interfaz son ejecutables. No hay conexiones a PostgreSQL, usuarios, secretos de despliegue, procesos de segundo plano ni proveedores activos.

## Mapa de implementación

| Ruta                                      | Responsabilidad                                                                                                                                                                |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| frontend/src/app y layouts                | Composición de React Router, límites de error, navegación, estado visual local y sesión de revisión                                                                            |
| frontend/src/components y styles          | Controles y tema de Tailwind. Las variables de color, familias, sombras, contenedor y tipografía se complementan con la escala de espaciado, radios y transiciones de Tailwind |
| frontend/src/features                     | home, events, auth, checkout, account, operations, admin, representatives y accreditation                                                                                      |
| frontend/src/services                     | Frontera de consulta del catálogo. TanStack Query conserva en memoria el catálogo inmutable de esta etapa                                                                      |
| frontend/src/development                  | Datos tipados, fotos locales y guía de estilos. Exclusión al compilar                                                                                                          |
| backend/src/config y middlewares          | Validación de entorno, metadatos seguros de solicitudes y respuestas de error                                                                                                  |
| backend/src/app.ts y server.ts            | Aplicación comprobable sin puerto fijo y proceso HTTP con cierre por señales                                                                                                   |
| shared/src/contracts                      | Tipos de respuesta que no arrastran código de servidor                                                                                                                         |
| frontend/tests, backend/tests y tests/e2e | Componentes y dominio visual, HTTP y navegador                                                                                                                                 |
| scripts y .github/workflows               | Inspección de la salida y verificación continua sin despliegue                                                                                                                 |

## Recorrido de una selección

1. El catálogo se obtiene de un adaptador local en desarrollo. En producción el adaptador entrega una lista vacía. Los filtros públicos se aplican al enviar el formulario y quedan en la URL.
2. Cada unidad tiene UUID, copia de la categoría con precio en centavos y datos de una persona. Solo el orden de presentación depende de la posición. La cantidad y los subtotales se derivan de las unidades. El carrito está en el layout, por encima de la navegación entre evento, acceso y asistentes.
3. Los datos permanecen en memoria. Recargar el navegador descarta lo ingresado. Los enlaces de revisión precargados son independientes de la selección normal. No se persisten contraseñas, documentos ni datos de pago.
4. El contador es local y usa una fecha de expiración absoluta. La vista previa no reserva cupos. El backend futuro deberá devolver su propia cotización inmutable, vencimiento y estado.
5. Las vistas de pago, emisión, notificaciones y control muestran estados ilustrativos y no escriben datos. Los anuncios de disponibilidad de esta fase no son garantías comerciales.

## API implementada

`GET /api/v1/health` responde 200 con `{"status":"ok"}`. Es una prueba de proceso, sin consulta de base de datos. No indica la disponibilidad de proveedores. Cada respuesta lleva identificador de solicitud y no admite caché. Las rutas inexistentes responden 404. JSON inválido recibe 400, cuerpo excedido 413, codificación no admitida 415, límite alcanzado 429 y fallo interno 500. Los errores tienen un código en `error`.

## Extensión posterior, pendiente de autorización

- Backend por dominios en `modules`. Auth y usuarios gestionarán identidad y permisos. Eventos, asistentes, reservas, órdenes, pagos, entradas, representantes y acreditación tendrán servicios con reglas propias. Notificaciones, informes y auditoría consumirán datos específicos y paginados. Separar rutas y controladores HTTP, validaciones Zod, servicios transaccionales y repositorios Drizzle que acepten una transacción. Evitar capas de simple reenvío.
- `database/schema`, `migrations` y `seeds` albergarán PostgreSQL y Drizzle. Inferir los modelos desde el esquema. `integrations` alojará adaptadores de Supabase y proveedores. `jobs` solo cuando haya trabajo diferido real.
- Frontend podrá separar reservations, payments y tickets al contar con servicios independientes. Validar contratos compartidos en ambos extremos, mantener cada formulario y lógica de pantalla en su funcionalidad. No se crearon directorios vacíos para estas previsiones.
