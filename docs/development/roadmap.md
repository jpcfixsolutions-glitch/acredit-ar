# Hoja de ruta

| Fase | Alcance                                                                                                                 |
| ---- | ----------------------------------------------------------------------------------------------------------------------- |
| 0    | Monorepo, herramientas, CI y API de salud                                                                               |
| 1    | Reconstrucción visual navegable con fixtures locales. Punto de auditoría del propietario                                |
| 2A   | Diseño documental de PostgreSQL, transacciones, permisos, seguridad y matriz de aceptación. Auditoría local completada  |
| 2B   | Implementación física progresiva autorizada por separado, Drizzle, migraciones de ensayo, Supabase Auth, permisos y RLS |
| 3    | Administración y publicación de eventos, categorías y recursos                                                          |
| 4    | Selección y datos individuales de asistentes conectados al servidor                                                     |
| 5    | Reservas, precios congelados, vencimientos e inventario concurrente                                                     |
| 6    | Pagos nacionales e internacionales y conciliación                                                                       |
| 7    | Representantes, efectivo y trazabilidad                                                                                 |
| 8    | Emisión nominal, QR, códigos alternativos y comprobantes                                                                |
| 9    | Correo y WhatsApp con entregas independientes                                                                           |
| 10   | Acreditación presencial atómica                                                                                         |
| 11   | Estadísticas, reportes y auditoría                                                                                      |
| 12   | Revisión integral de seguridad, rendimiento y carga                                                                     |
| 13   | Despliegue y preparación para producción                                                                                |

Las fases 0 y 1 se implementaron y auditaron. La autorización actual termina en [2A](../database/00-overview.md). No se inició 2B. La seguridad, las pruebas y el rendimiento se verifican desde cada fase. La [auditoría](../testing/phase-2a-architecture-audit.md) recomienda iniciar únicamente el tramo A en laboratorio si el propietario lo autoriza. JPCFIX conserva la administración central. La integración futura del organizador se limitará a estadísticas privadas por evento mediante cuenta o enlace. Los flujos comerciales se habilitarán solo cuando se hayan validado inventario, acceso y dependencias de pago, emisión y entrega.
