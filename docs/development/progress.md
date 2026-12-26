# Progreso

**Estado actual** · Fases 0 y 1 implementadas y auditadas localmente. Fase 2A auditada en laboratorio descartable. Detención antes de la implementación 2B.

- **Completado**. Inventario inicial, referencia aislada, workspace, validaciones, servidor HTTP, contratos, workflows, sitio y vistas operativas, pruebas, capturas y documentación.
- **Decisiones**. Conservar `references/` en plural. React Router con rutas limpias. TypeScript 6 compatible con el linter. Fuentes locales. Datos de muestra en módulos excluidos al compilar. Fotografías exclusivas de revisión. Sin cliente de infraestructura ni credenciales.
- **Problemas corregidos**. Se declaró rootDir en shared. Vite emitía módulos diferidos aun con las rutas ocultas, por lo que la condición pasó a las importaciones. Se corrigieron el peso de títulos y la recuperación del foco. Se reutiliza el servidor local en E2E para evitar una segunda instancia de Vite. La búsqueda contempla también organizadores, así que el caso de un único resultado utiliza un fragmento de nombre específico. El test de navegación distingue el enlace lateral del acceso de cabecera a notificaciones.
- **Auditoría posterior**. Se corrigieron el enlace compartido, la conservación de datos y vencimientos, las validaciones de pago y cupo, el cierre de sesión, el alcance de las vistas de personal y la posición móvil del ticket. Se restringieron las variables y recursos del cliente y se quitó la carga de consultas del catálogo vacío de producción.
- **Pruebas**. La [auditoría](../testing/audit-0-1.md) actualiza el [informe inicial](../testing/phase-0-1-report.md). Incluye 24 pruebas de Vitest, 48 de Playwright, 252 combinaciones responsive y la revisión del paquete público.
- **Pendientes y riesgos**. Auditoría del propietario, licencias de las fotografías, prueba en dispositivos físicos y otros motores, revisión WCAG y validación del workflow remoto. Las vistas no garantizan seguridad de roles, cupos, pagos ni ingresos. Cualquier publicación requiere integración y pruebas posteriores.

## Diseño de fase 2A

- Se revisaron el prompt inicial y V2, la documentación, contratos, formularios y datos de muestra. [Informe y artefactos](../database/00-overview.md) con 32 tablas propuestas, cuatro iniciales, borradores SQL y DBML, diagramas, escenarios de negocio, seguridad y capacidad. No se crearon tablas, migraciones, usuarios ni configuraciones remotas.
- JPCFIX gestiona organizaciones y eventos. La vista ilustrativa de organizador tiene acceso excesivo para el nuevo modelo. Al integrar, usar únicamente EVENT_VIEWER por evento y enlaces revocables. Separar comprador y asistentes, serializar cupos y mantener la evidencia financiera aun si no puede emitirse.
- Se corrigieron en el diseño referencias entre ámbitos, verificación de destinatarios y duplicación de efectos. La [auditoría](../testing/phase-2a-architecture-audit.md) compara el modelo anterior y el actual con resultados locales. La matriz de 65 escenarios aún requiere pruebas de integración.
- Quedan pendientes políticas comerciales de devolución, retención, rendición y definición del neto. Los riesgos centrales son contención por evento, interoperabilidad del pool, autorización y reintentos externos.
- La próxima etapa necesita autorización específica. El [plan](../database/16-migration-plan.md) empieza por laboratorio, identidad y mínimos privilegios. No ejecutar el SQL documental como migración.
