# Matriz de autorización funcional

Denegar por defecto. S = SUPER_ADMIN reservado a responsables de JPCFIX. A = ADMIN interno con capacidad explícita en el dominio indicado. V = EVENT_VIEWER. R = REPRESENTATIVE. K = ACCREDITATION_STAFF. C = CUSTOMER. G = sesión de enlace privado, que no es rol de plataforma. Un guion deniega. Un permiso requiere sesión, perfil habilitado, asignación vigente, recurso dentro del alcance y cumplimiento de las reglas de estado. El acceso público solo consulta el catálogo publicado. Ningún rol humano obtiene SQL directo.

| Operación                                                  | S                 | A                             | V          | R                 | K                 | C               | G          |
| ---------------------------------------------------------- | ----------------- | ----------------------------- | ---------- | ----------------- | ----------------- | --------------- | ---------- |
| Editar perfil propio                                       | propio            | propio                        | propio     | propio            | propio            | propio          | —          |
| Administrar SUPER_ADMIN, ADMIN y capacidades internas      | control reforzado | —                             | —          | —                 | —                 | —               | —          |
| Clientes, contactos y membresías                           | sí                | clientes                      | —          | —                 | —                 | —               | —          |
| Conceder o revocar funciones de evento                     | sí                | accesos delegables            | —          | —                 | —                 | —               | —          |
| Ver lista mínima de eventos asignados                      | sí                | eventos                       | propios    | propios           | propios           | catálogo        | uno        |
| Crear, configurar, publicar, pausar y cancelar             | sí                | eventos                       | —          | —                 | —                 | —               | —          |
| Categorías, etapas, formularios y capacidad                | sí                | inventario                    | —          | —                 | —                 | —               | —          |
| Reservar, pagar y cancelar reserva activa                  | soporte           | soporte                       | —          | caja asignada     | —                 | propio          | —          |
| Leer orden, asistente, entrada y estado de entrega         | sí                | soporte mínimo                | —          | operación propia  | validación mínima | propio          | —          |
| Buscar comprador y cobrar efectivo                         | supervisión       | caja                          | —          | asignado          | —                 | —               | —          |
| Ver historial de caja                                      | sí                | caja                          | —          | propio por evento | —                 | —               | —          |
| Conciliar, devolver o corregir caja                        | sí                | finanzas                      | —          | —                 | —                 | —               | —          |
| Emitir cortesía, cancelar, bloquear o rotar derecho        | sí                | emisión                       | —          | —                 | —                 | —               | —          |
| Solicitar reenvío a contacto validado                      | sí                | soporte                       | —          | —                 | —                 | propio limitado | —          |
| Validar QR o manual y consultar ingresos recientes mínimos | sí                | puerta                        | —          | —                 | asignado          | —               | —          |
| Revertir ingreso                                           | sí                | supervisor                    | —          | —                 | —                 | —               | —          |
| Consultar agregados                                        | sí                | informes                      | concedidos | —                 | resumen de puerta | —               | concedidos |
| Crear, cambiar o revocar enlaces                           | sí                | informes delegables           | —          | —                 | —                 | —               | —          |
| Descargar agregados                                        | sí                | exportación                   | explícito  | —                 | —                 | —               | explícito  |
| Auditoría, accesos a informes y costes internos            | sí                | auditor o finanzas según dato | —          | —                 | —                 | —               | —          |
| Confirmar cobros de proveedor o procesar colas             | —                 | —                             | —          | —                 | —                 | —               | —          |
| Alterar historial, borrar asientos o saltar aforo          | —                 | —                             | —          | —                 | —                 | —               | —          |

Solo los servicios técnicos correspondientes pueden verificar proveedores y tramitar colas. SUPER_ADMIN administra los flujos y puede iniciar una conciliación, sin sustituir evidencia del proveedor. Un rol V simultáneo con C conserva derechos sobre sus propias compras solo en las rutas de comprador. No combinar privilegios de la cuenta con los de un enlace. Un administrador jamás puede delegar un indicador que no posee.

## Lista cerrada de capacidades de informe

Cada clave booleana ausente vale falso. La misma lista gobierna event_access para V y report_share_links para G. Un usuario registrado requiere correo confirmado y sesión reciente reforzada para información financiera. El destinatario invitado verifica el correo de destino. La exportación no amplía columnas.

| Clave           | Proyección autorizable                | Condición adicional                                 |
| --------------- | ------------------------------------- | --------------------------------------------------- |
| sold            | Cantidad vendida                      | sin importes                                        |
| issued          | Emitidas y cortesías                  | sin asistentes                                      |
| availability    | Capacidad, saldo y ocupación          | no inferir ventas ocultas por combinación           |
| reservations    | Reservas activas y cantidades         | sin contactos                                       |
| gross           | Recaudación bruta                     | financiera                                          |
| net             | Neto autorizado                       | financiera y control de deducciones                 |
| methods         | Distribución por medio                | solo conteos, importes requieren gross              |
| stages          | Cortes por etapa                      | requiere permiso de la medida                       |
| categories      | Cortes por categoría                  | requiere permiso de la medida                       |
| refunds         | Devoluciones                          | financiera                                          |
| geography       | País o región agrupada                | supresión de grupos                                 |
| demographics    | Dimensiones aprobadas                 | supresión de grupos                                 |
| attendance      | Ingresos y asistencia                 | agregado, proteger denominador                      |
| timeline        | Series temporales                     | requiere permiso de la medida                       |
| representatives | Totales por agente seudónimo          | financiera si incluye dinero                        |
| pending         | Órdenes pendientes                    | sin montos salvo autorización financiera específica |
| export          | Descargar solo la proyección admitida | control en generación y entrega                     |

Nunca exponer documentos, teléfonos, correos, registros individuales, identificadores de asistentes, comisiones internas, costes ni notas de JPCFIX al observador o invitado. Si net y gross revelaran una comisión restringida, suprimir el neto o acordar una definición que no la revele.

## Ampliación financiera candidata

| Operación                      | Permitido con alcance                                                                 | Denegación o separación                                                               |
| ------------------------------ | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Solicitar, consultar o retirar | Comprador titular, solo orden propia y solicitud abierta para retirar                 | Sin cambio de importe ni decisión después de crear                                    |
| Aprobar o rechazar             | ADMIN o SUPER_ADMIN activo con capacidad de devoluciones y motivo                     | Distinto del solicitante. Revalidar al ejecutar. Revocación bloquea decisiones nuevas |
| Ejecutar y conciliar           | Worker específico tras decisión. Supervisor documenta excepción por cobro sin imputar | Sin delegación a caja, puerta, clientes o enlaces                                     |
| Consultar rendición            | Representante vigente, solo movimientos propios del evento                            | Sin contacto de compradores ni saldos ajenos                                          |
| Recibir o corregir caja        | Administración con capacidad de tesorería, distinta de representante y entregante     | Confirmar entrega, recibo único, evidencia y motivo. Sin edición de ventas            |
| Condiciones y liquidación      | Finanzas con capacidad explícita y segunda revisión para pago                         | Sin transferencias automáticas ni exposición individual por enlaces                   |

Cada permiso exige identidad verificada, perfil vigente y ámbito comprobado en servidor y comando. Las capacidades finas, la separación de revisores y el vínculo de sesión con el actor siguen pendientes de implementación.
