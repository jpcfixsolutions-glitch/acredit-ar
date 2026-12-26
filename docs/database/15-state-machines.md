# Máquinas de estados y efectos

Las flechas representan transiciones permitidas bajo las condiciones indicadas. Los estados sin salidas son terminales. Toda flecha ausente es inválida, por ejemplo EXPIRED a CONVERTED, CANCELLED a VALID, APPLIED a UNAPPLIED o DELIVERED a RETRY. Una actualización administrativa no reactiva estados finales. Los hechos nuevos crean otra entidad vinculada. Las máquinas que comparten una operación se actualizan juntas sin ejecutar dos veces su efecto.

**Actores** · A administrador interno con capacidad del dominio. C comprador titular o agente autorizado del flujo. F servicio financiero tras validación del proveedor, de un representante habilitado o de gratuidad. W proceso interno o comprobación de vigencia. K operador de acceso a través del validador, que también registra las denegaciones. S supervisor habilitado. G destinatario en canje.

**Regla de cada flecha** · Revalidar actor y precondición dentro de la transacción. Registrar cambio y solicitud. Reintento idéntico devuelve el resultado ya confirmado sin repetir efectos. Repetición con otra carga se rechaza. Evento externo repetido usa su referencia única, no reaplica efectos. Si llega fuera de orden, comprobar estado canónico y no retroceder. Otra operación de dinero realmente distinta siempre se registra. Para cada letra de efecto se aplican simultáneamente las cuatro columnas siguientes.

| Código | Inventario                                                  | Dinero                                                       | Entradas                     | Comunicación                           |
| ------ | ----------------------------------------------------------- | ------------------------------------------------------------ | ---------------------------- | -------------------------------------- |
| 0      | Sin cambio                                                  | Sin asiento                                                  | Sin cambio                   | Ninguna                                |
| C      | Impedir nuevas ventas, liberar por procedimientos nominales | Evaluar caso a caso                                          | Denegar ingreso por evento   | Programar cancelación por orden        |
| V      | H baja y A sube en igual cantidad                           | Imputar una vez o total cero                                 | Emitir una por unidad        | Dos tareas PURCHASE                    |
| H      | Liberar H una sola vez                                      | No borrar cargos tardíos                                     | Ninguna                      | Ninguna                                |
| D      | Liberar solo unidades canceladas                            | Ajuste independiente                                         | Cancelar y revocar           | Aviso de cancelación deduplicado       |
| P      | Sin cambio                                                  | Reconocer cada cargo por referencia                          | Ninguna hasta convertir      | Ninguna                                |
| R      | Sin cambio                                                  | Registrar ajuste una vez, incluso si otra máquina lo refleja | Revisar bloqueo por separado | Aviso REFUND al confirmar devolución   |
| B      | Conservar A                                                 | Sin asiento                                                  | Cambiar habilitación         | Sin envío automático                   |
| I      | Conservar A                                                 | Sin asiento                                                  | Marcar utilizada             | Sin envío automático                   |
| X      | Conservar A                                                 | Sin asiento                                                  | Restaurar tras reversión     | Sin envío automático                   |
| N      | Sin cambio                                                  | Sin asiento                                                  | Sin cambio                   | Solo canal e intento reclamados        |
| G      | Sin cambio                                                  | Sin asiento                                                  | Sin cambio                   | Enviar desafío fuera de la transacción |

Alta inicial por máquina. A crea borrador o enlace. C abre orden y reserva en la misma operación que suma H. F inicia intento y reconoce solo movimientos confirmados, C solicita devolución, S decide y F reconcilia disputas. F emite VALID y deja QUEUED por canal al convertir. El escaneo comienza en SCAN sin persistir ese estado. REVERSED se deriva del sello de reversión. ACTIVE del enlace y los estados del canje son derivados, cada sesión es independiente. Los vencimientos se evalúan incluso sin proceso de limpieza.

## Eventos

Fuente en events.state.

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> PUBLISHED
    PUBLISHED --> PAUSED
    PAUSED --> PUBLISHED
    DRAFT --> CANCELLED
    PAUSED --> CANCELLED
    PUBLISHED --> CANCELLED
    PUBLISHED --> COMPLETED
    PAUSED --> COMPLETED
    COMPLETED --> ARCHIVED
    CANCELLED --> ARCHIVED
```

| Origen    | Destino   | Actor | Condición y operación                                                      | Efecto |
| --------- | --------- | ----- | -------------------------------------------------------------------------- | ------ |
| DRAFT     | PUBLISHED | A     | Validar oferta, campos, zona y aforo. Publicar.                            | 0      |
| PUBLISHED | PAUSED    | A     | Suspender nuevas solicitudes.                                              | 0      |
| PAUSED    | PUBLISHED | A     | Revalidar configuración y abrir.                                           | 0      |
| DRAFT     | CANCELLED | A     | Confirmar motivo. Cerrar admisión y ventas. Lanzar tratamiento individual. | C      |
| PAUSED    | CANCELLED | A     | Confirmar motivo. Cerrar admisión y ventas. Lanzar tratamiento individual. | C      |
| PUBLISHED | CANCELLED | A     | Confirmar motivo. Cerrar admisión y ventas. Lanzar tratamiento individual. | C      |
| PUBLISHED | COMPLETED | A     | Fin confirmado y sin reservas pendientes. Cerrar puerta.                   | 0      |
| PAUSED    | COMPLETED | A     | Fin confirmado y sin reservas pendientes. Cerrar puerta.                   | 0      |
| COMPLETED | ARCHIVED  | A     | Incidencias resueltas y retención vigente. Retirar del catálogo.           | 0      |
| CANCELLED | ARCHIVED  | A     | Incidencias resueltas y retención vigente. Retirar del catálogo.           | 0      |

## Reserva

Fuente en orders.reservation_state.

```mermaid
stateDiagram-v2
    [*] --> ACTIVE
    ACTIVE --> CONVERTED
    ACTIVE --> EXPIRED
    ACTIVE --> CANCELLED
```

| Origen | Destino   | Actor | Condición y operación                                                   | Efecto |
| ------ | --------- | ----- | ----------------------------------------------------------------------- | ------ |
| ACTIVE | CONVERTED | F     | Vigente, importe verificado o autorización gratuita. Convertir una vez. | V      |
| ACTIVE | EXPIRED   | W     | Tiempo DB mayor o igual al fin. Recoger todas las unidades retenidas.   | H      |
| ACTIVE | CANCELLED | C     | Titular o soporte antes del fin. Cancelar selección completa.           | H      |

## Orden

Fuente en orders.state.

```mermaid
stateDiagram-v2
    [*] --> OPEN
    OPEN --> FULFILLED
    OPEN --> CANCELLED
    FULFILLED --> CANCELLED
```

| Origen    | Destino   | Actor | Condición y operación                                         | Efecto |
| --------- | --------- | ----- | ------------------------------------------------------------- | ------ |
| OPEN      | FULFILLED | F     | Conversión atómica con todas las unidades y total verificado. | V      |
| OPEN      | CANCELLED | W     | Solo al cancelar o expirar la reserva.                        | H      |
| FULFILLED | CANCELLED | A     | Último derecho cancelado mediante procedimiento autorizado.   | D      |

## Intento de pago

Fuente en payment_attempts.state.

```mermaid
stateDiagram-v2
    [*] --> CREATED
    CREATED --> PENDING
    CREATED --> UNKNOWN
    PENDING --> UNKNOWN
    CREATED --> FAILED
    PENDING --> FAILED
    UNKNOWN --> FAILED
    CREATED --> CANCELLED
    PENDING --> CANCELLED
    UNKNOWN --> CANCELLED
    CREATED --> SUCCEEDED
    PENDING --> SUCCEEDED
    UNKNOWN --> SUCCEEDED
    FAILED --> SUCCEEDED
    CANCELLED --> SUCCEEDED
```

| Origen    | Destino   | Actor | Condición y operación                                                         | Efecto |
| --------- | --------- | ----- | ----------------------------------------------------------------------------- | ------ |
| CREATED   | PENDING   | F     | Solicitud aceptada por proveedor o caja en espera. Guardar referencia.        | 0      |
| CREATED   | UNKNOWN   | W     | Respuesta ambigua. Consultar referencia sin repetir captura.                  | 0      |
| PENDING   | UNKNOWN   | W     | Respuesta ambigua. Consultar referencia sin repetir captura.                  | 0      |
| CREATED   | FAILED    | F     | Rechazo definitivo confirmado. Permitir otro intento si hay tiempo.           | 0      |
| PENDING   | FAILED    | F     | Rechazo definitivo confirmado. Permitir otro intento si hay tiempo.           | 0      |
| UNKNOWN   | FAILED    | F     | Rechazo definitivo confirmado. Permitir otro intento si hay tiempo.           | 0      |
| CREATED   | CANCELLED | F     | Anulación verificada. No inferir de cierre de pantalla.                       | 0      |
| PENDING   | CANCELLED | F     | Anulación verificada. No inferir de cierre de pantalla.                       | 0      |
| UNKNOWN   | CANCELLED | F     | Anulación verificada. No inferir de cierre de pantalla.                       | 0      |
| CREATED   | SUCCEEDED | F     | Confirmación auténtica incluso tardía. Registrar hecho sin asumir aplicación. | P      |
| PENDING   | SUCCEEDED | F     | Confirmación auténtica incluso tardía. Registrar hecho sin asumir aplicación. | P      |
| UNKNOWN   | SUCCEEDED | F     | Confirmación auténtica incluso tardía. Registrar hecho sin asumir aplicación. | P      |
| FAILED    | SUCCEEDED | F     | Confirmación auténtica incluso tardía. Registrar hecho sin asumir aplicación. | P      |
| CANCELLED | SUCCEEDED | F     | Confirmación auténtica incluso tardía. Registrar hecho sin asumir aplicación. | P      |

## Pago

Fuente en payments.state.

```mermaid
stateDiagram-v2
    [*] --> UNAPPLIED
    UNAPPLIED --> APPLIED
    UNAPPLIED --> RETURNED
```

| Origen    | Destino  | Actor | Condición y operación                                                        | Efecto |
| --------- | -------- | ----- | ---------------------------------------------------------------------------- | ------ |
| UNAPPLIED | APPLIED  | F     | Primera captura correcta para orden aún reservada. Imputar en la conversión. | V      |
| UNAPPLIED | RETURNED | F     | Extra o tardío con devolución total comprobada. Cerrar incidencia.           | R      |

## Reembolso y disputa

Fuente en payment_adjustments.state.

```mermaid
stateDiagram-v2
    [*] --> PENDING
    PENDING --> UNKNOWN
    PENDING --> FAILED
    UNKNOWN --> FAILED
    PENDING --> POSTED
    UNKNOWN --> POSTED
```

| Origen  | Destino | Actor | Condición y operación                                                | Efecto |
| ------- | ------- | ----- | -------------------------------------------------------------------- | ------ |
| PENDING | UNKNOWN | W     | Sin certeza de ejecución. Mantener monto reservado hasta conciliar.  | 0      |
| PENDING | FAILED  | F     | Confirmar que no hubo movimiento. Liberar margen de ajuste.          | 0      |
| UNKNOWN | FAILED  | F     | Confirmar que no hubo movimiento. Liberar margen de ajuste.          | 0      |
| PENDING | POSTED  | F     | Movimiento autenticado y monto conciliado. Registrar fecha efectiva. | R      |
| UNKNOWN | POSTED  | F     | Movimiento autenticado y monto conciliado. Registrar fecha efectiva. | R      |

## Entrada

Fuente en tickets.state.

```mermaid
stateDiagram-v2
    [*] --> VALID
    VALID --> BLOCKED
    BLOCKED --> VALID
    VALID --> USED
    USED --> VALID
    VALID --> CANCELLED
    BLOCKED --> CANCELLED
```

| Origen  | Destino   | Actor | Condición y operación                                        | Efecto |
| ------- | --------- | ----- | ------------------------------------------------------------ | ------ |
| VALID   | BLOCKED   | A     | Disputa o riesgo documentado. Impedir paso.                  | B      |
| BLOCKED | VALID     | A     | Resolver incidencia favorable y comprobar par vigente.       | B      |
| VALID   | USED      | K     | Un ingreso autorizado confirmado.                            | I      |
| USED    | VALID     | S     | Reversión excepcional del único ingreso aún efectivo.        | X      |
| VALID   | CANCELLED | A     | Anulación nominal permitida sin ingreso activo. Revocar par. | D      |
| BLOCKED | CANCELLED | A     | Anulación nominal permitida sin ingreso activo. Revocar par. | D      |

## Acreditación

Fuente en checkins.result y reversed_at.

```mermaid
stateDiagram-v2
    [*] --> SCAN
    SCAN --> ADMITTED
    SCAN --> USED
    SCAN --> CANCELLED
    SCAN --> BLOCKED
    SCAN --> INVALID
    SCAN --> WRONG_EVENT
    SCAN --> DENIED
    ADMITTED --> REVERSED
```

| Origen   | Destino     | Actor | Condición y operación                                                            | Efecto |
| -------- | ----------- | ----- | -------------------------------------------------------------------------------- | ------ |
| SCAN     | ADMITTED    | K     | Par vigente, ventana y derecho VALID. Insertar una sola aceptación.              | I      |
| SCAN     | USED        | K     | Derecho ya utilizado, anulado o suspendido. Registrar resultado correspondiente. | 0      |
| SCAN     | CANCELLED   | K     | Derecho ya utilizado, anulado o suspendido. Registrar resultado correspondiente. | 0      |
| SCAN     | BLOCKED     | K     | Derecho ya utilizado, anulado o suspendido. Registrar resultado correspondiente. | 0      |
| SCAN     | INVALID     | K     | Código desconocido, otro evento o sin permiso. Rechazar sin revelar datos.       | 0      |
| SCAN     | WRONG_EVENT | K     | Código desconocido, otro evento o sin permiso. Rechazar sin revelar datos.       | 0      |
| SCAN     | DENIED      | K     | Código desconocido, otro evento o sin permiso. Rechazar sin revelar datos.       | 0      |
| ADMITTED | REVERSED    | S     | Supervisor, motivo y sin reversión previa. Anotar reversed_at.                   | X      |

## Notificación

Fuente en notifications.state.

```mermaid
stateDiagram-v2
    [*] --> QUEUED
    QUEUED --> SENDING
    RETRY --> SENDING
    SENDING --> SENT
    SENDING --> DELIVERED
    SENT --> DELIVERED
    SENDING --> RETRY
    SENT --> RETRY
    SENDING --> UNKNOWN
    UNKNOWN --> SENT
    UNKNOWN --> DELIVERED
    UNKNOWN --> RETRY
    UNKNOWN --> FAILED
    SENDING --> FAILED
    SENT --> FAILED
    RETRY --> FAILED
```

| Origen  | Destino   | Actor | Condición y operación                                             | Efecto |
| ------- | --------- | ----- | ----------------------------------------------------------------- | ------ |
| QUEUED  | SENDING   | W     | Vence next_at y quedan intentos. Reclamar con concesión.          | N      |
| RETRY   | SENDING   | W     | Vence next_at y quedan intentos. Reclamar con concesión.          | N      |
| SENDING | SENT      | W     | Proveedor acepta y coincide la concesión. Guardar referencia.     | N      |
| SENDING | DELIVERED | W     | Acuse auténtico correlacionado aun si se adelantó al envío local. | N      |
| SENT    | DELIVERED | W     | Acuse auténtico correlacionado aun si se adelantó al envío local. | N      |
| SENDING | RETRY     | W     | Fallo transitorio inequívoco y quedan intentos. Programar espera. | N      |
| SENT    | RETRY     | W     | Fallo transitorio inequívoco y quedan intentos. Programar espera. | N      |
| SENDING | UNKNOWN   | W     | Concesión vencida o caída sin acuse. Conciliar.                   | N      |
| UNKNOWN | SENT      | W     | Estado canónico confirma recepción o entrega.                     | N      |
| UNKNOWN | DELIVERED | W     | Estado canónico confirma recepción o entrega.                     | N      |
| UNKNOWN | RETRY     | W     | Proveedor admite clave estable o se prueba que no hubo envío.     | N      |
| UNKNOWN | FAILED    | W     | Fallo permanente o fin del presupuesto. Alertar soporte.          | N      |
| SENDING | FAILED    | W     | Fallo permanente o fin del presupuesto. Alertar soporte.          | N      |
| SENT    | FAILED    | W     | Fallo permanente o fin del presupuesto. Alertar soporte.          | N      |
| RETRY   | FAILED    | W     | Fallo permanente o fin del presupuesto. Alertar soporte.          | N      |

## Acceso compartido

Fuente en report_share_links y report_access_sessions.

```mermaid
stateDiagram-v2
    [*] --> ACTIVE
    ACTIVE --> REVOKED
    ACTIVE --> EXPIRED
    ACTIVE --> CHALLENGE
    CHALLENGE --> VERIFIED
    CHALLENGE --> REVOKED
    VERIFIED --> REVOKED
    CHALLENGE --> EXPIRED
    VERIFIED --> EXPIRED
```

| Origen    | Destino   | Actor | Condición y operación                                                                    | Efecto |
| --------- | --------- | ----- | ---------------------------------------------------------------------------------------- | ------ |
| ACTIVE    | REVOKED   | A     | Revocación explícita del enlace. Cerrar sesiones derivadas.                              | 0      |
| ACTIVE    | EXPIRED   | W     | Alcanzar expires_at del enlace. Denegar canje y lectura.                                 | 0      |
| ACTIVE    | CHALLENGE | G     | Acción explícita con enlace vigente. Crear otra sesión pendiente sin consumir el enlace. | G      |
| CHALLENGE | VERIFIED  | G     | Código correcto y vigente. Rotar sesión y borrar secreto.                                | 0      |
| CHALLENGE | REVOKED   | A     | Revocar sesión, cambiar versión de enlace o agotar intentos.                             | 0      |
| VERIFIED  | REVOKED   | A     | Revocar sesión, cambiar versión de enlace o agotar intentos.                             | 0      |
| CHALLENGE | EXPIRED   | W     | Caduca desafío, sesión o enlace. Denegar operaciones.                                    | 0      |
| VERIFIED  | EXPIRED   | W     | Caduca desafío, sesión o enlace. Denegar operaciones.                                    | 0      |

## Solicitud de devolución

```mermaid
stateDiagram-v2
    REQUESTED --> APPROVED
    REQUESTED --> REJECTED
    REQUESTED --> WITHDRAWN
```

| Origen    | Destino   | Actor | Condición                                                                        | Efecto |
| --------- | --------- | ----- | -------------------------------------------------------------------------------- | ------ |
| REQUESTED | APPROVED  | S     | Verificar comprador, líneas, saldo y atribución financiera. Registrar el motivo. | 0      |
| REQUESTED | REJECTED  | S     | Explicar el rechazo y conservarlo.                                               | 0      |
| REQUESTED | WITHDRAWN | C     | Retirar antes de la decisión.                                                    | 0      |

Decidir no mueve fondos. Bajo bloqueo, la ejecución reclama saldo mediante un ajuste PENDING. Si se anulará un derecho, bloquearlo antes de enviar. Confirmar o revertir el bloqueo según el resultado verificado. Una nueva ejecución después de FAILED requiere certeza de no pago. UNKNOWN exige conciliar antes de repetir.
