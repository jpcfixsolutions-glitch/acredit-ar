# Capacidad y coste relativo

Estimación de un ciclo de eventos sin purgas. E eventos, N asistentes con derecho emitido. A = 10 × 500, B = 100 × 2.000 y C = 500 × 5.000. No es un benchmark. Se redondea cada cantidad hacia arriba. Las fórmulas son supuestos editables, no tasas observadas.

Se presuponen dos eventos por contratante, dos asistentes por compra exitosa, 20 % de unidades adicionales en reservas no convertidas, aproximadamente medio perfil comprador por asistente más personal, 0,46 cobros por asistente, avisos repetidos o de cambios, 95 intentos de ingreso por cien asistentes y algo más de una entrega por asistente por los dos canales y reenvíos. La tabla explicita los demás multiplicadores. Las estimaciones de tamaño incluyen una provisión de cabecera, valores opcionales y sobres cifrados medios. Las capacidades máximas de los textos no son el promedio.

| Tabla                    | Filas estimadas |     A |       B |        C | Bytes por fila | Índices incluida PK |
| ------------------------ | --------------- | ----: | ------: | -------: | -------------: | ------------------: |
| `organizations`          | `E/2`           |     5 |      50 |      250 |            480 |                   1 |
| `profiles`               | `N/2+6*E`       |  2560 |  100600 |  1253000 |            300 |                   2 |
| `memberships`            | `2*E`           |    20 |     200 |     1000 |            156 |                   3 |
| `global_roles`           | `N/2+10`        |  2510 |  100010 |  1250010 |            220 |                   2 |
| `events`                 | `E`             |    10 |     100 |      500 |           2600 |                   7 |
| `event_access`           | `7*E`           |    70 |     700 |     3500 |            320 |                   3 |
| `form_versions`          | `3*E`           |    30 |     300 |     1500 |           3200 |                   2 |
| `ticket_types`           | `4*E`           |    40 |     400 |     2000 |            400 |                   3 |
| `price_stages`           | `12*E`          |   120 |    1200 |     6000 |            240 |                   3 |
| `inventory_blocks`       | `3*E`           |    30 |     300 |     1500 |            210 |                   2 |
| `commercial_terms`       | `2*E`           |    20 |     200 |     1000 |            440 |                   3 |
| `orders`                 | `0.6*N`         |  3000 |  120000 |  1500000 |            960 |                   7 |
| `order_units`            | `1.2*N`         |  6000 |  240000 |  3000000 |            900 |                   6 |
| `payment_attempts`       | `0.6*N`         |  3000 |  120000 |  1500000 |            280 |                   6 |
| `payment_webhooks`       | `1.2*N`         |  6000 |  240000 |  3000000 |            360 |                   3 |
| `payments`               | `0.46*N`        |  2300 |   92000 |  1150000 |            350 |                   6 |
| `refund_requests`        | `0.03*N`        |   150 |    6000 |    75000 |            260 |                   5 |
| `refund_units`           | `0.05*N`        |   250 |   10000 |   125000 |            150 |                   3 |
| `payment_adjustments`    | `0.025*N`       |   125 |    5000 |    62500 |            280 |                   5 |
| `payment_incidents`      | `0.01*N`        |    50 |    2000 |    25000 |            240 |                   4 |
| `tickets`                | `N`             |  5000 |  200000 |  2500000 |            180 |                   5 |
| `ticket_credentials`     | `1.04*N`        |  5200 |  208000 |  2600000 |            330 |                   5 |
| `checkins`               | `0.95*N`        |  4750 |  190000 |  2375000 |            210 |                   4 |
| `notifications`          | `1.08*N`        |  5400 |  216000 |  2700000 |            230 |                   3 |
| `notification_attempts`  | `1.3*N`         |  6500 |  260000 |  3250000 |            210 |                   3 |
| `report_share_links`     | `3*E`           |    30 |     300 |     1500 |            360 |                   4 |
| `report_access_sessions` | `36*E`          |   360 |    3600 |    18000 |            220 |                   4 |
| `report_access_logs`     | `900*E`         |  9000 |   90000 |   450000 |            170 |                   3 |
| `command_receipts`       | `2*N`           | 10000 |  400000 |  5000000 |            220 |                   3 |
| `audit_entries`          | `5*N`           | 25000 | 1000000 | 12500000 |            420 |                   4 |
| `cash_movements`         | `10*E`          |   100 |    1000 |     5000 |            240 |                   4 |
| `settlement_entries`     | `0.5*N+4*E`     |  2540 |  100400 |  1252000 |            260 |                   5 |

Presupuesto de 80 bytes por entrada de índice, contando conservadoramente todas las filas incluso en parciales. Multiplicar cada columna de filas por su ancho y por separado por el número de índices y 80. Puede sobreestimar parciales y subestimar claves largas o GiST. Unidades decimales.

| Escenario | Filas propias | Datos MB | Índices MB |  Suma MB | Margen de planificación ×1,5 MB |
| --------- | ------------: | -------: | ---------: | -------: | ------------------------------: |
| A         |        100170 |    34.96 |      31.81 |    66.77 |                          100.16 |
| B         |       3708360 |  1341.98 |    1199.67 |  2541.65 |                         3812.48 |
| C         |      45609260 | 16633.61 |   14814.14 | 31447.75 |                        47171.63 |

No incluye Auth, WAL, réplicas, backups, tráfico ni objetos binarios. Recalibrar con tamaños de relación, índices, TOAST y autovacuum en una copia sintética. Cada KiB extra de respuestas por unidad agrega aproximadamente 3,07 GB en C. Auditoría, intentos de notificación, lecturas, recibos y webhooks crecen por operación. Limitar cuerpos y reintentos, separar bitácoras de alto volumen, archivarlas tras vencimiento y preservar referencias y deduplicación.

**Archivos por separado.** Supuesto de 8 MB por evento entre imágenes optimizadas y programa. Storage consumiría 80, 800 y 4.000 MB. Guardar un PDF de 150 kB por asistente sumaría 750, 30.000 y 375.000 MB, sin versiones ni descargas. Preferir PDF bajo demanda con plantilla versionada, foto comercial y credencial vigente. Evita distribuir versiones revocadas y reduce retención. Medir CPU de generación y egreso. Archivar comprobantes obligatorios por separado según regulación confirmada.

La presión depende de la concentración por evento. Reservas y caja disputan la misma fila, acreditación consulta huellas, colas escriben intentos y el panel lee agregados. En A priorizar simplicidad. En B medir espera y planes por evento, depurar colas y regular concurrencia. En C revisar índices de archivo, réplicas para consultas con atraso permitido y agregados solo si se justifica. Ninguna réplica rezagada decide cupo, autorización, cobro o ingreso. No se utilizan tarifas, cuotas de planes ni promesas de tiempos.
