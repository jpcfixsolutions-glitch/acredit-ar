# Validación y segunda revisión de la fase 2A

> Registro histórico del primer diseño. Cantidades y limitaciones de esta página corresponden a la versión anterior. Ver [auditoría posterior y evidencia PostgreSQL](phase-2a-architecture-audit.md) para el estado actual.

## Alcance verificable

En Windows se buscaron psql, initdb, pg_ctl, postgres, Docker y una instalación local adecuada. No se identificó una instancia PostgreSQL local descartable cuya exclusividad se pudiera garantizar. No se abrió ninguna conexión. El SQL permanece en docs/database como propuesta. No se crearon esquemas, tablas, políticas ni migraciones reales.

Para verificar las tres gramáticas, ausentes en el workspace, se usaron analizadores temporales fuera del repositorio con scripts de instalación desactivados. libpg-query 18.3.0 analiza gramática PostgreSQL sin ejecutar sentencias. @dbml/core 13.1.1 procesa DBML. Mermaid 13.0.0 renderiza localmente en Chromium con tráfico bloqueado. No se agregaron dependencias al producto ni al lockfile.

| Comprobación | Resultado y límite                                                                                                                                                                                                         |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SQL          | 121 sentencias analizadas, 27 CREATE TABLE, 53 FK, 120 CHECK y una exclusión. Sin ejecutar DDL ni resolver funciones o extensiones contra catálogo                                                                         |
| DBML         | 27 tablas de aplicación y una referencia externa a auth.users. 331 columnas propias. Comparación de nombres, tipos, PK, nulabilidad y valores iniciales con SQL                                                            |
| Relaciones   | 53 FK con tipos compatibles y claves destino únicas declaradas. Sin ON DELETE CASCADE. Única desvinculación SET NULL hacia Auth. Ninguna dependencia circular de creación                                                  |
| Seguridad    | ENABLE y FORCE por tabla, sin políticas abiertas. Matriz por entidad y seis roles de negocio. Falta ensayo con grants y sesiones reales de laboratorio                                                                     |
| Diagramas    | 23 bloques Mermaid analizados y renderizados. Tres partes del ER general, organizaciones, nueve recorridos y diez máquinas de estado                                                                                       |
| Regresión    | Pasaron pnpm check y pnpm test:e2e. Formato, lint, tipos y build correctos. Pasaron 6 pruebas de backend, 18 de frontend y 48 de navegador. Registros locales en .evidence/phase-2a-check.log y .evidence/phase-2a-e2e.log |
| Persistencia | 55 escenarios documentados. Cero ejecuciones sobre PostgreSQL. Sin pruebas de carga, cobros, RLS efectiva, Auth, Storage o recuperación de backup                                                                          |

Además se compararon las 53 aristas de los diagramas ER por dominio con las FK del SQL y las 74 transiciones con sus tablas de efectos. Se contaron 71 índices B-tree además de las PK, una fila de seguridad y una estimación por cada tabla, y 55 escenarios numerados con sus ocho columnas completas. Se comprobaron los enlaces locales del proyecto. El registro de estas verificaciones está en `.evidence/phase-2a-static.log`.

## Segunda pasada por escenarios adversos

Se volvió a evaluar el diseño partiendo de operaciones fallidas y sus efectos, sin dar por válidas las garantías del dibujo. Se contrastaron claves declaradas y destinos, rutas de acceso, estados y políticas de reintento.

| Riesgo revisado                                                     | Corrección o criterio adoptado                                                                                                               | Barrera que queda por probar                                           |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Una categoría, etapa, entrada o enlace de otro evento               | Parejas o ternas de FK y CHECK de nulabilidad en bloqueos. El uso de event_id local se justifica por integridad                              | Intentos cruzados desde repositorio y sesión SQL                       |
| Autorización excesiva por membresía y borrado de cuenta             | Asignación explícita y vínculo Auth opcional con perfil duradero. Se retiró el nombre preliminar EVENT_ADMIN de las reglas vigentes          | Revocar durante lectura y probar tokens viejos                         |
| Dos descuentos, saldos negativos o compensaciones en orden distinto | Cambio de H a A sin alterar compromiso. CHECK por ámbito, transacciones breves y reconciliación desde unidades, sin sumar niveles            | Saturación, espera y rollback en última unidad                         |
| Expiración mientras se espera un bloqueo                            | Hora de decisión tras adquirir recursos, comparación estricta y CHECK que distingue cierre por conversión o vencimiento                      | Probar antes, en y después de T con dos sesiones                       |
| Intento correcto pero receptor o proveedor errado                   | Ampliar la FK de pago con orden, intento, proveedor y cuenta. Avisos incompatibles se conservan para revisión sin ser ingresos propios       | Adaptador con evidencia oficial, misma referencia en cuentas distintas |
| Cobro adicional o devolución que reabre una venta                   | Aplicación histórica única y ajustes separados. La devolución completa de un extra no borra el movimiento                                    | Dos aprobaciones y devoluciones simultáneas                            |
| Dos admisiones, rotación o reenvío                                  | Un ticket por unidad, un par abierto y un ingreso no revertido. Comprobación de credencial dentro del bloqueo                                | Rotación contra lectura desde otra puerta                              |
| Avisos y tareas duplicados, caída del worker                        | Huellas y claves permanentes, concesión recuperable por tarea y generación independiente por canal                                           | Simular caída entre proveedor y commit                                 |
| Reto todavía válido tras canje, revocación o informe en caché       | Exigir huella de desafío solo en sesión pendiente, eliminarla al revocar o verificar, versión de enlace y autorización antes de cada lectura | Comprobar límites compartidos, caché y descarga en curso               |
| Exceso de índices, PII, archivos y registros                        | Sin copia de formularios por campo, sin índices generales sobre JSON, huellas por ámbito y plazos de revisión. Sin guardar PDF por defecto   | Medir rotación de claves, planes y tamaños reales                      |

## Repetición y criterios de aprobación

Comparar los CREATE TABLE y referencias de [SQL](../database/schema-proposal.sql) con [DBML](../database/acredit-ar.dbml) y [diccionario](../database/03-data-dictionary.md). Contar la entidad administrada aparte. Revisar condiciones no expresables en DBML en la [estrategia de índices](../database/14-index-strategy.md). Comprobar que cada FK use columnas del mismo tipo y una clave primaria o única completa. Renderizar los bloques Mermaid después de formatear. Verificar los casos 1 a 55 y los estados contra el vocabulario SQL. Ejecutar las verificaciones disponibles del monorepo.

Los CHECK de fila no prueban igualdad entre sumas, permisos, obligatoriedad condicional del tag, coordinación entre tablas o ejecución de una outbox. Los comandos protegidos, políticas, auditoría y pruebas de [concurrencia](concurrency-test-plan.md) son requisitos para la implementación posterior. La revisión estática no sustituye una prueba con el motor.
