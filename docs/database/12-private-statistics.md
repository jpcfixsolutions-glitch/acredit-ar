# Medidas y consultas privadas

Una petición corresponde a un evento y una fecha de corte T. Elegir una sola foto de lectura mediante una sentencia o una transacción breve REPEATABLE READ de solo lectura. El informe operativo representa el estado actual. Las series históricas se basan en instantes de hechos, sin reconstruir disponibilidad histórica a partir de los contadores presentes. Para reconstrucción puntual futura, conservar los deltas de auditoría y validar cobertura.

| Indicador                                   | Definición y fuente                                                                                                                                                                                                                      |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Capacidad, reserva activa, bloqueos y saldo | C de events. H unidades HELD de órdenes ACTIVE con expires_at mayor que T. Contar también órdenes distintas para reservas. B bloqueos vigentes. Saldo C − H − B − A con A unidades ALLOCATED                                             |
| Vendidas                                    | Unidades de órdenes convertidas con cobro aplicado y total de unidad positivo, por reservation_closed_at. Mostrar aparte vigentes ALLOCATED y canceladas RELEASED. La serie bruta histórica incluye las luego anuladas                   |
| Emitidas y vigentes                         | Conteo de tickets por created_at, incluidas gratuitas y cortesías. Vigentes excluyen CANCELLED. Mostrar BLOCKED aparte y no contar rotaciones                                                                                            |
| Cortesías y gratuitas                       | Unidades convertidas de origin COURTESY. Gratuitas ordinarias son unidades con total cero de otro origen. No agregar ambas a ventas pagas                                                                                                |
| Bruta, cobro sin aplicar                    | Sumar una vez amount_minor de payments con applied_at presente y effective_at en intervalo. Los otros cobros reales quedan separados en conciliación interna, incluso devueltos                                                          |
| Devoluciones y disputas                     | Ajustes POSTED por effective_at separados por kind. Contracargo neto = CHARGEBACK − REVERSAL. Atribuir la moneda del cobro. Distinguir devoluciones de cobros no imputados                                                               |
| Neto autorizado                             | Bruta menos reembolsos y contracargos netos de pagos aplicados, menos cargos externos autorizados de esos cobros. Si falta un coste necesario informar pendiente, nunca cero. Definición comercial a aprobar. No revelar costes internos |
| Pagos pendientes                            | Órdenes abiertas y no vencidas con al menos un intento CREATED, PENDING o UNKNOWN y sin aplicación. Usar EXISTS. Las pendientes de conciliación de órdenes cerradas van aparte                                                           |
| Ventas por período, tipo o etapa            | Agrupar unidades vendidas por fecha local de conversión y por clave y etiqueta congeladas. Etapa nula = base. Para montos sumar total_minor de unidad, no el total de cabecera                                                           |
| Medio y representante                       | Agrupar el pago aplicado por rail, proveedor y representative_id del intento. Cantidades desde unidades previamente agrupadas por orden. Separar personal no aplicable. No inferir tipo de tarjeta si el proveedor no lo da              |
| Procedencia y demografía                    | Una unidad asignada por origen declarado, con desconocido separado. Nunca inferir residencia del emisor. Demografía solo si hay dimensión autorizada de formulario, con proyección acotada por revisión                                  |
| Acreditación por hora                       | Contar ADMITTED sin reversión por hora de created_at en zona del evento, conservando offset ante horas repetidas. Mostrar reversiones aparte. Para corte anterior considerar solo reversiones hasta T                                    |
| Ocupación y asistencia                      | Ocupación de aforo = 100 × A / C. Compromiso = 100 × (A + B + H) / C. Asistencia = 100 × ingresos efectivos / derechos vigentes. Para cero denominador devolver sin dato                                                                 |

Todas las series monetarias se agrupan por moneda de cobro, sin conversión. Usar [desde, hasta) en UTC a partir de límites civiles en zona del evento. Una modificación de zona no reescribe instantes. Versionar zona en caché y exportación. Los eventos cancelados se etiquetan y excluyen de oferta, no se eliminan de la historia. Mostrar ventas originales, derechos anulados y devoluciones con sus propias fechas. Las cifras no son liquidaciones contables.

## Evitar multiplicar importes

Ejemplo de grano para una cohorte de órdenes de un evento ya autorizado. Solo construir las columnas solicitadas y permitidas. Para series de caja aplicar filtros temporales en la fuente de cada movimiento antes de agrupar.

```sql
WITH eligible AS (
  SELECT id FROM acredit.orders WHERE event_id = $1
), units AS (
  SELECT u.order_id, count(*) AS qty
  FROM acredit.order_units u JOIN eligible e ON e.id=u.order_id
  WHERE u.state='ALLOCATED' GROUP BY u.order_id
), charges AS (
  SELECT p.order_id,p.currency,p.amount_minor
  FROM acredit.payments p JOIN eligible e ON e.id=p.order_id
  WHERE p.applied_at IS NOT NULL
)
SELECT p.currency, sum(p.amount_minor) AS gross_minor,
       sum(coalesce(u.qty,0)) AS active_units_in_paid_orders
FROM charges p LEFT JOIN units u USING (order_id)
GROUP BY p.currency;
```

La unicidad de pago aplicado mantiene el grano de una fila por orden. Calcular ajustes por cobro antes de unir, o sumar movimientos en una serie independiente con UNION ALL. Nunca SUM DISTINCT de importes, que perdería órdenes legítimas iguales. Validar que múltiples intentos, tres asistentes y dos reembolsos no alteran el bruto.

## Privacidad y rendimiento

Comenzar con consultas agrupadas parametrizadas y límites de intervalo. Vistas simples ayudan a reutilizar criterios con permisos de invocador. Materializadas introducen atraso y refrescos costosos. Tablas incrementales agregan reprocesamiento y control de orden. Evaluarlas solo si los planes medidos muestran saturación. Probar EXPLAIN con datos sintéticos y vigilar lecturas de buffers, ordenamientos y estimaciones.

Recargar manualmente por defecto. Si se habilita actualización, proponer cada cinco minutos con pestaña visible, una petición en vuelo y cancelación al perder foco. En ocho horas continuas, como máximo 96 intervalos más la carga inicial sin acciones manuales. Agrupar solicitudes idénticas en servidor. Cachear brevemente solo agregados autorizados con clave compuesta de evento, sujeto o enlace, versión de permisos, máscara, zona, filtros canónicos e instante de corte. Comprobar vigencia antes de cada acceso. Invalidar por cambio de permiso, evento, venta, ajuste o ingreso al confirmar y limitar por próximo vencimiento. Sin caché pública ni claves compartidas entre perfiles.

Umbral inicial propuesto de diez personas por celda geográfica o demográfica. Suprimir también complementos que permitan deducir celdas pequeñas. Denegar cruces arbitrarios, consultas solapadas que permitan restar poblaciones y granularidad temporal excesiva. Usar catálogos de cortes, ventanas fijas y límites por actor. Si faltan datos o finalidad, omitir la dimensión completa. Para tablas grandes usar paginación por clave y exportación por lotes a corte estable, con autorización en cada lote y al descargar. Si no se puede asegurar corte constante, generar sobre snapshot aislado o rechazar la exportación. En UI futura mostrar alcance, hora, zona, moneda y supresiones. No solicitar detalles ni usar CSS para ocultarlos.
