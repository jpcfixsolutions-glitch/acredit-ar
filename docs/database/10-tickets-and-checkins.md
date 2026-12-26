# Emisión y control de acceso

Al convertir se exige una unidad ALLOCATED por asistente. Crear un derecho por unidad con identificador público aleatorio para consulta autorizada, sin valor de admisión. Mostrar referencia comercial, evento, horario, ubicación, categoría y asistente desde la foto correspondiente. La unicidad por unidad evita emisión duplicada. Reemitir rota las credenciales y mantiene el mismo derecho y su historial.

Generar QR opaco y alternativa manual independiente con aleatoriedad criptográfica del servidor, por ejemplo 32 y 16 bytes respectivamente. Representar el manual en grupos legibles de base32. Ninguno incluye PII o un contador. Buscar por HMAC separado por finalidad y versión. Una fila de ticket_credentials contiene ambas huellas y un sobre cifrado autenticado con claves externas para presentación o reenvío. Restringir descifrado al flujo autorizado, borrar el material al revocar y retener solo metadatos necesarios. Reenviar no rota. No registrar códigos, fotos de pantalla ni URLs portadoras.

## Operación atómica propuesta

```sql
-- Un único procedimiento, tanto QR como manual.
VERIFICAR_SESION_Y_LIMITE_POR_OPERADOR_DISPOSITIVO_Y_EVENTO();
huella := HMAC_POR_CANAL(codigo_normalizado);
BEGIN;
BLOQUEAR_PERFIL_GRANT_Y_EVENTO_COMPARTIDO();
SI sin_permiso ENTONCES AUDITAR_DENEGACION_Y_TERMINAR();
SI existe_resultado(operator_id, request_id) ENTONCES DEVOLVER_MISMO_RESULTADO();
BUSCAR_POR_qr_digest_O_manual_digest(huella);
SI ausente_o_revocada ENTONCES REGISTRAR_INVALID();
SI evento_distinto ENTONCES REGISTRAR_WRONG_EVENT_SIN_TICKET_NI_PII();
COMPROBAR_EVENTO_HABILITADO_Y_VENTANA_DE_INGRESO();
BLOQUEAR_ORDEN_DEL_DERECHO_NO_KEY_UPDATE();
SELECT id FROM tickets WHERE id=:ticket AND event_id=:event FOR UPDATE;
RELEER_CREDENCIAL_VIGENTE_Y_VERIFICAR_MISMO_PAR();
UPDATE tickets SET state='USED', used_at=clock_timestamp()
 WHERE id=:ticket AND event_id=:event AND state='VALID'
 RETURNING id,used_at;
SI una_fila ENTONCES INSERT checkins (ADMITTED);
SI cero_filas ENTONCES REGISTRAR_RESULTADO_SEGUN_ESTADO(USED,CANCELLED,BLOCKED);
AUDITAR_Y_CONFIRMAR_ANTES_DE_AUTORIZAR_PASO();
```

Cada salida terminal confirma el resultado mínimo y termina sin ejecutar ramas posteriores. Una revocación por cancelación conocida puede responder CANCELLED dentro del evento autorizado. Para una credencial reemplazada responder INVALID. Si se compite con el mismo request_id, al conflicto revertir la segunda transacción y devolver el resultado persistido tras validar contexto. Nunca habilitar una segunda apertura física por repetir una respuesta. Para dispositivos distintos el primero obtiene ADMITTED y el otro USED. El índice único parcial por ticket añade defensa. No confirmar sin conexión. Los rechazos sin usuario autenticado solo generan telemetría mínima con límite de frecuencia.

```sql
-- Reemisión con autorización y material nuevo preparado antes del bloqueo.
BLOQUEAR_ORDEN_DEL_DERECHO_NO_KEY_UPDATE(); LOCK ticket; EXIGIR estado VALID Y version_esperada;
UPDATE ticket_credentials SET revoked_at=:T,material_enc=NULL
 WHERE ticket_id=:id AND revoked_at IS NULL RETURNING generation;
EXIGIR_UNA_FILA(); INSERT nuevo_par(generation+1);
AUDITAR_Y_ENCOLAR_REISSUE_EN_AMBOS_CANALES(); COMMIT;

-- Reversión excepcional con supervisor habilitado, motivo y evento vigente.
BLOQUEAR_ORDEN_DEL_DERECHO_NO_KEY_UPDATE(); LOCK ticket; EXIGIR estado USED;
UPDATE checkins SET reversed_at=:T,reversed_by=:actor,reason=:motivo
 WHERE id=:ingreso AND ticket_id=:id AND result='ADMITTED'
 AND reversed_at IS NULL RETURNING id;
EXIGIR_UNA_FILA();
UPDATE tickets SET state='VALID',used_at=NULL WHERE id=:id AND state='USED';
EXIGIR_UNA_FILA_Y_AUDITAR(); COMMIT;
```

La reversión corrige un error de lectura, sin liberar cupo ni revertir dinero. Registrar el nuevo ingreso de forma independiente. Si el par se comprometió, bloquear el derecho hasta rotarlo bajo control interno.
