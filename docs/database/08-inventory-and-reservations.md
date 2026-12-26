# Inventario y reservas

## Decisión y coste

| Alternativa                        | Consistencia y coste                                                                                                                | Contención y riesgo                                                                              |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Agregar al comprar                 | Correcta solo si todo escritor serializa antes de contar. Una agregación agrupada por dimensión lee filas activas en cada operación | Sin deriva de contadores, pero más CPU y más tiempo en la sección crítica al crecer              |
| Contadores exclusivamente          | Cambios proporcionales a ámbitos tocados, sin barrer pedidos                                                                        | Fila caliente y difícil reconstrucción si faltan hechos nominales                                |
| Una fila por plaza predeterminada  | Apropiada con butacas numeradas. Requiere elegir y bloquear tantas plazas como entradas                                             | Más filas, fragmentación y arbitraje extra entre topes compartidos                               |
| **Contadores y hechos por unidad** | Un cambio por unidad y dimensión en el prototipo. Verificación por sumas independientes                                             | Serialización por evento, coste de mantener deltas y vigilar deriva. Elección para aforo general |

Usar columnas en events, ticket_types y price_stages. Un bloqueo global afecta solo al evento. Uno de tipo afecta también al global. Uno de etapa afecta a los tres. Una unidad también participa una vez en cada ámbito aplicable. No sumar contadores de distintos niveles para calcular la ocupación global. No existe inventario separado de efectivo.

Para cada ámbito d y el instante de decisión, H son unidades HELD en órdenes activas aún no vencidas, A unidades ALLOCATED, B cantidades de bloqueos no liberados vigentes y C capacidad. Compromiso K = H + A + B. Invariantes H, A, B ≥ 0 y K ≤ C para C no nulo. Saldo S = C − K o ilimitado si C es NULL. Una solicitud por tipos y etapas necesita Δd ≤ Sd para **todos** los ámbitos, además de topes de compra. Cada unidad está en un solo estado. A incluye usadas, bloqueadas, cortesías y gratuitas. Una emisión materializa un derecho ya asignado. No suma otro descuento.

Los contadores físicos incluyen vencimientos todavía sin recoger. Su saldo es conservador. Para disponibilidad informativa exacta descontar solo el atraso de H y B en la misma foto de lectura. Antes de decidir stock procesar vencidos del evento. Bajo carga, calcular el conjunto al instante T después de los bloqueos. Si hay más que el lote permitido, cerrar el lote y reintentar en transacción nueva. No conceder stock a partir de una lectura optimista. Una expiración posterior a T no hace insegura la decisión.

## Pseudocódigo SQL de los doce casos

Los nombres en mayúsculas descriptivas son operaciones de diseño. Cada bloque sigue el [orden transaccional](../architecture/transaction-strategy.md), verifica actor, fecha, versión y clave, audita y confirma o revierte en conjunto. Los CHECK cubren una fila. La coherencia entre tablas requiere limitar las escrituras a comandos transaccionales en 2B y fases posteriores.

```sql
-- move_inventory es el único escritor de deltas.
-- INSERT o UPDATE efectivo de unidad o bloqueo mueve H, A y B una vez.
-- Las validaciones diferidas se ejecutan antes de confirmar.
-- 1. Una categoría. 2. Varias en la misma solicitud.
BEGIN;
AUTORIZAR_Y_RECLAMAR_CLAVE();
SELECT id FROM events WHERE id=:event FOR UPDATE;
BLOQUEAR_RECURSOS_ORDENADOS_Y_DEPURAR_VENCIDOS();
T := clock_timestamp();
VALIDAR_PUBLICACION_VENTANAS_TOPES_FORMULARIO_Y_PRECIOS(T);
-- Cantidades por dimensión, contando cada UUID una vez.
COMPROBAR_SALDOS_POR_DIMENSION_SIN_ESCRIBIR_CONTADORES();
INSERT orders (OPEN, ACTIVE, T+duracion, fotografia);
INSERT order_units (HELD, claves_y_valores_congelados);
VERIFICAR_SUMAS_DOCUMENTOS_Y_CANTIDAD_POSITIVA();
AUDITAR_Y_CONFIRMAR();

-- 3. Cancelación voluntaria. 4. Vencimiento, también desde limpieza.
UPDATE orders SET state='CANCELLED', reservation_state=:reason,
       reservation_closed_at=:T
 WHERE id=:order AND reservation_state='ACTIVE'
   AND ((:reason='EXPIRED' AND expires_at<=:T)
     OR (:reason='CANCELLED' AND expires_at>:T))
 RETURNING id;
-- Si no cambió, releer el resultado y no repetir la liberación.
UPDATE order_units SET state='RELEASED', released_at=:T
 WHERE order_id=:order AND state='HELD' RETURNING event_id,type_id,stage_id;

-- 5. Conversión. Carga financiera verificada o autorización de total cero.
UPDATE orders SET reservation_state='CONVERTED',state='FULFILLED',
       reservation_closed_at=:T
 WHERE id=:order AND reservation_state='ACTIVE' AND expires_at>:T
 RETURNING id;
-- Cero filas conduce a revisión del dinero, nunca a emisión.
UPDATE order_units SET state='ALLOCATED'
 WHERE order_id=:order AND state='HELD' RETURNING id,event_id,type_id,stage_id;
IMPUTAR_SI_CORRESPONDE_EMITIR_Y_ENCOLAR();

-- 6. Caja. Revalidar representante, comprador, recibo y total recibido.
SI no_hay_reserva ENTONCES EJECUTAR_1_O_2_EN_LA_MISMA_TX();
REGISTRAR_COBRO_UNICO_O_RECUPERAR_RESULTADO();
EJECUTAR_5_SIN_NUEVO_COMMIT();

-- 7. Evento. 8. Tipo. Ambos bloquean primero el evento.
UPDATE events SET capacity=:new,version=version+1
 WHERE id=:event AND version=:seen AND :new>=held::bigint+allocated+blocked
 RETURNING id;
-- Para tipo, reservar la revisión de events con la misma comparación.
UPDATE ticket_types SET capacity=:new
 WHERE id=:type AND event_id=:event
   AND (:new IS NULL OR :new>=held::bigint+allocated+blocked) RETURNING id;
-- Cero filas en cualquier sentencia revierte también la versión.

-- 9. Cancelación autorizada de un derecho sin uso.
UPDATE tickets SET state='CANCELLED',cancelled_at=:T,cancellation_reason=:reason
 WHERE unit_id=:unit AND state IN ('VALID','BLOCKED') RETURNING id;
EXIGIR_UNA_FILA_Y_REVOCAR_CREDENCIALES();
UPDATE order_units SET state='RELEASED',released_at=:T
 WHERE id=:unit AND state='ALLOCATED' RETURNING event_id,type_id,stage_id;
EXIGIR_UNA_FILA();
-- Si era la última, cancelar la orden sin alterar CONVERTED.

-- 10. Bloquear y, en otro comando, liberar una sola vez.
INSERT inventory_blocks (alcance,cantidad,motivo,actor,vencimiento);
-- Liberación autorizada o al vencer.
UPDATE inventory_blocks SET released_at=:T
 WHERE id=:block AND released_at IS NULL RETURNING quantity,event_id,type_id,stage_id;

-- 11. Última plaza. A y B ejecutan 1 con claves distintas.
A: LOCK evento; INSERT orden y unidad; COMMIT;
B: ESPERAR evento; RELEER; SIN_SALDO; ROLLBACK;
-- Si A revierte, B puede ganar. Si A convierte, el saldo sigue en cero.

-- 12. Reconciliar con el evento bloqueado, tras vencer pendientes.
H_A := GROUP BY GROUPING SETS ((event_id),(event_id,type_id),
       (event_id,type_id,stage_id)) SOBRE unidades_activas_y_asignadas;
B := AGRUPAR_BLOQUEOS_VIGENTES_POR_AMBITOS_POR_SEPARADO();
COMPARAR_INCLUYENDO_AMBITOS_CON_CERO_Y_VERIFICAR_ORDEN_TICKET();
SI contradiccion O exceso ENTONCES PAUSAR_Y_ALERTAR_SIN_BORRAR_HECHOS();
SI solo_deriva Y reparacion_autorizada ENTONCES REEMPLAZAR_CONTADORES_Y_AUDITAR();
```

En la conversión se toma T al ejecutar la transición, una vez adquiridos los bloqueos. Si la fila no cambia, no ejecutar la transferencia. Un comando que ya hizo la conversión devuelve el mismo resultado al repetir su clave. Al reclamar una orden gratuita en la misma transacción usar un instante posterior o igual al de alta. La disponibilidad conservadora no puede generar una revocación de un derecho válido.

La reconciliación excluye el grupo de etapa nula como nivel independiente y distingue subtotales con GROUPING. Debe comprobar correspondencia uno a uno entre unidades asignadas y derechos no cancelados, y ausencia de reservas convertidas con unidades retenidas. Si los hechos no cuadran, mantener bloqueada toda nueva asignación, incluso por caja, hasta resolución. Probar la reparación con snapshots antes y después.

## Tiempo y recuperación

ACTIVE puede pasar a CONVERTED, CANCELLED o EXPIRED. En igualdad exacta vence. El pago en curso no extiende la ventana. Revalidar al abrir un intento y al aplicar el cobro. Una pantalla recupera por referencia autorizada el estado, expires_at y hora del servidor tras recargar, reconectar o cambiar de pestaña. Un contador visual calcula la diferencia sin peticiones por segundo. Ni cierre, abandono, dos pestañas, reinicio ni cambio de reloj modifican el plazo.

Solo limpieza diferida puede dejar informes atrasados. Solo cron falla al detenerse. Propuesta híbrida con barrido periódico acotado por índice, por ejemplo cada minuto y hasta 100 órdenes por lote de un evento, más depuración bajo demanda. El barrido descubre candidatos sin retener filas y vuelve a comprobar tras adquirir el evento. Ajustar según atraso. Sin temporizadores individuales ni worker en espera continua. El eventual procesamiento de un aviso tardío se rige por la [política financiera](09-orders-and-payments.md).
